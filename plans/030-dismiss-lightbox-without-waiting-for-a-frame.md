# 030 — Dismiss the lightbox without waiting for an animation frame

- **Commit:** `16cfc72`, plus the existing uncommitted portfolio work
- **Severity:** HIGH
- **Category:** Performance; cohesion and spatial consistency
- **Estimated scope:** Three source files and two existing test files, approximately 120–170 changed lines
- **Status:** Implemented and verified on 2026-11-04
- **Dependency:** None; independent of paper-layout plans 028 and 029

## Problem

The user reports that the X remains visible after closing an enlarged screenshot. In the inspected Chromium session, the configured 180ms exit did not begin for approximately one second: the whole dialog remained fully opaque through 1000.6ms, first sampled fading at 1026.8ms, and was removed at 1203.3ms. This is delayed animation startup, not a deliberately long fade or a tooltip timeout.

The exit currently depends on Framer Motion's animation-frame-driven presence lifecycle. Idle `requestAnimationFrame` samples arrived at 0, 1003, 2004 and 3004ms in this session, although the document reported visible and focused. The X has no immediate closing state and waits for the ancestor's delayed fade. It is also outside the element that shrinks, so the image and dismiss control do not share a transform owner.

The browser's low frame cadence is an environmental observation, not a claim that every browser runs at one frame per second. Do not “fix” this by changing the 180ms fade to another arbitrary duration. Make dismiss feedback and cleanup independent of the next animation frame.

## Where

All paths are relative to `/Users/yongminkim/Development/Career/Portfolio/site`.

| File | Lines at audit | What's there |
| --- | --- | --- |
| `components/project-image-lightbox.tsx` | 34–35, 93–148 | 280ms entrance, 180ms exit; Motion owns both backdrop fade and visual scale |
| `components/project-image-lightbox.tsx` | 37–91 | Scroll lock, focus capture/trap/restoration, Escape handler |
| `components/project-image-lightbox.tsx` | 106–135 | Static X is a sibling of the separately animated image/demo |
| `components/project-detail.tsx` | 647–660 | Portal retains the removed preview through `AnimatePresence` |
| `components/project-detail.module.css` | 459–534 | Existing modal geometry, X placement, image sizing and theme colors |
| `tests/e2e/lightbox-motion.spec.ts` | 11–41 | Checks exit retention and reduced motion, but not time from close to exit startup |

### Current code

```tsx
// components/project-image-lightbox.tsx
const enterTransition = { duration: reducedMotion ? 0 : 0.28, ease: LIGHTBOX_EASE };
const exitTransition = { duration: reducedMotion ? 0 : 0.18, ease: LIGHTBOX_EASE };

<motion.div
  initial={{ opacity: reducedMotion ? 1 : 0 }}
  animate={{ opacity: 1 }}
  exit={{ opacity: reducedMotion ? 1 : 0, transition: exitTransition }}
  onClick={onClose}
>
  <div className={styles.lightboxContent}>
    <button onClick={onClose}><X /></button>
    <MotionImage
      initial={{ transform: reducedMotion ? "scale(1)" : "scale(0.95)" }}
      animate={{ transform: "scale(1)" }}
      exit={{ transform: reducedMotion ? "scale(1)" : "scale(0.95)", transition: exitTransition }}
    />
  </div>
</motion.div>
```

## Evidence and focused audit

[Raw measurements](030-lightbox-close-evidence/measurements.json) include the first frame-sampled dismissal and a second run sampled with a 25ms timer and MutationObserver. The first run's 2038.6ms final frame is an upper bound on removal; use the second run's MutationObserver result, 1203.3ms, for actual removal time. No artificial slowdown was applied.

| # | Severity | Category | Location | Finding | Fix summary |
| --- | --- | --- | --- | --- | --- |
| 1 | HIGH | Performance / cohesion | `components/project-image-lightbox.tsx:93`, `components/project-detail.tsx:649` | A 180ms exit waits about 1000ms to start with throttled animation frames; the X has no immediate dismiss feedback | Start a native CSS closing state from the event; hide the X immediately; finish with a cleanup-owned 180ms timer |

Coverage is deliberately limited to the reported lightbox path, its X, its scale/fade and its enlarge trigger:

| Category | Result |
| --- | --- |
| Purpose / frequency | An occasional portfolio image preview justifies a short transition; no reason to retain a dismiss affordance after it is activated |
| Easing / duration | Existing asymmetric curve and 280/180ms split are suitable; no timing retune proposed |
| Physicality / origin | Center origin and 0.95 scale are appropriate; retain them |
| Interruptibility / springs | No spring needed; repeated dismissals must not restart or extend the close timer |
| Performance | Reproduced animation-frame-dependent startup; corrective work is finding 1 |
| Accessibility | Preserve focus trapping, delayed focus restoration, scroll locking, 44px hit area, and the current instant reduced-motion path |
| Cohesion / spatial consistency | Put the image/demo and X in the same transform owner, rather than scaling the visual alone |
| Missed opportunities | None proposed; additional motion would not address the report |

## Target

Use one local closing state in `ProjectImageLightbox`, with native CSS transitions and a bounded close lifecycle. The parent continues to own which preview is selected; the lightbox owns finishing its dismissal before calling the parent's `onClose`.

Exact behavior:

- Normal entrance: opacity 0 → 1 on the backdrop and scale 0.95 → 1 on the content group, **280ms**, `cubic-bezier(0.25, 1, 0.5, 1)`.
- Normal dismissal: set `data-closing="true"` directly from X, backdrop or Escape; transition backdrop opacity 1 → 0 and content scale 1 → 0.95 over **180ms**, with that same curve.
- Set the X's own opacity to **0 immediately** when closing, with no opacity transition. Keep it mounted/focusable until cleanup: do not use `display: none`, `visibility: hidden`, `disabled`, or `aria-hidden` on the focused control.
- Start a cleanup-owned **180ms** timeout from the close request, without waiting for `requestAnimationFrame`, `transitionend`, or a Motion completion callback. Then invoke `onClose` exactly once. Repeated close requests must neither restart nor extend that timer.
- Reduced motion: preserve the current immediate dismissal, no scale movement and no animation delay. Do not introduce a new fade duration in this bug fix.
- Keep the modal, keyboard trap and scroll lock alive until final cleanup; restore the exact opening trigger and previous overflow only on unmount.

Representative CSS (merge into the existing selectors; preserve dimensions and colors):

```css
.lightbox {
  opacity: 1;
  transition: opacity 280ms cubic-bezier(0.25, 1, 0.5, 1);
}
.lightboxContent {
  transform: scale(1);
  transform-origin: 50% 50%;
  transition: transform 280ms cubic-bezier(0.25, 1, 0.5, 1);
}
.lightbox[data-closing="true"] {
  opacity: 0;
  transition-duration: 180ms;
}
.lightbox[data-closing="true"] .lightboxContent {
  transform: scale(0.95);
  transition-duration: 180ms;
}
.lightbox[data-closing="true"] .lightboxCloseButton {
  opacity: 0;
  transition: none;
}
@media (prefers-reduced-motion: no-preference) {
  @starting-style {
    .lightbox { opacity: 0; }
    .lightboxContent { transform: scale(0.95); }
  }
}
@media (prefers-reduced-motion: reduce) {
  .lightbox, .lightboxContent { transition: none; }
  .lightboxContent { transform: none; }
}
```

Also apply the reduced-motion rules when the component's explicit `shouldReduceMotion` prop is true; expose its resolved value as a data attribute so CSS and JavaScript use the same preference.

**Why these values:** 280ms/180ms and the cubic-bezier preserve the existing lightbox's established feel; 0.95 preserves its modest centered scale. A timer bounds lifecycle cleanup without relying on animation frames. Immediate X feedback confirms that the close request was received.

## Conventions to follow

- `components/site-header.tsx:105–109` already uses a local closing flag and cleanup-owned **180ms** timer for native CSS dismissal. `components/site-header.module.css:246–270` demonstrates the associated closing selector and `@starting-style`. Reuse this ownership pattern, not its unrelated menu geometry or curve.
- `components/project-detail.tsx:562–580` groups related controls inside one motion owner. For the lightbox, the equivalent group is `.lightboxContent`, containing both X and visual.
- Preserve `LIGHTBOX_EASE`'s existing numeric curve when transferring ownership to CSS. No new global motion-token system is needed.

## Steps

1. Add a failing browser regression in `tests/e2e/lightbox-motion.spec.ts` that delays application `requestAnimationFrame` callbacks by **1000ms** only after the dialog is fully open. Install a gated wrapper before application scripts load so captured references also pass through it; preserve cancellation of both native frame IDs and delayed timer IDs. Do not block the main thread or fake the CSS compositor clock. Click X, verify its own opacity becomes 0 immediately, and measure DOM removal with a MutationObserver rather than rAF. Require removal within **300ms**, allowing 120ms scheduling slack above the 180ms exit. Restore all instrumentation when the context closes.
2. In `ProjectImageLightbox`, add one local `closing` boolean, an idempotence ref and a timer ref. Route X, backdrop and Escape through a stable `requestClose` callback. Resolve reduced-motion from the existing prop/hook; keep a current preference ref if needed so updating the preference does not tear down the focus/scroll resource effect. Clear the close timer on unmount.
3. Change the outer Motion element to a regular div with `data-closing` and a resolved reduced-motion data attribute. Make `.lightboxContent` the only scale owner. Replace `MotionImage` with `Image` and the demo's inner `motion.div` with a regular div. Keep image source/theme selection, dimensions, demo loading and existing refs intact. Retain the `data-preview-visual` test hook on the new shared content group and update affected assertions to inspect this owner.
4. Add the CSS transitions above. Preserve the X's 24px visible size, expanded 44px hitbox, image aspect ratio, portrait bounds, theme colors and backdrop pointer blocking. Do not disable pointer events on the whole closing overlay; that would allow click-through.
5. In `ProjectDetail`, remove only the lightbox's `AnimatePresence` wrapper and unused import. Its existing conditional portal remains. Do not call the final parent `onClose` until the lightbox's timer has finished, except for immediate reduced-motion dismissal or external unmount.
6. Update the existing unit exit-lifecycle case in `tests/unit/components/project-detail.test.tsx`: X becomes visually dismissed immediately, the dialog and scroll lock remain during the 180ms interval, repeated requests do not extend it, and focus/overflow restore only on removal. Verify an external unmount cancels the timer. Preserve the existing static-image and interactive-dialog behaviors.

## Out of scope

- No changes to screenshot assets, image fitting, project text or demo contents.
- No changes to the enlarge icon's recently approved hover/press treatment or text-link placement.
- Do not change paper-layout transitions, About motion, header behavior or global timing values.
- Do not add libraries, a generalized dialog controller, rAF polling, or another independent X animation.
- Preserve existing unrelated dirty files; do not reset, stage or commit them.

## Verification

Implementation uses native CSS entrance/exit transitions and one guarded, cleanup-owned 180ms timeout. X, backdrop and Escape share the same close request. The content wrapper owns the image/demo and X transform; the X's own opacity becomes zero immediately. Reduced motion dismisses immediately.

- Unit command above: **31 tests passed**, including repeated close requests, external unmount cancellation, focus/overflow restoration and runtime explicit reduced-motion changes.
- Four listed Playwright suites: **28 cases passed** across the initial run and the subsequent controls-suite rerun. The first run exposed geometry assertions sampling the X during its newly shared entrance scale; the controls helper now waits for settled geometry. All 10 controls cases then passed, including desktop/mobile, zoom reflow and touch emulation. The other 18 cases passed in the initial run.
- The new regression was observed failing before implementation, then passing with application animation frames delayed by 1000ms: X opacity is zero immediately and MutationObserver removal occurs within 300ms.
- `npx tsc --noEmit`, targeted ESLint on all five modified TS/TSX files, and `git diff --check`: **passed**.
- Ego Chromium, without injected delay: X opacity was zero at **2.8ms**, backdrop opacity was already falling by **26.1ms**, and DOM removal occurred at **183.8ms**. Timer samples retained modal focus and scroll lock throughout exit. Effect cleanup then restored empty overflow and the exact enlarge trigger. [Post-fix measurements](030-lightbox-close-evidence/after-fix.json).
- Browser inspection covered dark landscape, light portrait, and light interactive chat with emulated reduced motion; Escape, backdrop and X dismissal all completed. Automated cases cover both themes, mobile and reduced motion. Physical touch hardware was unavailable; touch results are emulation.

## Audit limits

Only the reported lightbox close path was audited; this is not a whole-site motion assessment. Chromium timing observation is evidence of a scheduling-sensitive failure, not proof that all user environments have the same frame cadence. The initial audit changed documents and measurements only; the subsequently authorized fix changed three source files and three existing test files. No dependencies changed and no production build was run.
