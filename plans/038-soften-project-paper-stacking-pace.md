# 038 — Soften the project paper stacking pace

- **Commit:** `5a4d6d2` plus the existing working tree.
- **Severity:** MEDIUM
- **Category:** Easing and duration
- **Estimated scope:** Two production files, four easing declarations; no dependency or new test.
- **Status:** Implemented; reviewed; focused verification passed.
- **Dependency:** Current shared `ProjectPapers` implementation; no dependency on historical plans 028/029.

## Problem and focused audit

The previous refinement changed 600ms symmetric movement to the very steep quint ease-out. Recorded native-transition samples show 77.5% of paper travel is complete by 150ms and 96.6% by 300ms. The user reports that this feels too fast. Keep the approved 600ms overall duration and use a gentler quad ease-out rather than adding a long, nearly stationary tail to the current curve.

Scope: occasional desktop paper stacking/spreading in a restrained editorial Next.js 16 / React 19 portfolio. Native CSS transitions own sheets, label/shadow opacity, and backing registration; installed Framer Motion owns the header's position projection. All eight categories were rechecked for this focused change: purpose remains justified, easing is the sole selected finding, geometry/origin and spatial endpoints stay fixed, native transitions remain reversible, only transform/opacity are retimed, keyboard/reduced-motion gates remain in place, header timing must stay coordinated, and no additive animation is proposed. Prior geometry/reversal and keyboard checks already exist.

## Where and current code

Workspace: `/Users/yongminkim/Development/Career/Portfolio/site`.

`components/project-papers.module.css:336–345`:

```css
.note[data-layout-animate="true"] :is(.overview, .perspective) {
  transition: transform 600ms cubic-bezier(0.23, 1, 0.32, 1);
}
.note[data-layout-animate="true"] .label,
.note[data-layout-animate="true"] .liftShadow {
  transition: opacity 600ms cubic-bezier(0.23, 1, 0.32, 1);
}
.note[data-layout-animate="true"] .perspective::before,
.note[data-layout-animate="true"] .perspective::after {
  transition: transform 600ms cubic-bezier(0.23, 1, 0.32, 1);
}
```

`components/project-detail.tsx:75–78`:

```tsx
const layoutTransition = {
  duration: animateLayout && desktopPaper && !shouldReduceMotion ? 0.6 : 0,
  ease: [0.23, 1, 0.32, 1] as const,
};
```

## Exact target and conventions

Replace the three quoted **600ms** CSS curves with **`cubic-bezier(0.25, 0.46, 0.45, 0.94)`**. Replace only the header `layoutTransition.ease` tuple with **`[0.25, 0.46, 0.45, 0.94] as const`**. Keep 600ms/0.6s, zero delay, current properties, selectors, and guards.

This is the exact `--ease-out-quad` curve in `/Users/yongminkim/.codex/skills/improve-animations/AUDIT.md:66`; the existing `.paperTab:active` transition in `components/project-papers.module.css` is the local exemplar for its syntax. Its gentler acceleration spreads visible travel across more of the 600ms window. Do not replace other occurrences of quint easing: existing icon hover and button feedback are separate interactions. There is no need for a new global token, controller, spring, or abstraction.

## Ordered execution

1. Re-read the four sites and preserve all current dirty files, including concurrent button-hover edits.
2. Use an isolated temporary worktree for the executor's edit. Copy the current versions of these two files into it as the baseline because the live workspace has extensive uncommitted changes and the paper CSS is untracked. Do not stage, commit, or overwrite the live workspace with worktree files. No dependency installation is needed.
3. Make exactly the four easing replacements in the isolated copies. Review the delta against the copied baseline. Integrate only those four replacements into the live files, matching their exact current code so unrelated edits survive. Keep the existing server at port 3000 running.
4. Run the smallest focused existing browser checks against the live server: `view changes move the paper without scaling text and keyboard changes stay static`, `paper travel keeps geometry stable and reverses from its current position`, and `Sellpath keeps project content above the backing paper while separating` in `tests/e2e/project-papers.spec.ts`. Run targeted ESLint, TypeScript, and whitespace checks. Do not author tests that simply assert the four curve values.
5. Sample the actual CSS transition at exact currentTime values to confirm the motion is less front-loaded than the recorded 77.5% at 150ms. Keep its dimensions, top anchor, and scale stable. If browser automation is used, follow the ego-browser skill and close the task space.
6. Return the scoped diff, check results, measured progression, and the worktree location to the advisor for motion review. Clean up only executor-owned temporary artifacts/worktree after integration; do not touch user-created worktrees or root changes.

## Out of scope

No paper layout/size/padding/row changes, scale, rotation, lift, bounce, new blur, stagger, content/media remount, button hover/icon/press changes, mobile behavior changes, changed keyboard or reduced-motion policy, installs, builds, commits, or new dependency. Do not change the existing native reversal test.

## Verification and feel check

- [x] Four intended easing replacements only; native duration remains 600ms.
- [x] Focused browser checks, targeted lint, TypeScript, and whitespace checks pass.
- [x] Both directions keep constant sheet width/height, y, text scale, page height, and foreground paint order.
- [x] Rapid reversal begins from the current position; keyboard and reduced motion retain their immediate path.
- [x] Record or capture exact 0/150/300/450/600ms paper frames and inspect progression. The new curve distributes travel more evenly than the previous quint curve, without reproducing the original symmetric curve's hesitant start.
- [x] Replay both directions at normal speed and inspect the paused frames. User preference approval and next-day fresh-eye review are not claimed.
- [ ] Physical-device feel testing is not available through desktop automation; report that limit rather than claiming it was performed.

## Notes

The user has already authorized this same stacking refinement in the preceding conversation. Their latest feedback selects a slower-feeling curve; another permission question is unnecessary. The advisor remains read-only on source under the invoked skill and delegates implementation to an executor. No source changes have been made by the advisor in this pass.

## Executor evidence — 2026-11-07

Edited isolated copies in the temporary detached worktree `/tmp/paper-pace-038.tkBV0n/worktree`, based on the live files rather than the stale HEAD versions. Reviewed and integrated only the four replacements. The live two files were then verified byte-for-byte against the copied baseline plus those four replacements. [Scoped source diff](038-paper-pace-evidence/source.diff). No tests, other source, dependencies, index entries, or commits were changed.

All **three selected Chromium cases passed in 12.7s** with the existing server at port 3000. Commands:

```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/project-papers.spec.ts --project=chromium --workers=1 --grep 'view changes move the paper without scaling text and keyboard changes stay static|paper travel keeps geometry stable and reverses from its current position|Sellpath keeps project content above the backing paper while separating'
npx eslint components/project-detail.tsx
npx tsc --noEmit
git diff --check
```

ESLint, TypeScript, and whitespace checks all exited 0. [Recorded command output and exit codes](038-paper-pace-evidence/verification.json). No full suite or production build was run for this easing-only refinement.

Chromium at 1920×910 sampled native CSS transitions paused at exact `currentTime` values. [Measurements](038-paper-pace-evidence/measurements.json) confirm all six paper/property transitions use 600ms, zero delay, and the target quad curve.

| Time | Sheet travel | Path complete | Previous quint |
| --- | --- | --- | --- |
| 150ms | 139.64px | 45.3% | 77.5% |
| 300ms | 237.568px | 77.1% | 96.6% |
| 450ms | 288.305px | 93.6% | 99.7% |
| 600ms | 308px | 100% | 100% |

Each sheet retains 584px width, 2872.75px height, y=369px, scale=1 and dy=0 throughout the samples; page height stays 3354px. The small subpixel width rounding at 450ms is under 0.0001px. Both directions were replayed normally. A runtime reduced-motion switch then toggled to split immediately with `transform: none` and zero CSS transitions.

Exact frames: [0ms](038-paper-pace-evidence/paper-0ms.png), [150ms](038-paper-pace-evidence/paper-150ms.png), [300ms](038-paper-pace-evidence/paper-300ms.png), [450ms](038-paper-pace-evidence/paper-450ms.png), [600ms](038-paper-pace-evidence/paper-600ms.png). Inspected the 150ms and 300ms screenshots. Only the paper CSS transitions were paused; the header continued normally, so these stills cannot establish a header synchronization defect. No frame-rate or physical-device claim is made.

Ego task space 8 was closed. Ego reported an available update; no upgrade was run. The executor-owned temporary worktree and baseline directory were removed after verification; the running server and all user worktrees were preserved.

## Advisor motion review — 2026-11-07

Re-read the integrated declarations at their current lines, inspected the scoped baseline diff and fresh [verification record](038-paper-pace-evidence/verification.json), compared the native measurements with the exact curve calculation, and inspected the 150ms frame.

| Before | After | Why |
| --- | --- | --- |
| Quint curve completes 77.5% of travel by 150ms | Quad curve completes 45.3% at 150ms with the same 600ms window (`components/project-papers.module.css:336–345`) | Makes the large sheets easier to track, addressing the user's reported excessive speed. Geometry, native reversal, and transform/opacity ownership remain intact. |
| Header uses the previous quint curve | Header uses the matching quad tuple and unchanged 0.6s gate (`components/project-detail.tsx:75–78`) | Maintains the shared timing feel without adding an animation system. |

**Verdict: Approve for the requested slower-feeling refinement.** No remaining findings in this four-declaration diff. The 600ms duration is justified by the large paper travel and the user's deliberate slower-motion preference. Existing keyboard/reduced-motion gates and native reversal were preserved and checked. This technical verdict does not substitute for the user's assessment of the new feel; no physical-device or sustained-frame-rate result is asserted.
