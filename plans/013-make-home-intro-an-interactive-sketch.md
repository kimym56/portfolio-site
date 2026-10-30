# 013 — Make the home intro an interactive design sketch

- **Commit:** `c0f5058`, plus the current dirty workspace. Work from the current workspace snapshot, not committed versions.
- **Severity:** LOW; user-selected additive design improvement.
- **Category:** Missed opportunities; explanation through interaction.
- **Estimated scope:** intro TSX/CSS and focused intro browser tests; keep the implementation local.
- **Authorization:** User accepted the recommended interactive design sketch with “let's change”. Implement the recommendation, preserving the rest of the portfolio.

## Problem

The new introduction is readable but the highlight, underline and letter wave do not meet the user's desired expressive quality, inspired by bendd.me and James Chugh's annotated story. Replace those effects with visible affordances and three small demonstrations of design engineering. This is a marketing delight opportunity, not a timing defect. Keep the existing reading flow and stable hero layout.

## Where

All paths are relative to `/Users/yongminkim/Development/Career/Portfolio/site`.

| File | Current lines | Current behavior |
| --- | --- | --- |
| `components/hero-intro.tsx` | 6–25 | `Phrase` remounts keyed children to replay CSS keyframes |
| `components/hero-intro.tsx` | 29–63 | Two paragraphs with highlight, underline and letter-wave phrases |
| `components/hero-intro.module.css` | 1–124 | Typography, pastel marks, replay keyframes |
| `tests/e2e/hero-intro.spec.ts` | 1–58 | Old wave replay expectations, responsive and reduced-motion checks |

Current excerpts:

```tsx
const [replay, setReplay] = useState(0);
const play = () => setReplay(value => value + 1);
// ...
<span key={replay} className={styles.effect} data-playing={replay > 0}>
  {children}
</span>
```

```tsx
I enjoy working between ... design ... and frontend development, bringing ...
interaction ... , visual detail, and implementation together.
```

## Target

Retain the current two paragraphs and region label `A little about me`. Keep UX/HCI as a static mint annotation. The three interactive phrases become **design**, **frontend development**, and **interaction**. Make the resting state visibly more intentional than ordinary paragraph text using compact tinted annotations and small construction marks; avoid adding a separate permanent dashboard or a new page section.

### Design specimen

- The inline word has a lilac selection outline, four small square corner handles and a small selection-pointer detail. Keep actual text readable; do not replace it with an icon.
- Hover on fine pointers, focus or tap reveals a floating specimen above the phrase: a larger typography sample, selection box, a small dimension label and three color swatches. Fixed panel around 208 × 112px, bounded within viewport at 320px and above. It must never reflow the paragraph.
- Pointer position controls the specimen tilt up to 5deg around X and Y. Use motion values; no React setState per pointermove. Tilt returns with `{ type: 'spring', stiffness: 260, damping: 24, mass: 0.5 }`. Transform the inner specimen, keeping the hit area stationary. Keyboard uses the stable final specimen, without tilt.
- Place the transform origin at the trigger side. Panel enter: opacity 0→1, transform translateY(6px) scale(.96)→none in 180ms `cubic-bezier(0.19,1,0.22,1)`; exit 120ms, same curve, retargetable. It is acceptable to use CSS transitions with permanently mounted panels.

### Frontend demonstration

- The inline phrase uses a warm blue code treatment with small bracket marks. Hover/focus/tap shows an informational preview about 240 × 150px, anchored above the phrase and bounded to the viewport. No interactive controls inside this floating preview; standard button/disclosure semantics are sufficient.
- Show a tiny browser/component canvas paired with the readable JSX `<Button>Say hello</Button>`. A wireframe button/card transforms into the finished mint interface when the preview opens. Use the same positioned shapes so spatial continuity is clear; animate only opacity/transform for the morph, 260ms `cubic-bezier(0.645,0.045,0.355,1)`. A brief 80ms separation between preview entrance and reveal is acceptable; do not create a looping timeline.
- Use a shared restrained sketch aesthetic with the design specimen, not an unrelated dark terminal panel. Keep the code short and the preview legible.
- One preview open at a time. Pointer exits, blur outside, Escape, outside press, and a second tap dismiss cleanly. Tapping a different phrase switches directly. Enter/Space work as native button activation. Essential content must never depend on hover. `aria-expanded` and `aria-controls` accurately reflect disclosure state; do not add a tooltip with interactive controls or a focus trap.
- Keep pointer access stable across trigger and panel so movement toward the specimen does not flash closed. Respect touch pointer types to avoid phantom hover activation.

### Elastic interaction word

- The inline word has a warm peach mark, a small grip/pull cue, and reserves its original width. The movable word sits above that reserved slot. A fine SVG elastic tether links the origin to the moving word; SVG is decorative and hidden from accessibility APIs.
- Drag maps 1:1 to raw motion values. Use installed Framer Motion drag support where suitable, never spring-filter actual dragging or render React state on each move. Bound travel to about ±40px horizontal and ±24px vertical with edge resistance 0.2, and prevent viewport overflow at narrow widths by clamping horizontal travel to available space. Avoid blocking normal vertical scrolling except while actually manipulating the small drag handle.
- On release, return to the original slot with spring `{ type: 'spring', stiffness: 380, damping: 22, mass: 0.5 }`, using release velocity when practical. Catching the word mid-return must start from its current location. Do not remount or restart keyframes. Track tether endpoints from the same motion values, not separately timed animation.
- Keyboard equivalent: focus the word and use arrow keys to pull it in 8px increments, with Home/Escape resetting instantly. Provide concise accessible instructions. Keyboard actions have immediate results, no decorative spring. A click/tap may offer a small tug demo, but drag click-suppression must prevent an unintended extra tug after releasing. Do not add a timer solely for replay.

### Cohesion and accessibility

- Keep base intro typography close to current: 16–18px, 1.8 line-height, 44ch max width, 14px paragraph gap, 16px separation after name. Slightly increase line spacing only if construction marks require it; preserve a compact hero.
- Palette should extend the existing local mint/terracotta accents with light lilac and blue. Add matching dark theme colors, readable contrast and fine borders. No new fonts/assets/dependencies.
- All small controls have at least 44px tall hitboxes; expanded areas must not obstruct other phrases. Focus rings remain visible. Floating previews cannot cover their own trigger.
- Under reduced motion, disable tilt, animated entry movement, morph travel and spring/bounce. Show a stable final illustration and short 120ms opacity transition if useful. Direct user dragging may remain, but release resets immediately; use the same rule when the preference changes during an interaction. Stop all owned work on unmount.
- No autonomous loops. Keep the current one-shot introductory reveal if it helps. Do not add paragraph and child entrance staggering together.

## Conventions to follow

- `components/rotating-role.tsx` already imports `framer-motion`; use that installed package, not `motion/react` (not installed).
- `components/cursor-tracking-character.tsx` demonstrates gating pointer effects and reduced-motion/visibility handling. Do not modify it.
- CSS modules and `--text`, `--text-muted`, `--surface`, `--border`, `--bg` are the local styling pattern. No global easing/config system for this component.
- Prefer one small owner for active disclosure state, and tiny local components only where they clarify distinct gestures. Do not build a reusable animation framework.

## Steps

1. Set up an isolated temporary git worktree at current HEAD, snapshot current workspace source into it without changing original source, and reuse installed dependencies. Preserve all original dirty files. Baseline the existing focused intro/hero checks. Do not install, commit, stage or change the user's branch.
2. Replace old replay expectations with focused browser checks for the intended behavior; observe the meaningful new check fail against the old intro before implementation.
3. Implement the three demonstrations locally in the intro component and CSS. Keep the hero import unchanged.
4. Verify viewport-bounded previews, native button keyboard operation, actual dragging and return to the same slot, one-open-at-a-time state, rapid reversals, touch scroll, dark mode and reduced motion. Inspect the implementation and simplify unnecessary state/effects.
5. Return the worktree path and incremental changed-file list for coordinator review. After review, copy only the owned files back if originals still match saved baseline hashes. Do not overwrite unrelated work.
6. Verify the integrated result against the user's running server and update this plan's status/evidence in the plan index.

## Out of scope

The role heading/rotation timing, character canvas, home grid, About content, navigation, global CSS, dependency manifests, other projects and existing dirty work. No new asset generation, packages, commits, deployment, production build, or speculative abstractions. The primary production delta belongs in the two existing intro files.

## Verification

- Focused browser behavior checks for disclosure switching/dismissal, pointer and keyboard gesture behavior, stable paragraph geometry and narrow-screen bounds. Preserve meaningful existing responsive/reduced-motion coverage; replace tests specific to the deleted letter wave.
- Focused hero unit/browser regression checks, targeted ESLint, TypeScript check, whitespace check. Use existing server at `http://127.0.0.1:3000` after integration. An isolated worktree server may use webpack on another port to support symlinked dependencies.
- Capture actual normal/reduced-motion desktop and narrow screenshots and a short recording of each demo. Scrub the drag return and quick reversals: no jump to origin, no line reflow, no panel flash while crossing its trigger. Judge normal-speed playback as well as values.
- Physical touch hardware is not available to the executor; test touch emulation and state that limit accurately rather than claiming device coverage.

## Status

Done. Implemented by an executor in `/tmp/portfolio-intro-sketch`, reviewed, then integrated into the original workspace after baseline hash checks. Only the two intro source files and its focused browser test were copied back. Existing dirty work was preserved.

## Review and verification

| Before | After | Why |
| --- | --- | --- |
| Frontend fill vanished when its parent transform settled to `none` | Local `isolation: isolate` preserves the mint fill; final border is solid | The finished component remains visibly distinct from its wireframe |
| An active preview's bridge intercepted a native button's upper hit area | Buttons share z-index 6 above previews/bridges at 5 | Both top and bottom portions of the 44px target remain usable |
| Re-grabbing a resisted word applied edge resistance a second time | Convert the starting offset back to raw coordinates before applying resistance | Catching a spring return continues from its current location |
| A mobile frontend preview covered the design trigger in the preceding line | Lift cards above the earliest interactive row; extend their bridge underneath all native buttons | Switching works in both directions without dismissing first |

**Verdict: Approve.** No remaining blocking findings in the scoped intro. Pointer tilt uses motion values; drag tracking is direct, release is interruptible, and reduced motion removes decorative movement. Existing hero/character behavior is preserved.

Fresh integrated verification: **9/9 intro Chromium cases**, **12/12 focused hero/role/style unit tests**, TypeScript, targeted ESLint and whitespace checks passed. The **6/6 existing hero Chromium cases** also passed before the final preview-placement-only refinement. The affected intro suite, typecheck and lint were rerun after that refinement.

Runtime review at the root server confirmed frontend → design switching at 390px, no browser errors, and reduced-motion specimen animation count 0 with inner transform `none`. Screenshots cover desktop, 390px, 320px, dark theme and final mint fill. Release samples settle in approximately 333ms with less than 1px overshoot; the paragraph stays stationary. Recording: `/tmp/intro-sketch-motion-review/7b2719996f479212c29fa0763d1e0c2d.webm`. Final integrated mobile capture: `/tmp/intro-sketch-final-mobile-frontend.png`.

Physical touch hardware and other browser engines were not available; touch was tested with Chromium emulation. No dependency changes, production build, commits or deployment were performed.
