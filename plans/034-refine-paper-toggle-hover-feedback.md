# 034 — Refine the paper toggle's hover feedback

- **Commit:** `738f524` plus the current working tree and approved caption copy.
- **Status:** Implemented, reviewed, and verified in `5a4d6d2`.
- **Severity:** LOW; user-selected hover polish.
- **Categories:** Feedback, physicality, interruption, accessibility, and cohesion.
- **Scope:** Existing paper-toggle CSS and browser tests. No TSX, dependency, or controller changes.

## Focused audit

The user explicitly asks for hover animation on the existing fixed desktop button. Stack: Next.js/React, native CSS on a painted inner face, Lucide icons, Framer Motion elsewhere. Personality: restrained editorial paper. Hover is brief and repeated, so feedback must finish within 150ms and remain small. Click feedback already has 100ms compression, 150ms release, a 160ms icon crossfade, and a stationary 44px button.

All eight audit categories were checked for this control. Existing press, icon transition, hit area, pointer/reduced-motion gating, transform ownership, and keyboard behavior are appropriate. Do not retime them or animate the paper/annotation. Selected missed opportunity:

| # | Severity | Category | Location | Observation | Refinement |
| --- | --- | --- | --- | --- | --- |
| 1 | LOW | Physicality/feedback | `components/project-behind-story.module.css:348–365` | Hover changes only fill and border; the inner face already owns an interruptible transform transition for press/release. | Extend that same inner transform to a restrained hover state; never transform the real button. |

## Current code

```css
@media (hover: hover) and (pointer: fine) {
  .paperTab:hover:not(:active) .tabFace { /* existing fill / border feedback */ }
}
@media (prefers-reduced-motion: no-preference) {
  @media (hover: hover) and (pointer: fine) {
    .paperRail[data-reduced-motion="false"] .paperTab:not(:focus-visible) .tabFace {
      transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1);
    }
    .paperRail[data-reduced-motion="false"] .paperTab:active:not(:focus-visible) .tabFace {
      transform: scale(0.97);
      transition-duration: 100ms;
      transition-timing-function: cubic-bezier(0.25, 0.46, 0.45, 0.94);
    }
  }
}
```

## Exact target

Inside the existing nested `no-preference` / fine-pointer media gate, add this state to the existing owner:

```css
.paperRail[data-reduced-motion="false"] .paperTab:hover:not(:active):not(:focus-visible) .tabFace {
  transform: translateY(-1px) scale(1.02);
}
```

Reuse **150ms `cubic-bezier(0.23, 1, 0.32, 1)`** from the existing face transition. Do not add a separate hover curve/timer. The 1px lift signals availability; 1.02 is the audit catalog's restrained hover scale. Only the painted descendant moves, avoiding hover-target flicker. `:not(:active)` lets the existing 0.97 press win cleanly. On release while hovered, the face returns to the hover state; on pointer leave it returns to `none`. CSS transitions retarget from their current values without a restart or bounce.

Keep existing color/border/selected/pressed states and all press/icon timing. No new shadow/blur animation, spring, global variable, event listener, React state, or `will-change`.

The outer 44px control and its viewport position must remain exact. Keyboard focus, reduced motion (OS and explicit prop), and coarse pointers must not lift or scale. Caption and arrow remain static; mobile retains no layout toggle. Paper/header interpolation retains its original 600ms curve.

## Execution and verification

1. Save before files under `/tmp/paper-hover-feedback-change/before`; preserve all dirty work, especially caption wording, story rows, and material stacking changes.
2. Add one meaningful browser case and observe its baseline failure: native hover must reach scale1.02 / translateY−1 while the actual button's box stays unchanged. At rest the present implementation remains scale1 / Y0.
3. Add only the specified local CSS state. Follow the existing press/release pattern and media gates in this same file; `components/project-detail.module.css` provides the established inner-surface hover/press ownership pattern, but is out of scope.
4. Update existing press and viewport tests to expect the hovered face after pointer-up/hover, then move the pointer away and verify `none`. Do not change outer-button geometry assertions or weaken icon/reduced-motion tests.
5. Check interruption: pause the real transform transition at an intermediate value, move the pointer out, and confirm reversal starts from the same transform and settles to `none`. Controlled CSS clocks are preferred over wall-time samples on this loaded host.
6. Check hover→press→release→leave, keyboard focus, OS reduced motion, and mobile absence. Run the focused browser file plus existing mobile regression, targeted lint/TypeScript and diff checks. No production build, installs, broad staging/reset, or commit before root review.

## Feel-check and boundaries

Inspect light/dark resting, hovered, and pressed states. The card should feel responsive and gently raised, never inflate or float continuously. Scrub a transition/reversal and confirm no snap, oscillation, or shifting hit target. Physical touch/high-refresh behavior must not be claimed from desktop emulation. Preserve the 100/150ms press/release and 160ms icon treatment from plan033.

## Execution review and verification — 2026-11-06

The production change is exactly the selected three CSS lines, extending the existing inner-face owner. No TSX, timing, caption, icon, paper, dependency, or controller changes were made.

| Before | After | Why |
| --- | --- | --- |
| Hover changed fill/border without a spatial cue (`project-behind-story.module.css:348–365`) | Inner face rises 1px and scales to1.02 over the existing150ms quint transition | Provides restrained hover feedback without moving the hit target |
| Release settled to baseline even while hovered | Release settles to the hovered pose; pointer leave settles to baseline | Keeps the hover→press→release sequence coherent |
| Keyboard/reduced-motion paths were stationary | Same media/prop/focus gates remain in force | Preserves immediate keyboard feedback and reduced-motion behavior |

**Verdict: Approve.** No outstanding findings in this scope.

Proof:

- Baseline native hover test failed at scale1 rather than1.02.
- Six focused browser cases passed, covering controlled intermediate hover/reversal, press/release/leave, icons, keyboard/reduced motion, both desktop widths, and existing mobile behavior.
- Targeted ESLint, TypeScript, and diff checks passed.
- Native Ego inspection observed the same outer44×44px rectangle for hover, press, release, leave, and reduced motion. Inner transforms: hover/release `matrix(1.02,0,0,1.02,0,-1)`; press `matrix(.97,0,0,.97,0,0)`; leave/reduced `none`.
- [Endpoint evidence](034-hover-feedback-evidence/README.md) was inspected in light/dark themes, and the browser task space was closed.

The original600ms paper/header easing remains intact. Physical touch and sustained frame-rate behavior were not tested; no such performance claim is made.
