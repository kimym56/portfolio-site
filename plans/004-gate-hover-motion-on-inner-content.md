# Hover Motion Accessibility Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task by task. Steps use checkbox syntax for tracking.

**Goal:** Keep theme and project-row targets stationary, with hover movement only for normal-motion users using a fine pointer that supports hover.

**Architecture:** Apply transforms to the existing theme SVGs and project `.content` child. Keep color feedback on the outer button, and place every movement declaration inside the same three-condition media query. No React state or new wrapper is needed.

**Tech Stack:** CSS Modules, existing React markup, Playwright, existing Vitest component tests.

**Spec:** [Animation audit](animation-audit-ko-en.md), recommended improvement 2.

- **Base commit:** `c0f5058` plus the working tree inspected on 2026-10-05.
- **Severity / Category:** MEDIUM / Reduced motion and stationary interaction targets.
- **Status:** Done; task and integration reviews approved, focused unit and Chromium checks passed.

## Global constraints

- Keep theme storage, hydration behavior, accessible button names, and project selection unchanged.
- Preserve existing hover distances: theme −1px, project content +0.1875rem, arrow an additional +0.125rem.
- Preserve 120ms theme and 150ms project hover durations and `ease`; this task changes ownership and applicability, not the portfolio's motion personality.
- Color and opacity feedback remains available with reduced motion and touch.
- Do not change hero animation, 600ms card reveals, or layout grids. Add no library.

## Rechecked problem

`components/theme-toggle.module.css:13–19` translates the button itself without a device or motion-preference gate. `components/project-grid.module.css:49–59` likewise translates the clickable card; lines `131–134` also translate its action child. Its reduced-motion block at `206–210` disables only card entrance animation.

Current code:

```css
/* theme-toggle.module.css */
.button { transition: color 120ms ease, transform 120ms ease; }
.button:hover { color: var(--text-muted); transform: translateY(-1px); }
/* project-grid.module.css */
.cardButton { transition: transform 150ms ease, color 150ms ease; }
.cardButton:hover,
.cardButton:active {
  color: color-mix(in srgb, var(--text) 86%, var(--text-muted));
  transform: translateX(0.1875rem);
}
.cardButton:hover .action,
.cardButton:active .action { transform: translateX(0.125rem); }
```

## Task 1: Restrict movement and keep hit areas still

**Files:**

- Modify: `components/theme-toggle.module.css`.
- Modify: `components/project-grid.module.css`.
- Create: `tests/e2e/hover-motion.spec.ts`.
- Existing behavior coverage: `tests/unit/components/theme-toggle.test.tsx`, `theme-toggle.hydration.test.tsx`, and `project-grid.test.tsx` in the same directory.
- Read-only exemplars: theme SVG centering at `components/theme-toggle.module.css:21–32`, existing project `.content` at `components/project-grid.tsx:33–60`, device gating at `components/project-detail.module.css:391`.

**Interfaces:** No changes to component props or markup. CSS selectors continue to consume `.button`, `.icon`, `.cardButton`, `.content`, and `.action`.

- [x] Create browser cases for normal and reduced motion at a desktop viewport. Navigate to `/projects`, wait for a project row to finish its page entrance, and locate the theme button by name and the first project's button through `getByTestId("project-card").first().getByRole("button")`. For each button, capture its bounding box, hover, wait for child transform to settle, and assert the outer box does not move. Use `expect.poll` on computed child transforms rather than a fixed timeout.
- [x] Add reduced-motion assertions: after `page.emulateMedia({ reducedMotion: "reduce" })` and hover, the project content and action both have computed `transform: "none"`; the theme icon keeps exactly its centering transform from before hover. Assert color changes on hover in both motion modes. Select `.content` by the direct button child `:scope > span` and theme icons via `svg`; do not depend on generated CSS Module class names.
- [x] Add a touch case with `test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } })` inside a separate describe block. Confirm `matchMedia('(hover: hover) and (pointer: fine)').matches` is false. Hover synthetically to exercise CSS, confirm children stay still, then tap the theme button and confirm the root theme changes. A project tap must still open its detail view.
- [x] Run `npx playwright test tests/e2e/hover-motion.spec.ts --project=chromium` and confirm the desktop target-box and reduced-motion assertions fail against current CSS.
- [x] In theme CSS, change `.button` transition to `color 120ms ease` and remove its hover transform. Keep `.icon` centering and existing opacity transition. Add:

```css
@media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
  .icon {
    transition: opacity 120ms ease, transform 120ms ease;
  }

  .button:hover .icon {
    transform: translate(-50%, calc(-50% - 1px));
  }
}
```

The centering translation is static layout positioning, not animated motion; retain it in reduced-motion mode. Both SVGs move together so theme crossfading stays aligned.

- [x] In project CSS, change `.cardButton` transition to `color 150ms ease`. Keep its existing hover/active color rule, remove its transform and the ungated action-transform rule, and add:

```css
@media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
  .content,
  .action {
    transition: transform 150ms ease;
  }

  .cardButton:hover .content,
  .cardButton:active .content {
    transform: translateX(0.1875rem);
  }

  .cardButton:hover .action,
  .cardButton:active .action {
    transform: translateX(0.125rem);
  }
}
```

- [x] Run the new browser file, then `npx vitest run tests/unit/components/theme-toggle.test.tsx tests/unit/components/theme-toggle.hydration.test.tsx tests/unit/components/project-grid.test.tsx tests/unit/style/project-motion-consistency.test.ts`. Run targeted ESLint on the new test. Confirm preferences can be changed while hovered and the movement disappears.
- [x] Review and commit only the three task files if executing with commits.

## Behavior and feel checks

### Concrete browser regression

Use this as the normal-motion test in `tests/e2e/hover-motion.spec.ts`; add the reduced-motion and touch cases specified above to the same file.

```ts
import { expect, test } from "@playwright/test";

test("hover moves project content while keeping its target stationary", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects");
  await expect(page.locator(".page-reveal-body")).toHaveCSS("transform", "none");
  const button = page.getByTestId("project-card").first().getByRole("button");
  const content = button.locator(":scope > span");
  const before = await button.boundingBox();
  expect(before).not.toBeNull();
  await button.hover();
  await expect(content).toHaveCSS("transform", "matrix(1, 0, 0, 1, 3, 0)");
  expect(await button.boundingBox()).toEqual(before);
});
```

- [ ] Move the pointer repeatedly across the theme button and the left/right boundaries of a row. The parent hit area stays fixed and motion reverses smoothly.
- [ ] Under reduced motion, the theme crossfade and color feedback work without icon lift or row/arrow translation.
- [ ] Record a row hover and scrub it: content moves 3px at a 16px root font, with the arrow moving an additional 2px. Check at 1440px and 390px for clipping and horizontal overflow.
- [ ] Tap controls on a real touch device; confirm no persistent translated hover state.

## Out of scope and verification status

No new press scale, timing tokens, navigation redesign, or changes to other links. Implementation and plan 005 together passed eight Chromium cases, 12 focused unit checks, and targeted ESLint. Review approved both spec compliance and code quality. Checks cover child distances, stationary targets, pointer reversal, reduction during hover, color feedback, functional taps, and overflow. Touch used Chromium emulation; physical-device validation and manual recording/scrubbing were not performed.
