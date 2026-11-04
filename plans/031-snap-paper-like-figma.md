# 031 — Snap the MOSU paper into alignment like a design tool

- **Commit:** `90f674d`
- **Status:** Implemented and verified inline on 2026-11-05.
- **Severity:** MEDIUM
- **Category:** Interruptibility & springs; cohesion and spatial consistency
- **Estimated scope:** Two existing files, approximately 80–120 changed lines including browser checks.
- **Preview:** `http://localhost:3000/previews/mosu-paper-menu.html`

## Problem

The user explicitly requests Figma-like magnetic snapping. The existing preview instead captures a sheet from a broad field and runs a spring while the pointer is held. This makes alignment feel like an autonomous paper animation rather than a precise placement operation. Its breakaway also changes the drag origin, so later pointer coordinates no longer produce the original placement.

Use a narrow, immediate alignment constraint with a visible guide. This is a proposed Figma-like interaction, not a claim about Figma's proprietary thresholds or implementation.

## Recon and scope

This task concerns only the standalone preview, not the React portfolio papers. It is plain HTML/CSS/JavaScript, using native Pointer Events, direct transform writes, CSS transitions for button toggles, and a local requestAnimationFrame spring for drag release. There are no motion dependencies to add. The intended personality is quiet editorial paper with precise direct manipulation. Drag feedback can occur every pointer event and must not wait for easing; occasional button toggles retain their deliberately chosen 600ms pacing.

The eight audit categories were applied to this preview's button, paper-click, keyboard, drag, release, and shadow motion:

| Category | Result |
| --- | --- |
| Purpose & frequency | Direct placement needs immediate feedback; existing instant keyboard toggles are appropriate. |
| Easing & duration | Preserve the settled 600ms button transition. The active snap needs 0ms, not another curve. |
| Physicality & origin | Preserve zero stacked tilt and the physical 7px/4px backing offset. No scale effect is needed. |
| Interruptibility & springs | Correct the spring-driven snap while held and the breakaway origin reset. |
| Performance | Retain direct transform/opacity writes, no per-event layout measurements or inherited variable writes. |
| Accessibility | Preserve keyboard alternatives, pointer cancellation and reduced-motion handling; the new guide is decorative. |
| Cohesion & spatial consistency | Derive both sheets and shadow from the same constrained position; show the target explicitly. |
| Missed opportunities | Add only a temporary alignment guide as feedback for this snap; no other new motion. |

## Findings, ordered by leverage

| # | Severity | Location | Evidence | Fix |
| --- | --- | --- | --- | --- |
| 1 | MEDIUM | `public/previews/mosu-paper-menu.html:463–479` | 36px default field, expanded hold region, and `settle(false, 'spring')` during pointermove. | Use immediate capture within 6 viewport CSS pixels and release beyond 10. |
| 2 | MEDIUM | `public/previews/mosu-paper-menu.html:466–470` | Breakaway rewrites `drag.start`, `drag.clientX`, and `drag.dx`. | Preserve the original pointerdown origin throughout the gesture. |

Separate additive opportunity: the stage markup at lines 191–199 contains no alignment guide. Add one temporary overlay, visible only while a drag is snapped.

## Where and current code

| File | Lines at baseline | Responsibility |
| --- | --- | --- |
| `public/previews/mosu-paper-menu.html` | 105–106, 191–199 | Direct tracking style, stage, paper wrapper; guide insertion point. |
| Same file | 305–327 | Saved stack geometry and live motion controls. |
| Same file | 386–438 | Pose rendering, target selection, interruptible settlement. |
| Same file | 449–497 | Pointer tracking, magnetic capture/release, cancellation and resize. |
| `tests/e2e/mosu-paper-menu-preview.spec.ts` | 103–148 | Existing desktop/mobile tests currently assert the spring-capture behavior. |

```js
// public/previews/mosu-paper-menu.html:463
const radius = Math.min(settings.magneticRange, extent * .4);
if (drag.snapped) {
  if (Math.abs(rawX) <= radius * 1.5) return;
  // Break away from the current animated position without jumping to the pointer.
  stop();
  drag.snapped = drag.magnetArmed = false;
  drag.start = { ...pose }; drag.clientX = event.clientX; drag.dx = 0;
  return;
}
// ...render the drag pose...
if (radius && drag.magnetArmed && Math.abs(rawX) <= radius) {
  drag.snapped = true;
  settle(false, 'spring');
}
```

## Exact target behavior

1. Outside the snap region, horizontal paper movement follows pointer displacement 1:1 in screen coordinates. Preserve the existing linked Y, rotation, backing position, and shadow interpolation outside that region.
2. Reuse `settings.magneticRange` but change its default to **6**, bounds to **0–24**, step to **1**, label to **Snap distance**, and unit/readout to **screen px**. These are proposed interaction values, not values supplied by animations.dev. Zero disables snapping and guides.
3. Convert the screen-space threshold once per event using `entry = settings.magneticRange / scale`. Breakaway is `exit = entry * (10 / 6)`. Do not cap the threshold using paper travel: zoom should not make the effective hit region smaller.
4. Arm capture once the raw drag position has been outside `exit`; a gesture starting peeled is already armed. Starting stacked must allow dragging outward immediately.
5. Capture when armed and `abs(rawX) <= entry`. Render the complete stacked pose **in the same pointer event**, with **0ms duration, no spring, no overshoot**. Default pose: top `{x:0,y:0,a:0}`, back `{bx:7,by:4,ba:0}`, shadow lift `0`. Respect configured stack offsets/tilt rather than introducing a second set of geometry constants.
6. While captured, keep that exact pose until `abs(rawX) > exit`. Small pointer jitter does not flicker between states. Do not schedule animation frames while held.
7. Once outside `exit`, clear capture and render the original `rawX` in that same event. Do not rebase the pointerdown origin or consume a move event. The position correction at the narrow threshold is the intentional snap/breakaway, not an animated magnetic flight. Moving back into `entry` can snap again in the same gesture.
8. Preserve `drag.start` and `drag.clientX` until pointerup/cancel. Calculate release decisions from the unsnapped gesture or the explicit captured state. Captured release commits stacked instantly; unsnapped release preserves existing stack/peel thresholds and release physics.
9. Do not call `settle()` during pointermove. Make `target(isPeeled = peeled)` able to return `target(false)` for previewing the constrained stacked pose without prematurely committing `peeled` or changing the toggle/announcement. Commit accessible state once on release, as before.
10. Show an alignment guide only while captured **and** pointerdown is active; remove it immediately on breakaway, pointerup, pointercancel, resize, or reset. No hover guide and no idle animation.

### Guide specification

Add an `aria-hidden="true"`, `pointer-events:none` overlay inside `.menu`, a sibling above the two sheets, anchored to the untransformed target rectangle. Reuse the wrapper rather than measuring transformed sheet bounds during pointermove.

- Position: absolute, inset `0`, z-index `3`.
- Horizontal guide: target top edge, from `-12px` to `calc(100% + 12px)` across the paper width.
- Vertical guide: target left edge, from `-12px` to `calc(100% + 12px)` across the paper height.
- Line color: `#d85b92`; viewport thickness **1 CSS pixel**. Since `.menu` is zoomed, set a local thickness of `1 / scale` pixels during `fit()`, not per pointermove.
- Use a data attribute on the wrapper for visibility; opacity `0`/`1`, **no transition**. Keep the guides at the paper edges so they do not obscure course text.
- These lines mark the top sheet's registration target. The backing's deliberate 7px/4px offset remains visible; do not pretend its edges coincide.

## Conventions and implementation steps

1. Read both files above and the current working-tree diff; preserve unrelated portfolio edits.
2. Update the existing browser tests first to assert threshold-based immediate capture. Their current expectation of 20px/10px spring capture is intentionally obsolete.
3. Reuse the existing `.stage[data-motion="direct"]` rule at line 105 and `render()` at line 386 as the exemplar for direct tracking. Extend `target()` minimally to accept an explicit state; keep `stop()` for interrupting an already-running release/toggle on pointerdown.
4. Replace the broad spring/capture branch with the threshold/hysteresis rules above. Keep one pose renderer and one pointerdown coordinate origin.
5. Add the guide markup/styles and cleanup in the existing gesture lifecycle. Reset, resize and reduced-motion preference changes must clear the guide and drag state together.
6. Update the existing live control descriptor and its export/reset expectations. No new control system, library, or persistent preference layer.
7. Run the focused checks and inspect the gesture in Chrome using computer use.

## Out of scope

- Actual portfolio project components and their animations.
- Saved paper optics/colors/font values: opacity .45/.40, blur .3px, contrast .96, grain .14, pairing weight 400.
- The deliberate 600ms button toggle and current drag-release spring outside active snapping.
- Free two-dimensional dragging, snapping to arbitrary objects, multiple snap targets, rulers, Figma UI chrome, sound, haptics, or a new animation library.
- Additional config knobs for guide color, guide timing, hysteresis or strength.

## Verification

**Automated**

```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/mosu-paper-menu-preview.spec.ts --project=chromium --workers=1
npx eslint tests/e2e/mosu-paper-menu-preview.spec.ts
git diff --check
```

- [ ] At 1280px and 390px, drag from either side. At raw screen offset 7px, remain unsnapped. At 5px, assert exact configured stack transforms immediately without `expect.poll()` waiting for a spring; guide visible.
- [ ] While captured, move to 9px: still aligned. Move to 11px: guide hidden and top X equals `11 / scale` in the same event. The next move to 12px yields `12 / scale`, proving the origin was not reset.
- [ ] Cross back to 5px, snap again, release, and assert stacked state with guide hidden. A subsequent tap must still toggle normally.
- [ ] Use actual page zoom/fit scales to verify thresholds are 6/10 screen pixels rather than local paper pixels.
- [ ] Range zero disables capture and the guide; reset restores 6; exported JSON contains 6.
- [ ] Cancellation restores the pre-gesture state and removes guides. Resize, reset and preference changes leave no captured drag, pending motion or guide behind.
- [ ] Reduced motion uses the same direct snap without bounce or tween; keyboard alternatives remain usable and no decorative guide enters the accessibility tree.
- [ ] Existing optics, synchronized slots, button toggles, exports, mobile bounds and drag-release tests pass.

**Feel check**

- [ ] In Chrome, slowly approach from either side, stop just outside the threshold, then cross it: one crisp correction into alignment, with no autonomous travel afterward.
- [ ] Scrub a short recording of capture and breakaway. While pointerdown, every non-captured frame follows the pointer and the guide appears exactly on the capture frame.
- [ ] Wiggle around the threshold and reverse repeatedly: no chatter, drift, lost displacement or movement after the pointer stops.
- [ ] Try the same on a physical touch device. If unavailable, explicitly report touch emulation as the limit.

## Notes

This plan is based on the current code and the user's Figma reference. Figma itself was not measured during this audit. The exact threshold and guide color are explicit proposed defaults for this prototype, and the live snap-distance control allows adjustment after implementation.

## Implementation result — 2026-11-05

Implemented in the existing standalone HTML and its browser tests. Active snapping is immediate at 6 screen pixels, uses 10px hysteresis, preserves the pointerdown origin, and displays a non-interactive 1px edge guide. Shared cleanup removes capture and guides on release, cancellation, resize, reset, setting changes and reduced-motion changes. Button timing and saved paper materials are preserved.

Verification: all 10 Chromium browser tests passed, including both drag directions at 1280px/390px and interruption/disabled-range cases. Targeted ESLint and `git diff --check` passed. Native Chrome return-drag landing was inspected. Captured guide screenshots were inspected. Physical touch-device testing and frame-by-frame video scrubbing were not performed; mobile coverage is browser emulation.

### User follow-up — guides removed

The user requested removal of the pink guides. The guide overlay, styles and guide-only state writes were removed. Immediate 6px snapping, 10px breakaway and pointer tracking remain. Do not restore the historical guide specification above.
