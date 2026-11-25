# 037 — Simplify the enlarge-image button

- **Commit:** `5a4d6d2` plus the current dirty working tree.
- **Status:** Superseded by the user's subsequent request to remove the enlarge icon entirely. Image buttons retain the native zoom-in cursor and open the lightbox directly. The implementation and verification below are historical.
- **Severity:** LOW; explicit user request for a background-free button and improved feedback.
- **Categories:** Purpose, easing, physicality, interruptibility, performance, accessibility, cohesion, missed opportunities.
- **Estimated scope:** Two source/test files, approximately 70 changed lines. No component/controller changes.

## Problem and focused audit

The user requests removing the enlarge button's background and improving its UI or animation. The 44px outer button is already transparent, but its 36px child paints a circular fill, shadow, and animated wash. Removing only the parent's background would leave all three visible.

This is a focused plan for the existing enlarge control, not a whole-site audit. Stack: Next.js, React, CSS Modules, Lucide; this control uses native CSS transitions. Personality: restrained editorial portfolio. Enlarge is an occasional action; hover is brief and repeatable. All eight audit categories were considered for this control: fixed hit area, descendant transform ownership, strong 150ms/100ms easing, interruptible transitions, pointer gates, reduced motion, and immediate keyboard focus already fit. The change removes decorative surface layers and replaces their state indication with icon opacity. No additional motion opportunity needs implementation.

| # | Severity | Category | Location | Finding | Fix summary |
| --- | --- | --- | --- | --- | --- |
| 1 | LOW | Cohesion / user-selected UI | `components/project-detail.module.css:264–296,306–325` | The painted circle and wash remain on the inner visual, independent of the transparent hit target. Scaling that circle on hover is unnecessary once it becomes an icon-only control. | Remove fill/shadow/pseudo-element. Retain 1px inner lift and press compression; use opacity for hover, press, reduced-motion feedback. |

## Where and current code

Repository root: `/Users/yongminkim/Development/Career/Portfolio/site`.

`components/project-detail.tsx:469–480` renders the Sellpath-only enlarge button with accessible name, native title, 17px Maximize2 icon, and the existing image-lightbox handler. Preserve this markup and scope.

```css
/* components/project-detail.module.css:248–325 */
.mediaEnlargeButton {
  position: absolute;
  right: 0.5rem;
  bottom: 0.5rem;
  display: grid;
  place-items: center;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 0;
  border-radius: var(--radius-full);
  background: transparent;
  color: var(--text);
  cursor: zoom-in;
}
.mediaEnlargeVisual {
  position: relative;
  isolation: isolate;
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  overflow: hidden;
  border-radius: var(--radius-full);
  background: var(--surface);
  box-shadow: 0 2px 8px rgb(0 0 0 / 14%);
}
.mediaEnlargeVisual::before {
  content: "";
  position: absolute;
  inset: 0;
  background: currentColor;
  opacity: 0;
  transition: opacity 140ms ease;
}
/* Active/focus/hover selectors paint this pseudo-element. */
@media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
  .mediaEnlargeButton:not(:focus-visible) .mediaEnlargeVisual {
    transition: transform 150ms cubic-bezier(0.19, 1, 0.22, 1);
  }
  .mediaEnlargeButton:hover:not(:focus-visible) .mediaEnlargeVisual {
    transform: translateY(-1px) scale(1.02);
  }
  .mediaEnlargeButton:active:not(:focus-visible) .mediaEnlargeVisual {
    transform: scale(0.97);
    transition-duration: 100ms;
    transition-timing-function: cubic-bezier(0.25, 0.46, 0.45, 0.94);
  }
}
```

## Exact target

Preserve the outer button's dimensions, position, radius for its focus outline, cursor, color, and existing 2px focus-visible outline with 3px offset. Keep the inner 36px box and center alignment, but delete its background, box-shadow, overflow, radius, isolation, positioning, pseudo-element, and unnecessary relative SVG rule. Use this feedback:

```css
.mediaEnlargeVisual {
  display: grid;
  place-items: center;
  width: 2.25rem;
  height: 2.25rem;
  opacity: 0.75;
}
.mediaEnlargeButton:not(:focus-visible) .mediaEnlargeVisual {
  transition: opacity 150ms ease;
}
@media (hover: hover) and (pointer: fine) {
  .mediaEnlargeButton:hover .mediaEnlargeVisual { opacity: 1; }
}
.mediaEnlargeButton:active .mediaEnlargeVisual { opacity: 0.6; }
.mediaEnlargeButton:focus-visible .mediaEnlargeVisual {
  opacity: 1;
  transition: none;
}
@media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
  .mediaEnlargeButton:not(:focus-visible) .mediaEnlargeVisual {
    transition: transform 150ms cubic-bezier(0.19, 1, 0.22, 1), opacity 150ms ease;
  }
  .mediaEnlargeButton:hover:not(:active):not(:focus-visible) .mediaEnlargeVisual {
    transform: translateY(-1px);
  }
  .mediaEnlargeButton:active:not(:focus-visible) .mediaEnlargeVisual {
    transform: scale(0.97);
    transition-duration: 100ms;
    transition-timing-function: cubic-bezier(0.25, 0.46, 0.45, 0.94);
  }
}
```

**Values:** The existing 150ms expo curve gives prompt hover/release; 100ms quad press is already established here and fits the audit catalog. Retain 0.97 compression. Remove hover scaling and preserve the small 1px lift to keep the exposed icon crisp. Opacity 0.75/1/0.6 replaces the removed wash with restrained rest/hover/press indication, including non-moving reduced-motion and touch feedback. Focus remains immediate and fully opaque. No background at rest, hover, press, or focus.

## Conventions

Use the same child-transform ownership as `components/project-papers.module.css`'s `.paperTab`/`.tabFace` rules. Reuse the local 100/150ms press/release convention instead of a token system or library. Reduced-motion opacity-only feedback follows the audit's accessibility guidance. CSS transitions retarget from their current values.

## Execution steps

1. Follow the isolated-worktree execution path. This repository has substantial uncommitted user work: snapshot the current relevant source/config/test state into the isolated checkout before testing; do not test only clean HEAD. Preserve before copies of the two owned files. Never reset/stash/commit the primary workspace or overwrite unrelated edits. Source preparation, tests, and integration belong to the executor; the advising agent stays read-only on source.
2. Update `tests/e2e/sellpath-image-actions.spec.ts` first: require transparent parent/visual, no shadow or painted `::before` at rest and interaction states; hover translateY -1 and scale 1 only under fine-pointer normal motion; press scale 0.97 only there; opacity 1 on fine hover/focus and 0.6 while pressed. Keep geometry, no-demo, keyboard, and lightbox focus restoration assertions. Run it against the unchanged baseline and observe failure for the painted background.
3. Apply only the local CSS changes above, removing obsolete surface selectors. No TSX changes should be necessary.
4. Add one controlled native-transition check: pause an in-flight hover, reverse to rest, and confirm continuity from the current transform and opacity, then final endpoints. Prefer paused CSS clocks over timing assumptions on this loaded host. Save frame samples and light/dark resting/hover/pressed screenshots under `plans/037-enlarge-button-evidence/`. Include one mobile screenshot. Keep actual hit rectangles unchanged.
5. Run the smallest sufficient proof: the enlarge-action browser file, `tests/e2e/sellpath-image-previews.spec.ts`, focused `tests/unit/components/sellpath-image-previews.test.tsx` and `tests/unit/components/project-detail.test.tsx`, targeted ESLint, `npx tsc --noEmit`, and whitespace checks. Use the existing primary dev server on port3000 for integration verification if still available; do not stop it. An isolated test server must have its own build directory/port.
6. Integrate only the two owned file deltas into the primary working tree after verifying its before copies still match. Recheck the primary preview after integration; report exact changes, commands/results, evidence paths, and physical-device limits. No commits or dependency changes.

## Out of scope

- Paper toggle, paper materials, label placement, centered captions, content, navigation, layout, signature/logo work, and all other current dirty work.
- Image-lightbox timing, controller, focus logic, image theming, or screenshot assets.
- New motion libraries, global tokens, React state, keyframes, shadow/filter animation, or speculative abstractions.
- Changes to which projects expose an enlarge icon; preserve existing Sellpath-only markup.

## Verification and feel-check

- [x] Background and shadow are absent from the parent, inner visual, and pseudo-elements in all states and both themes.
- [x] Native pointer hover→press→release→leave reads as one responsive icon; no bounce, inflation, target movement, or interaction with row entrance transforms.
- [x] Recorded/sampled in-flight reversal preserves the current pose and settles gently; inspect frames, not only endpoints.
- [x] Keyboard focus has visible outline, opacity1, no transform, and no transition. Enter/Escape still opens/closes the image and restores focus.
- [x] Reduced motion and touch have no lift/scale; retain opacity feedback. No sticky touch hover.
- [x] Desktop/mobile image previews and captions remain usable; the stationary click area remains ≥44px.
- [x] TypeScript, lint, focused unit/browser checks and whitespace checks pass, or identify reproduced baseline failures precisely.
- [x] Physical-device touch/high-refresh behavior is not claimed from emulation. This is an icon button rather than a drag gesture; no new gesture needs hardware testing.

## Review

Executor implementation is integrated. Only `components/project-detail.module.css` and `tests/e2e/sellpath-image-actions.spec.ts` changed from their task-start snapshots. Both primary files matched their before copies exactly before integration; no unrelated delta was overwritten.

- Baseline browser regression failed on the white inner fill, shadow, and `::before` wash.
- Isolated focused verification: 14 browser cases, 31 unit tests, TypeScript, targeted ESLint, and whitespace checks passed.
- Primary preview verification: the normal light-theme action sequence and controlled hover-reversal case passed after integration.
- Existing 44×44px target and 100/150ms timing preserved; only the visual child moves. Reduced motion and touch are opacity-only; keyboard focus is immediate.
- [Evidence and command output](037-enlarge-button-evidence/README.md) include light/dark endpoints, mobile, controlled reversal frames, and actual primary browser output.
- Physical-device touch and sustained high-refresh behavior remain unverified.

### Root motion review

| Before | After | Why |
| --- | --- | --- |
| Inner circle, shadow, and wash (`project-detail.module.css:264–296` before execution) | Transparent 36px icon container; opacity feedback (`project-detail.module.css:264–284`) | Removes the requested background in every interaction state while retaining clear feedback |
| 1.02 hover scaling plus lift | 1px lift only; existing 0.97 press and 100/150ms easing (`project-detail.module.css:293–305`) | Keeps the exposed icon crisp, responsive, and interruptible without moving its hit target |
| Stationary 44px target and keyboard/reduced-motion handling | Preserved; focus immediate, reduced-motion/touch opacity-only | Maintains accessibility and pointer stability |

**Verdict: Approve.** Reviewed the integrated source against the isolated delta, light/dark rest and hover captures, mobile capture, controlled reversal samples, and the actual primary integration test log. No feel-breaking, performance, interruption, or accessibility findings remain in this scope. The reversal start matches its sampled midpoint exactly; the target stays 44×44px. Physical touch and sustained high-refresh performance were not tested.
