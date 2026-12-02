# Slides Link Transform Ownership Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task by task. Steps use checkbox syntax for tracking.

**Goal:** Make the slides link's hover feedback work during and after entrance without moving its clickable area.

**Architecture:** Leave `.page-stagger` on the link and give its existing arrow the hover transform. Entrance and hover then animate different elements, so the persistent entrance fill cannot override the hover transform.

**Tech Stack:** React, Lucide SVG, global CSS, Playwright, existing Vitest page/style tests.

**Spec:** [Animation audit](animation-audit-ko-en.md), recommended improvement 3.

- **Base commit:** `c0f5058` plus the working tree inspected on 2026-10-05.
- **Severity / Category:** MEDIUM / Transform ownership and hover feedback.
- **Status:** Done; task and integration reviews approved, focused unit and Chromium checks passed.

## Global constraints

- Keep the slides URL, external-link attributes, accessible name, grid placement, and reveal step 1.
- Keep `pageStaggerEnter` at 600ms, `ease`, 10px travel, and `animation-fill-mode: both`.
- Arrow hover travel is +0.125rem (2px with the current root font), over 150ms `ease`.
- Movement requires `prefers-reduced-motion: no-preference`, `hover: hover`, and `pointer: fine`; retain color feedback everywhere.
- No new wrapper, dependency, or global keyframe rewrite.

## Rechecked problem

`components/projects-page-content.tsx:20` puts the entrance class on the anchor. `app/globals.css:246–264` applies `animation: 0.6s ease both pageStaggerEnter`, ending at `transform: none`. The link's hover transform at `315–318` targets that same anchor. The animation's filled transform wins over the ordinary hover declaration after completion; hover color still works.

Current code:

```tsx
<a className="projects-slide-link page-stagger page-stagger-1"
   href={PORTFOLIO_SLIDES_URL} target="_blank" rel="noreferrer">
  <span>{SITE_COPY.projects.slidesLabel}</span>
  <ArrowUpRight size="1rem" strokeWidth={2} aria-hidden="true" />
</a>
```

```css
.projects-card > .projects-slide-link {
  transition: color 150ms ease, transform 150ms ease;
}
.projects-card > .projects-slide-link:hover,
.projects-card > .projects-slide-link:active {
  color: var(--text);
  transform: translateX(0.125rem);
}
```

## Task 1: Give the arrow sole ownership of hover movement

**Files:**

- Modify: `components/projects-page-content.tsx`, arrow class only.
- Modify: `app/globals.css`, slides-link transition and hover rules only.
- Create: `tests/e2e/slides-link-motion.spec.ts`.
- Existing coverage: `tests/unit/pages/inner-page-stagger.test.tsx`, `tests/unit/style/inner-page-stagger-reveal.test.ts`.
- Exemplar: `components/project-grid.tsx:40–42` already separates an action arrow from the clickable parent; plan 004 confines its movement to that child.

**Interfaces:** Add the global class `projects-slide-arrow` to the existing SVG. The anchor keeps all existing classes and behavior. No component API changes.

- [x] Add a normal-motion Playwright test that visits `/projects`, finds the link by name `View portfolio slides`, and waits for its filled entrance transform to become `none`. Record the link bounding box; hover it; assert the arrow's computed transform becomes `matrix(1, 0, 0, 1, 2, 0)` while the anchor transform stays `none` and its box stays fixed. Remove hover and assert arrow transform returns to the identity/zero-translation state.
- [x] Add a reduced-motion test and a touch-emulation test (same device settings as plan 004). Hover the link, expect arrow transform `none`, and confirm the existing href and color feedback. Use `expect.poll` for transforms so tests wait for settling rather than relying on sleeps.
- [x] Run `npx playwright test tests/e2e/slides-link-motion.spec.ts --project=chromium`. The normal-motion arrow assertion must fail before implementation.
- [x] Add `className="projects-slide-arrow"` to `ArrowUpRight` in the link. Keep the anchor's reveal classes in place; do not wrap it because grid and detail-view selectors depend on the direct-child anchor.
- [x] Change the anchor transition to `color 150ms ease`, remove the anchor hover/active transform, and add the following rules:

```css
@media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
  .projects-slide-arrow {
    transition: transform 150ms ease;
  }

  .projects-slide-link:hover .projects-slide-arrow,
  .projects-slide-link:active .projects-slide-arrow {
    transform: translateX(0.125rem);
  }
}
```

- [x] Run the browser file and `npx vitest run tests/unit/pages/inner-page-stagger.test.tsx tests/unit/style/inner-page-stagger-reveal.test.ts`. Run targeted ESLint on the changed TSX and new test. Confirm the entrance class and 600ms timing assertions remain unchanged.
- [x] Review and commit only this task's files if executing with commits.

## Behavior and feel checks

### Concrete browser regression

Use this as the normal-motion test in `tests/e2e/slides-link-motion.spec.ts`; add reduced-motion and touch cases from the steps above.

```ts
import { expect, test } from "@playwright/test";

test("slides arrow moves after the filled entrance completes", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects");
  const link = page.getByRole("link", { name: "View portfolio slides" });
  await expect(link).toHaveCSS("transform", "none");
  const before = await link.boundingBox();
  expect(before).not.toBeNull();
  await link.hover();
  await expect(link.locator("svg")).toHaveCSS("transform", "matrix(1, 0, 0, 1, 2, 0)");
  await expect(link).toHaveCSS("transform", "none");
  expect(await link.boundingBox()).toEqual(before);
});
```

- [ ] Reload and hover while the entrance is still running, then hover after it ends. The entrance moves the whole link vertically; hover independently moves only the arrow horizontally.
- [ ] Scrub a recording: the label and clickable area stay still after entrance, the arrow moves 2px, and quick pointer reversals retarget the transition without jumps.
- [ ] Verify mobile grid placement and that the link hides in detail view and returns after Back.

## Out of scope and verification status

No changes to global reveal keyframes, other links, or hero motion. Implementation and plan 004 together passed eight Chromium cases, 12 focused unit checks, and targeted ESLint. Review approved both spec compliance and code quality. The slides checks exercise hover during a paused frame of the real entrance, after its filled endpoint, and with reduced motion and touch emulation. The existing literal-10px style assertions now accept equivalent 0.625rem values without changing production motion. Physical-device validation and manual recording/scrubbing were not performed.
