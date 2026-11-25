# 033 — Refine the paper toggle's press and icon feedback

- **Commit:** `f821ccb` plus the current working tree, including “Try stacking them” / “Spread them out”.
- **Status:** Implemented, reviewed, and verified in `738f524`.
- **Severity:** LOW; user-selected click feedback refinement.
- **Categories:** Physicality, interruption, accessibility, and state indication.
- **Scope:** Existing paper-toggle TSX/CSS owner and its browser tests. No new dependency.

## Intent and focused audit

The user explicitly selected **“The button’s press and icon feedback”**. Preserve the paper/header movement exactly: 600ms with `cubic-bezier(0.645, 0.045, 0.355, 1)` and its matching Motion array. The earlier paper-easing experiment was rolled back before this plan; do not restore it.

Stack: Next.js/React, native button and body portal, local CSS, existing Lucide icons, Framer Motion elsewhere in the project. Personality: quiet editorial paper. Clicking this control is occasional; scrolling is frequent. The control remains stationary at the viewport bottom-right and never follows scroll.

All eight audit categories were applied to this narrow interaction. The fixed 44px target, focus outline, active color/inset shadow, keyboard/reduced-motion gates, and paper interpolation are appropriate. No performance defect or FPS claim is inferred from source. User-selected missed opportunity:

| # | Severity | Category | Location | Observation | Selected refinement |
| --- | --- | --- | --- | --- | --- |
| 1 | LOW | Physicality/state indication | `components/project-behind-story.module.css:255–291`; `components/project-behind-story.tsx:13–44` | Press feedback changes color/shadow instantly and the two existing icon opacities swap instantly. | Add a restrained pointer press/release on the inner visual card and an interruptible icon crossfade; the real button's position and hitbox remain static. |

## Current code

```css
.paperTab { width: 44px; height: 44px; /* border, radius, background, shadow */ }
.paperTab:active { /* background and inset shadow */ }
.tabFace { display: grid; place-items: center; width: 100%; height: 100%; }
.tabFace > svg { grid-area: 1 / 1; }
.iconSplit { opacity: 0; }
.paperRail[data-story-layout="layered"] .iconLayer { opacity: 0; }
.paperRail[data-story-layout="layered"] .iconSplit { opacity: 1; }
```

The private `PaperLayoutToggle` renders `.paperRail`, the handwritten note, and `.paperTab > .tabFace > svg`. The main owner already receives `animateLayout` (pointer vs keyboard) and `shouldReduceMotion`; pass those existing decisions to the private control instead of inventing input tracking.

## Exact target

1. **Stable native target:** `.paperTab` stays exactly 44×44px at its existing fixed viewport position. Never transform the real button or portal rail. Keep its 12px squircle and outer focus outline. Move the painted border/background/shadow and their existing selected/hover/active styles to `.tabFace`, filling the unchanged button and inheriting its corner shape. This lets only the inner visual card compress.
2. **Pointer press:** under both `(prefers-reduced-motion: no-preference)` and `(hover: hover) and (pointer: fine)`, and when the explicit reduced-motion prop is false, apply `.paperTab:active:not(:focus-visible) .tabFace { transform: scale(0.97) }`. Press duration **100ms**, easing **`cubic-bezier(0.25, 0.46, 0.45, 0.94)`**. Release from the current scale to `none` over **150ms** with **`cubic-bezier(0.23, 1, 0.32, 1)`**. No overshoot, lift, rotation, blur, spring controller, or keyframes. The existing media enlarge control in `components/project-detail.module.css` exemplifies the local 100ms press / 150ms release pattern; do not change it.
3. **Icon change:** keep the existing two Lucide SVGs in their shared grid cell. Crossfade their opacity over **160ms ease** only for pointer-triggered layout changes, using a portal data attribute derived from the existing `animateLayout && !shouldReduceMotion` decision. CSS transitions must reverse from the current opacity when toggled rapidly. No new icon library, path morphing system, or animated SVG geometry.
4. **Keyboard/reduced motion:** keyboard activation changes icon state immediately and never scales the visual card. Under OS reduced motion or explicit `shouldReduceMotion`, keep the existing instantaneous color/shadow feedback; do not scale or crossfade. Preserve all ARIA labels, pressed state, focus and semantic stage relationship.
5. **Caption/arrow:** retain exactly “Try stacking them” / “Spread them out”, existing type, position, and static rotations. No caption or arrow animation. Mobile still has no layout toggle.

Why these values: 0.97 is the audit catalog's restrained press feedback; 100ms down / 150ms release matches an existing repo pattern and feels responsive. A 160ms opacity crossfade fits the small icon's state change without slowing the 600ms sheets. Motion only changes transform/opacity on small descendants, outside React frame updates.

## Execution

1. Save before files under `/tmp/paper-button-feedback-change/before`. Preserve all pre-existing dirty files, especially current caption copy, story row indices, and paper stacking-order CSS.
2. Extend the focused browser test and watch it fail against the current instant feedback. Native pointer-down must compress the inner face while preserving the button's exact bounding box; release must restore it. Observe both intermediate icon opacities at a controlled160ms transition midpoint, then reverse from that point. Avoid wall-clock-only assumptions on this loaded host.
3. Implement only the local painted-face ownership, CSS transitions/gates, and existing decision props. Do not edit `components/project-detail.tsx` or any paper transition values.
4. Update the existing test's old `transition-duration: 0s` assertion for the face to reflect the new authorized press feedback; retain stationary-button geometry checks. Keep keyboard/reduced-motion checks, all label text, and mobile absence coverage.
5. Run the focused browser file plus existing mobile regression, targeted component tests as needed, ESLint, TypeScript, and diff checks. No production build, dependency installation, broad staging/reset, or commits before root review.

## Feel-check and boundaries

Inspect a held press and release, icon crossfade, and a rapid reversal in light/dark themes. The painted surface should compress subtly inside a fixed target, settle with no bounce, and remain easy to click. Keyboard and reduced motion remain immediate. Report physical-device limitations honestly. The paper transition is unchanged, and the button never travels while scrolling or toggling views.

## Execution review and verification — 2026-11-06

| Before | After | Why |
| --- | --- | --- |
| The painted button and hit target shared one element (`project-behind-story.module.css:255–286`) | Border/background/shadow belong to the inner face; the real 44px button stays still | Subtle press feedback no longer requires moving or shrinking the target |
| Icons switched immediately (`project-behind-story.tsx:13–26`; local icon CSS) | Existing pointer/keyboard and reduced-motion decisions gate a 160ms native opacity transition | Smooth, reversible pointer state changes while keyboard and reduced motion remain immediate |
| Paper/header interpolation was outside the clarified request | Original 600ms curve and all paper/header geometry preserved | Respects the user's explicit selection of button feedback only |

**Verdict: Approve.** No outstanding findings within the clarified scope.

Proof:

- Baseline native pointer press failed at scale `1` instead of `0.97`; baseline icon swap had no 160ms opacity transition.
- Five focused browser cases passed: native press/release and stable hitbox, controlled icon midpoint/reversal, immediate keyboard/reduced-motion paths, both desktop widths, and the existing mobile regression.
- Seven focused paper/story component cases, targeted ESLint, TypeScript, and diff checks passed.
- Ego native pointer inspection measured `matrix(0.97, 0, 0, 0.97, 0, 0)` with outer width `44px`. At 80ms of the actual 160ms icon transitions, opacities were `0.197597` and `0.802403`.
- [Visual evidence](033-button-feedback-evidence/README.md) covers the held press, icon midpoint, and dark resting state. The browser task space was closed.

Physical touch devices and sustained frame rate were not tested; the paused frames document appearance and state continuity, not an FPS claim. No dependency, controller, paper retiming, or scroll-follow code was added.
