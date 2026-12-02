# Detail Control Hit Areas Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task by task. Steps use checkbox syntax for tracking.

**Goal:** Give Back and Close at least 44×44px clickable targets while preserving their visible size and surrounding layout.

**Architecture:** Extend each existing button with a transparent centered pseudo-element hit area. Keep the outer target stationary by moving only the Back arrow under the same motion/device gate as other hover movement. Preserve the lightbox's current focus and dismissal lifecycle.

**Tech Stack:** CSS Modules, existing React buttons, Playwright, Testing Library.

**Spec:** [Animation audit](animation-audit-ko-en.md), recommended improvement 4.

- **Base commit:** `c0f5058` plus the working tree inspected on 2026-10-05.
- **Severity / Category:** MEDIUM / Accessible target size.
- **Status:** Done; task and integration reviews approved, focused unit and Chromium checks passed.

## Global constraints

- At least 44 CSS pixels in each target dimension, at desktop and mobile widths.
- Keep the Back arrow at `size="1rem"`, Close typography/padding, title alignment, and existing accessible names.
- Keep Escape, backdrop dismissal, focus trap, focus restoration, and body scroll restoration.
- Keep Back color feedback at 150ms `ease`; arrow movement is −0.125rem only when motion/device conditions allow it.
- No lightbox mount/unmount animation, replacement dialog library, or hero changes.

## Rechecked problem

`components/project-detail.module.css:7–20` has zero Back padding and no minimum size; markup at `project-detail.tsx:517–524` contains only a 1rem icon plus a visually hidden label. The Close rule at CSS `240–258` uses `min-height: var(--rhythm-step)`; the token in `app/globals.css:16` is 1.5rem, or 24px at the current default font size. There is no existing expanded hit area on either button.

Current code:

```css
.backButton { padding: 0; transition: color 150ms ease, transform 150ms ease; }
.backButton:hover,
.backButton:active { color: var(--text); transform: translateX(-0.125rem); }
.lightboxCloseButton {
  line-height: var(--rhythm-step);
  min-height: var(--rhythm-step);
  padding: 0 1rem;
  position: absolute;
  right: 0.5rem;
  top: 0.5rem;
}
```

## Task 1: Expand pointer targets without enlarging visible controls

**Files:**

- Modify: `components/project-detail.module.css`, Back/Close hit-area and Back movement rules.
- Create: `tests/e2e/project-detail-controls.spec.ts`.
- Modify: `tests/unit/components/project-detail.test.tsx`, dismissal and focus regressions if not already covered at execution time.
- Read-only exemplar: `components/theme-toggle.module.css:1–9` uses a stationary button with an inner icon. It is a 48px physical control; use a pseudo-element here because the audit specifically preserves visual size and layout.

**Interfaces:** No markup, props, ref, accessible-name, or handler changes. Pseudo-elements belong to their buttons; pointer events in the extension must invoke the same handler as clicks on the visible control.

- [x] Add desktop (1440×900) and mobile (390×844) Playwright cases. Open Sellpath from `/projects`, find Back by its accessible name, and read `getComputedStyle(button, '::before')`. Require width and height ≥44 and `pointerEvents !== 'none'`. Assert that the center and four points 20px above/below/left/right of the center hit the button or its descendant using `document.elementFromPoint`; this checks real hit testing, not just CSS text.
- [x] Click 20px below Back's center and expect the project list to return. Reopen Sellpath and an image trigger, then repeat the size/hit-test assertions for `Close image preview`. Click 20px below its center and expect the dialog to disappear. That coordinate should be outside the current 24px Close visual height, proving the extension belongs to Close rather than the backdrop.
- [x] Extend the existing component lightbox test to close via the named Close button and assert focus returns to the image trigger and `document.body.style.overflow` returns to its previous value. Add a separate Escape case with the same assertions. Keep the existing backdrop and trapped-Tab checks.
- [x] Run the new browser file and focused component test to establish the target-size failure before CSS changes.
- [x] Add `position: relative` to `.backButton` (Close is already positioned) and the shared hit-area rule below. Add `isolation: isolate` to both buttons to keep each pseudo-element in its button's stacking context; do not use a negative z-index or disable pointer events.

```css
.backButton::before,
.lightboxCloseButton::before {
  content: "";
  position: absolute;
  left: 50%;
  top: 50%;
  width: max(100%, 44px);
  height: max(100%, 44px);
  transform: translate(-50%, -50%);
}

.backButton:focus-visible::before,
.lightboxCloseButton:focus-visible::before {
  outline: 0.125rem solid var(--text);
  outline-offset: 0.1875rem;
}
```

- [x] Replace the existing Close focus rule's visible-chip outline with the pseudo-element outline; use `outline: none` on these buttons only in their `:focus-visible` rules, with the explicit replacement outline above. Ensure no ancestor clips the expanded hit area. In particular, Close near a short image must still have a fully reachable target inside the viewport.
- [x] Remove transform from the Back button transition and hover/active rules, leaving color feedback intact. Add:

```css
@media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
  .backButton > svg {
    transition: transform 150ms ease;
  }

  .backButton:hover > svg,
  .backButton:active > svg {
    transform: translateX(-0.125rem);
  }
}
```

This preserves the visible Back motion while preventing the enlarged hit target and focus outline from moving.

- [x] Run `npx playwright test tests/e2e/project-detail-controls.spec.ts tests/e2e/projects-filter.spec.ts --project=chromium` and `npx vitest run tests/unit/components/project-detail.test.tsx`. Run targeted ESLint on modified tests. Inspect normal and reduced-motion hover to confirm Back's box and pseudo-element center stay fixed.
- [x] Review and commit only the task files if executing with commits. If plan 003 also changed the component test, preserve that coverage and stage only this task's additions.

## Behavior and feel checks

### Concrete browser regression

Use this as the Close hit-test regression in `tests/e2e/project-detail-controls.spec.ts`. Duplicate the viewport-independent assertion flow for Back and parameterize desktop/mobile as specified above. A pseudo-element extending beyond a bounding box must be proved with pointer hit testing, not `boundingBox()` alone.

```ts
import { expect, test } from "@playwright/test";

test("Close accepts a click below its visible chip", async ({ page }) => {
  await page.goto("/projects");
  await page.getByRole("button", { name: /sellpath/i }).click();
  await page.getByRole("button", { name: /View larger image:/ }).first().click();
  const close = page.getByRole("button", { name: "Close image preview" });
  const hitArea = await close.evaluate((button) => {
    const style = getComputedStyle(button, "::before");
    return { width: parseFloat(style.width), height: parseFloat(style.height) };
  });
  expect(hitArea.width).toBeGreaterThanOrEqual(44);
  expect(hitArea.height).toBeGreaterThanOrEqual(44);
  const box = await close.boundingBox();
  if (!box) throw new Error("Close must have a visible box");
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 + 20 };
  expect(await close.evaluate((button, position) => {
    const target = document.elementFromPoint(position.x, position.y);
    return target === button || (target !== null && button.contains(target));
  }, point)).toBe(true);
  await page.mouse.click(point.x, point.y);
  await expect(page.getByRole("dialog", { name: "Expanded project image" })).toHaveCount(0);
});
```

- [ ] Tab through detail and lightbox; the focus outline visibly surrounds the full hit area, with no duplicate outline.
- [ ] At desktop/mobile widths and 200% zoom, test Back, Close, and nearby title/image regions. Targets do not overlap another interactive control or extend outside the viewport.
- [ ] Confirm Close clicks dismiss exactly once, clicking the image itself keeps the dialog open, and backdrop and Escape still dismiss.
- [ ] Tap near the visible boundaries on a real touch device. Back and Close respond reliably without enlarging the visible icon or chip.

## Out of scope and verification status

No general button sizing changes, lightbox animation, video control work, or alteration of the existing focus-trap structure. Implementation passed ten Chromium control cases, 19 component checks, and targeted ESLint, followed by task and integration review approval. The combined four-plan verification passed all 25 new Chromium cases and 31 unit checks. The controls fixture option was corrected to `contextOptions.reducedMotion`, then the three affected motion/device cases passed again. Existing project-filter and typecheck failures are recorded in the plan index.

Real expanded-area hit testing, boundary clicks/taps, visible geometry, full target viewport bounds, focus rings, focus/scroll restoration, keyboard activation, Escape/backdrop dismissal, and nearby image behavior were checked. Touch used Chromium emulation; 200% reflow used reduced CSS viewports. Physical-device reliability and native browser zoom remain unverified. No commit or staging was performed.
