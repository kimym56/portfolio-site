# 036 — Keep the paper toggle's hover background steady

- **Commit:** `5a4d6d2` plus the current working tree, including completed plan 035.
- **Status:** Implemented; motion-reviewed and verified on 2026-11-06. Integrated into the current working tree without a commit.
- **Severity:** LOW; user-reported visual polish.
- **Category:** Cohesion / hierarchy.
- **Estimated scope:** Existing paper CSS and focused browser tests; no markup changes.
- **Dependency:** Completed 035 icon-layer hover. Independent of pending 028/029.

## Problem

The bottom-right paper-layout control now separates the stacking icon's two layers on hover. Its older full-face hover tint still runs alongside that gesture, and the user dislikes the background change. Replace that hover tint with a slightly clearer border while keeping the background appropriate to the current selected state.

This is a focused refinement of an occasional interaction on a quiet editorial portfolio. The purpose is to acknowledge hover with a small outline change and the existing icon gesture. It does not need an additional lift, glow, scale, shadow animation, or moving annotation.

## Where

Repository root: `/Users/yongminkim/Development/Career/Portfolio/site`.

| File | Current lines | Ownership |
| --- | --- | --- |
| `components/project-papers.module.css` | 196–236 | Stationary hitbox, painted face, selected/active colors, icon visibility |
| `components/project-papers.module.css` | 288–316 | Hover fill, face transition, press, completed icon-layer separation |
| `components/project-papers.tsx` | 14–48 | Portal, semantics and existing icons; read only |
| `tests/e2e/project-paper-tab.spec.ts` | 3–238 | Hover/reversal, press, keyboard, reduced motion, geometry and coarse-pointer checks |

### Current code

`components/project-papers.module.css:211`:

```css
.paperTab[aria-pressed="true"] .tabFace {
  background: color-mix(in srgb, var(--paper-ink) 7%, var(--paper));
  border-color: color-mix(in srgb, var(--paper-ink) 25%, var(--paper-edge));
}

.paperTab:active .tabFace {
  background: color-mix(in srgb, var(--paper-ink) 12%, var(--paper));
  box-shadow: inset 0 1px 3px rgb(0 0 0 / 12%);
}
```

The base `.tabFace` uses `background: var(--paper)` and a `1px solid var(--paper-edge)` border. The selected-state colors above must remain intact.

`components/project-papers.module.css:288`:

```css
@media (hover: hover) and (pointer: fine) {
  .paperTab:hover:not(:active) .tabFace { background: color-mix(in srgb, var(--paper-ink) 9%, var(--paper)); }
}

@media (prefers-reduced-motion: no-preference) {
  .paperRail[data-layout-animate="true"] .tabFace > svg {
    transition: opacity 160ms ease;
  }
  @media (hover: hover) and (pointer: fine) {
    .paperRail[data-reduced-motion="false"] .paperTab:not(:focus-visible) .tabFace {
      transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1),
        background-color 150ms ease, border-color 150ms ease;
    }
    .paperRail[data-reduced-motion="false"] .paperTab:active:not(:focus-visible) .tabFace {
      transform: scale(0.97);
      transition-duration: 100ms;
      transition-timing-function: cubic-bezier(0.25, 0.46, 0.45, 0.94);
    }
    /* Completed 035 path-hover rules follow; preserve them exactly. */
  }
}
```

## Target

Replace only the contents of the existing standalone fine-pointer hover media block with:

```css
@media (hover: hover) and (pointer: fine) {
  .paperTab:not(:focus-visible) .tabFace {
    transition: border-color 150ms ease;
  }
  .paperTab[aria-pressed="false"]:hover:not(:active):not(:focus-visible) .tabFace {
    border-color: color-mix(in srgb, var(--paper-ink) 20%, var(--paper-edge));
  }
}
```

Do not change the normal-motion media block below it. Its existing, more specific face transition continues to own transform/background/border timing during pointer press and layout selection. The new lower-specificity border-only transition supplies gentle color feedback when OS or explicit reduced motion disables that normal-motion rule. Pure color feedback requires no movement and must remain available under reduced motion.

State contract:

| State | Background | Border / movement |
| --- | --- | --- |
| Split view at rest | Existing `var(--paper)` | Existing edge color; no movement |
| Split view hovered, not pressed | Same background as split rest | 20% ink mixed into existing edge over 150ms; completed 035 layer separation when motion is allowed |
| Layered view at rest or hovered | Existing 7% selected tint | Preserve existing 25% selected border; Columns2 stays still |
| Pointer pressed | Existing 12% active tint | Existing inset shadow and normal-motion 0.97 compression; no new hover border rule |
| Keyboard focus | Existing state-dependent background | Existing focus outline; no new transition or movement from this plan |
| Reduced-motion hover | Same background as the corresponding rest state | Same border feedback as above; no new transform |
| Coarse pointer | Existing state-dependent background | No fine-pointer hover border or transition; tap still works |

The selected border is already stronger than the proposed unselected hover border. Restrict the new border color to `aria-pressed="false"` so hovering the selected button never weakens its state indication. There is no requirement for another border change in layered view.

**Why these values:** 150ms is the current control's color-transition duration and the audit catalog's upper hover budget. `ease` is the catalog's appropriate category for small color changes and the existing local convention. The 20% mix is a selected visual target, not a catalog constant: it makes the resting edge clearer while remaining below the existing 25% selected mix. Keep border width at 1px so geometry never changes.

## Conventions to follow

- Native CSS transitions in the existing CSS module own this feedback. Keep the current theme variables; do not introduce global tokens or an animation controller.
- The same file's selected-state rule is the exemplar for theme-aware `color-mix()` borders. `components/theme-toggle.module.css` is the exemplar for a stationary control with separate child motion and pointer/motion gates.
- Keep `aria-pressed`, accessible names, focus outlines and the fixed 44×44px target. Do not change `PaperLayoutToggle` or its portal.
- Do not delete the existing `background-color` transition from the normal-motion face rule: selected/active background changes still intentionally use it, even though hover no longer changes the background.

## Steps

1. Re-read the current CSS owner and focused browser test. Preserve all unrelated dirty work and the completed ProjectPapers migration. Match the code excerpts if line numbers have moved.
2. Apply only the standalone hover-block replacement above. Preserve all selected/active styles, normal-motion rules and plan 035 path selectors.
3. Extend the existing focused browser coverage with a small case for the user-visible color behavior in light and dark themes. Sample settled computed background/border at rest and hover: split background stays equal and border changes; selected background and border stay equal across hover. Move the pointer away and await settlement before each rest sample. Compare observed colors within each state rather than hardcoding theme RGB output.
4. Cover reduced motion and keyboard/coarse-pointer behavior by adding assertions to the current cases where practical. Reduced-motion split hover must retain the same background and show the new border cue without path/face movement. Keyboard focus must retain its outline and immediate state changes. Coarse-pointer synthetic hover must leave both background and border at rest values.
5. Run focused checks and inspect the resulting diff. Do not introduce a fixture system, copied CSS snapshots, tests for every declaration, or a separate animation library.

## Out of scope

- No source changes outside the paper CSS and its focused browser test.
- No changes to icon separation, 150ms quint path easing, 100ms press, 150ms release, 160ms icon crossfade, or 600ms paper/header interpolation.
- No removal of selected/active background colors; the user requested a different hover treatment.
- No new shadow/glow/ring animation, border-width change, scale/lift, blur, JavaScript, dependency, or React state.
- No annotation, layout, content, typography, mobile behavior, portal or API changes.
- No installs, production builds, commits, broad formatting or restoration of historical files.

## Verification

The original checklist below is the implementation specification; completed execution results follow it.

**Static and behavior**

- [ ] `npx tsc --noEmit`
- [ ] `npx eslint tests/e2e/project-paper-tab.spec.ts`
- [ ] `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/project-paper-tab.spec.ts --project=chromium --workers=1`, using the existing server when available. If unavailable, use the repo's configured test server; do not stop someone else's server.
- [ ] `git diff --check -- components/project-papers.module.css tests/e2e/project-paper-tab.spec.ts`
- [ ] In both themes and layout states, pointer enter/leave alone never changes the settled face background. Background changes during actual press/selection remain intact.
- [ ] Split hover strengthens only the border, returns it on leave, and reverses smoothly if interrupted. Use the existing controlled CSS-clock pattern to inspect the real `border-color` transition when recording a reversal; do not rely on tight wall-clock timing.
- [ ] Reduced-motion border feedback is available with no movement. Keyboard focus and selected border remain intact; coarse pointers receive no synthetic hover treatment.
- [ ] All completed icon, press, crossfade, desktop geometry and coarse-pointer tap cases still pass without weakened assertions.

**Feel-check**

- [ ] Capture light/dark rest, hover and selected-hover states at normal viewing size. Compare against [035's prior hover evidence](035-icon-hover-evidence/README.md), which includes the old tint.
- [ ] Record or seek and capture the border transition at 0/50/150ms; scrub enter/leave and a rapid reversal. The surface should appear steady, with the small icon gesture carrying the motion and a gentle outline cue remaining legible.
- [ ] Inspect pointer-down/release separately so the deliberate active tint is not mistaken for the removed hover tint.
- [ ] Check coarse-pointer behavior on a physical touch device if available; label emulation and untested browsers/devices honestly. No sustained frame-rate claim is required for this small color transition.

## Notes

All eight audit categories were considered for the focused control. The surviving finding is low-severity cohesion based on the user's reported discomfort with the background change; the existing timing, target geometry, motion gates and reversible icon gesture are not defects. The 20% outline target still needs a visual feel-check in both themes. If it is too prominent, report that result rather than adding another effect outside this plan.

## Execution and review — 2026-11-06

Replaced only the standalone fine-pointer hover block in `components/project-papers.module.css` with the specified border transition and unselected border cue. Extended the existing browser test with light/dark background/border comparisons and additional coarse-pointer color assertions. Existing icon paths, normal-motion rules, press, selected/active colors, semantics and paper timing remain unchanged.

**Verdict: Approve.** No outstanding motion findings within the focused diff. [Review table, measured transition/reversal and light/dark screenshots](036-hover-surface-evidence/README.md).

Verification:

- The new baseline regression failed before the CSS change because hover changed the white background to the old 9% ink tint.
- All eight focused Chromium cases passed in isolation and again against the integrated root server. Final root run: **8 passed in 16.3s**, covering both themes, split/selected/reduced-motion colors, keyboard focus/immediacy, icon reversal, press/crossfade, both desktop widths and coarse-pointer stillness/tap.
- Root TypeScript and focused ESLint passed. Targeted final whitespace checks passed after normalizing the plan index's trailing blank line.
- Native border frames at 0/50/150ms preserve a white background, stationary face and 44×44px hitbox. Mid-flight leave starts at the captured 50ms border color and returns to rest. Dark hover also keeps its background constant; selected colors remain unchanged across hover.
- A final native check of the integrated root app confirmed identical resting/hover backgrounds, a changed border and unchanged geometry. Browser task space closed. Isolated server stopped; the user's root server remains running.

Work was executed in the existing isolated checkout and integrated using a reviewed targeted patch, preserving unrelated dirty work. No installs, production builds, commits, new dependency or JavaScript controller. Physical touch, other browser engines and sustained frame rate were not tested; coarse-pointer emulation passed.
