# 032 — Let the paper tab settle gently after scrolling

- **Commit:** `4fb4edc` plus current working tree (including the approved 9px squircle highlight).
- **Severity:** LOW; user-selected motion refinement, not a sticky-positioning defect.
- **Category:** Missed opportunities / interruptibility and springs.
- **Status:** Superseded by the user's 2026-11-06 request for a stationary bottom-right viewport control. Scroll-follow code was removed; the historical implementation below records `fcbafe0` only.
- **Estimated scope:** Existing paper tab owner and its browser tests; no new dependency.

## Problem and scope

The user wants the desktop paper-layout control to move smoothly as they scroll. Today native sticky positioning holds it exactly at viewport center; it has no settling phase. Preserve sticky positioning and add a restrained, interruptible follow offset. Do not smooth or intercept the page's scrolling.

Focused recon: Next.js/React, installed `framer-motion` 12, CSS for deterministic transitions. This is a quiet editorial portfolio; scrolling is frequent, so the added motion must stay small. Existing 600ms paper travel, icon crossfade, 150ms hover/press feedback, and keyboard/reduced-motion behavior are intentional and remain unchanged. All eight audit categories were applied to this control; the only selected addition is vertical follow. Do not expand into an unrelated motion audit.

## Where and current code

`components/project-behind-story.module.css:243–259`:

```css
.paperRail { grid-column: 1; grid-row: 1 / -1; min-width: 0; z-index: 3; pointer-events: none; }
.paperTab {
  position: sticky;
  top: calc(50vh - 22px);
  /* 44px hit area; horizontal position follows the front sheet */
}
```

`components/project-behind-story.tsx:72–89` conditionally renders the desktop rail and button from `onToggleLayout`. `tests/e2e/project-paper-tab.spec.ts` already checks reachability, horizontal attachment, equal paper geometry, keyboard access, reduced motion, and the bottom boundary.

## Exact target

1. Retain native sticky as the baseline and failure-safe. Smooth only the button's local vertical `transform`; horizontal movement remains owned by `.paperRail`.
2. Use installed Motion values/springs, outside React render updates. A small private component in the existing TSX file may own the desktop-only button and hooks; do not introduce a shared animation framework.
3. Spring the local offset with `{ stiffness: 260, damping: 32, mass: 0.5, restDelta: 0.1, restSpeed: 2 }`. These physics are deliberately overdamped (no bounce), with a roughly 300ms settling feel. `components/project-filter.tsx` exemplifies existing installed Motion spring usage; `components/interactive-word.tsx` exemplifies local ownership. Do not change their settings.
4. Use installed `useScroll` / `useVelocity` to derive the target `clamp(-scrollVelocity * 0.012, -18, 18)`, then spring that target. Motion resets velocity to zero after scrolling stops. Scrolling down gently carries the button up at most 18px; it eases back to its original center. Upward scrolling retargets the same spring from its current position. Do not clamp a smoothed-scroll-minus-raw-scroll difference directly: that can jump 36px on a coarse direction reversal.
5. Initialize the offset at zero when mounted. No flight from page-top values when opening or resizing into desktop halfway down a page. The 0.012 velocity factor reaches the cap at 1,500px/s; ordinary slow scrolling produces smaller motion.
6. Clamp the applied offset inside the existing rail's top/bottom bounds. When measuring the button, subtract the previously applied offset to recover its native sticky position. Perform reads before the single transform write. The real 44px button, face, and tooltip move together; do not move only the visual icon.
7. Freeze the CURRENT applied offset on pointer entry/press so the hitbox never jumps out from under the pointer. When the pointer leaves, ease that offset back to zero using the same spring. Keyboard focus may clear the offset immediately to the native sticky baseline and remain static. Do not blur or change focus. Resetting to zero on pointer entry is forbidden: an 18px correction can move an edge-entered target out from under the cursor.
8. Under either `shouldReduceMotion` or runtime `prefers-reduced-motion: reduce`, clear the follow transform and use native sticky only. Re-enable without an initial flight. Mobile has no toggle and must not install a scroll-follow controller.
9. Clean up subscriptions/listeners on unmount and desktop-to-mobile changes. No React state per scroll/frame, inherited animated variables, continuous idle RAF loop, `top` animation, arbitrary timers, or new global scroll behavior.

Why these values: 18px keeps this frequent motion within the existing gap/reading composition; the overdamped spring provides gentle catch-up without oscillation. Transform-only movement isolates it from paper geometry and the separate 600ms horizontal transition.

## Execution

1. Add one meaningful browser case that fails against the present fixed-center behavior: scroll mid-paper, sample the actual button over consecutive animation frames, observe bounded displacement and monotonic settling after the peak, reverse scrolling, then verify center and clickability. Check consecutive-frame continuity (no direct -18px to +18px reversal jump). Gate old immediate-center assertions on settlement rather than deleting them.
2. Implement the local spring offset with the existing dependency and component pattern.
3. Verify hover/focus stability, runtime reduced-motion changes, bounds at both paper ends, existing desktop widths and mobile absence. Preserve all current material, fonts, dimensions, icons, squircle shape, and disclosure behavior.
4. Run targeted browser tests, component tests, ESLint, TypeScript, and diff checks. Do not touch or stage unrelated dirty files.

## Feel-check

Record/sample real wheel scrolling and the settling frames. The offset should feel attached to the paper, stay under 18px, settle without a bounce, and remain catchable during reversal. Test both split and layered views, light/dark, and emulated reduced motion. Report physical-device testing honestly. Keep the existing server running.

## Out of scope

No paper travel retiming, layout/width/gap changes, new backgrounds or icons, mobile layout changes, global smooth scrolling, scroll hijacking, or changes to standalone `public/previews/mosu-paper-menu.html`.

## Execution and motion review — 2026-11-06

Implemented by the executor in the existing paper owner, with no dependency or CSS changes. The private desktop control owns its scroll subscriptions, one spring, local transform, bounds, interaction freeze, and cleanup. The current squircle styling and pre-existing story-row edits remain untouched.

| Before | After | Why |
| --- | --- | --- |
| Native sticky control with no settling phase | Sticky baseline plus a velocity-driven, bounded single spring (`project-behind-story.tsx:24–26,42–61`) | Supplies the requested small scroll-follow motion without changing page scrolling or paper layout |
| Proposed pointer-entry reset could move the hitbox away | Freeze the current offset on entry; spring to center on leave (`project-behind-story.tsx:62–66`) | Keeps the target catchable at a nonzero offset |
| Follow controller could survive media or viewport changes | Local reduced-motion reset and subscription cleanup (`project-behind-story.tsx:31–40,68–79`); desktop-only mount | Keeps keyboard/reduced-motion interaction static and removes the controller on mobile |

**Verdict: Approve.** No outstanding motion findings within this scope.

Verification:

- Baseline regression failed at missing displacement: received `0` instead of a value below `-2px`.
- Four paper-tab browser cases passed, covering both desktop widths, geometry, reversal/settle, bounds, keyboard, and runtime reduced motion. The final strengthened scroll case also passed, holding a nonzero offset constant across six additional frames before releasing and settling.
- All 31 focused component tests and the existing mobile mosaic/media browser regression passed.
- Targeted ESLint, TypeScript, and diff checks passed.
- Ego inspected actual wheel scrolling and settled split/layered positions, dark reduced motion, and mobile absence. The task space was closed.

The loaded host caused long frame intervals and a transient unrelated lightbox cleanup failure during parallel checks; serial verification passed without retiming the spring or changing unrelated source. Frame continuity assertions account for elapsed frame time while retaining strict ±18px limits and exact center settling. No physical-device or sustained-60fps claim is made.
