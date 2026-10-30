# 009 — Match the reference hero letter wave

- **Commit:** `c0f5058`, plus the current uncommitted workspace; use workspace code, not committed hero code.
- **Severity:** LOW
- **Category:** Cohesion, hierarchy & spatial consistency
- **Estimated scope:** rotating-role TSX/CSS and focused hero tests, approximately 60 lines.

## Problem and reference

User requested analysis and implementation of https://x.com/raunofreiberg/status/1826969932099104959 (Rauno, “Staggered text hover effect”). The actual 9.455-second clip was downloaded to `/tmp/hero-stagger-reference.mp4`. Cropped frame sheets are `/tmp/hero-reference-letter.jpg` (0.48–0.96s) and `/tmp/hero-reference-slow.jpg` (4.0–4.8s). Frames show upward outgoing letters, compressed/softened shapes, and incoming letters returning from below, advancing left to right. The clip includes faster and slower demonstrations and reverse sweeps. This proposal adapts the first forward wave to automatic role replacement, rather than adding hover interaction or claiming access to the author's original constants.

Current hero uses simultaneous incoming/outgoing waves with full-height travel and 90-degree flips, creating conspicuous rotating-sign motion. The reference looks compact and soft. Blur is an intentional small paint-cost tradeoff needed for the requested appearance; do not describe it as composite-only.

## Where and current code

`components/rotating-role.tsx:15–17,67–87`:

```tsx
const CHAR_STAGGER_S = 0.025;
const CHAR_DURATION_S = 0.28;
const CHAR_EASE: [number, number, number, number] = [0.25, 0.46, 0.45, 0.94];
// enter
opacity: 0,
transform: "translateY(100%) rotateX(-90deg)",
// visible
opacity: 1,
transform: "translateY(0%) rotateX(0deg)",
transition: { duration: CHAR_DURATION_S, ease: CHAR_EASE, delay: charIndex * CHAR_STAGGER_S },
// exit
opacity: 0,
transform: "translateY(-100%) rotateX(90deg)",
transition: { duration: CHAR_DURATION_S, ease: CHAR_EASE, delay: charIndex * CHAR_STAGGER_S },
```

`components/rotating-role.module.css:26–32` sets `.char` to inline-block with bottom transform origin and hidden backface. Stable grid sizers reserve all role widths. `components/hero-split.tsx` owns decoding, holds (2000ms first, 5000ms later), suspend/pause and the two completion gates.

## Target

Use the existing Framer Motion implementation. Preserve `AnimatePresence initial={false}` with overlapping roles and the last incoming character's completion callback. The fixed prefix remains still.

| Parameter | Target |
| --- | --- |
| Character stagger | 0.035 seconds, including the existing word-gap slot |
| Entrance duration | 0.25 seconds |
| Exit duration | 0.15 seconds |
| Entrance delay | 0.10 + charIndex * 0.035 seconds |
| Exit delay | charIndex * 0.035 seconds |
| Easing both | `[0.19, 1, 0.22, 1]`, course ease-out-expo |
| Enter | opacity 0, `translateY(35%) rotateX(-35deg)`, `blur(2px)` |
| Visible | opacity 1, `translateY(0%) rotateX(0deg)`, `blur(0px)` |
| Exit | opacity 0, `translateY(-35%) rotateX(35deg)`, `blur(2px)` |
| Transform origin | `50% 50%`, including existing WebKit alias |

These are explicit adaptation values, not measurements of the original source. Small travel/tilt and 2px blur mask the boundary; asymmetric 150/250ms timing and a 100ms incoming lag avoid two crisp letters replacing each other simultaneously. A 35ms letter stagger gives the forward wave enough separation. The expo curve is copied from `improve-animations/AUDIT.md`, not invented. Incoming role spans approximately 700–910ms for current role lengths; marketing permits this once-per-five-second sequence. Portrait remains its existing 280ms fade, finishing before the text tail; verify cohesion in playback rather than changing that independent behavior.

## Conventions and invariants

- Exemplar: `components/hero-split.tsx:PortraitLayer` uses installed Framer Motion, full opacity tweens and completion-based lifecycle. Extend existing role variants, without another timeline or timer.
- Keep full transform strings, existing word wrappers, sizing grid, accessible active label and outgoing aria-hidden state.
- First render remains fully visible with no mount fade/blur. Reduced motion, pause and hidden-tab suspension settle into the static variant immediately and remove outgoing text.
- No autoplay live announcements, no focus/hover behavior changes.
- Each current pair must settle, and the next hold starts only after text and portrait complete.
- Keep heading/portrait geometry stable at 1440, 390 and 320px.

## Steps

1. Preserve all existing dirty workspace changes. Implement in an isolated worktree mirroring the workspace if practical; integrate only role component and focused test deltas. Do not commit or stage.
2. Run existing focused role/hero tests to establish a baseline. Add/update a meaningful Chromium motion regression that samples incoming and outgoing character computed opacity, transform and filter at animation frames: forward staggering, outgoing upward/incoming below, bounded travel, some transient blur and completely clear settled text. Give samplers deadlines so failure cannot hang. Keep the fixed prefix stationary.
3. Apply exact target values above in `rotating-role.tsx` and change only the character transform origin in its CSS module. Do not add layers, timers, packages, clipping or permanent will-change.
4. Preserve label/readiness/playback tests, and adapt the existing letter test's name away from full 3D flipping. Assert initial and reduced-motion text is clear. Existing per-role sizers must still match animated text typography.
5. Run focused unit tests, hero Chromium tests against the existing server on 3000, targeted ESLint and whitespace checks. Typecheck once, separating baseline errors if any; no production build required.
6. Record desktop/narrow hero cycles and inspect representative frames and normal-speed playback against the actual reference. If the image/text offset or blur produces obvious jank, report evidence before deviating from target numbers. Inspect pause and preference-change settlement, all role pairs and 320px clipping.

## Out of scope

HeroSplit source, portrait timing, hold timing, typography/content, unrelated motion, dependency installation, production build/deploy and commits. Older plan 002's prohibition on character splitting/blur belongs to its earlier word-motion target and is superseded here by this explicit new reference request.

## Verification

- `npm test -- tests/unit/components/rotating-role.test.tsx tests/unit/components/hero-split.test.tsx`
- `npx eslint components/rotating-role.tsx tests/unit/components/rotating-role.test.tsx tests/e2e/hero-motion.spec.ts`
- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/hero-motion.spec.ts --project=chromium --workers=2`
- `npx tsc --noEmit`; identify existing failures without repairing unrelated tests.
- `git diff --check`
- Record and scrub desktop/mobile emulation; initial/settled text clear, wave left to right, bounded upward exit and incoming settle from below, prefix still, no reflow or clipping, pause/reduce cancellation immediate. This is automatic animation, so physical gesture testing is not applicable; do not claim physical-device verification.

## Eight-category focused audit

Purpose/frequency: justified occasional portfolio presentation; preserve pause. Easing/duration: weak quad and identical exit/enter are adjusted for this reference. Physicality: reduce travel/tilt. Interruptibility: preserve static settlement and Framer lifecycle, no repeatable keyframes. Performance: full transforms remain; 2px per-letter blur is the deliberate bounded exception requiring recording. Accessibility: existing reduced-motion/pause/visibility policy is preserved. Cohesion: one letter wave, still prefix, stable layout; portrait offset needs playback check. Missed opportunities: none needed within user-selected hero scope.

## Implementation and review — 2026-10-06

Status: **Superseded by 010.** The user rejected visual similarity after this implementation; the engineering checks below were insufficient to establish the requested match. The subsequent diagnosis found that partial tilt plus an independent translation did not recreate the reference's edge-on turnover. An executor had implemented this plan's exact target values in the workspace. Incremental production changes were confined to `components/rotating-role.tsx` and `components/rotating-role.module.css`. Two focused test files were updated. Existing dirty edits were preserved, with scoped originals under `/tmp/hero-wave-baseline/` and the incremental patch `/tmp/hero-wave-executor.patch`.

| Before | After | Why |
| --- | --- | --- |
| Full-height movement and 90-degree bottom-origin flips | 35% travel and 35-degree center-origin tilt | A compact wave better matches the actual reference frames |
| Simultaneous 280ms entry/exit, quad easing | 150ms exit, 250ms entry, 100ms incoming lag, expo easing | A quick outgoing phase and softer arrival clarify replacement |
| Sharp glyph boundary, 25ms stagger | Transient 2px blur, 35ms stagger | Softens the boundary and makes the forward wave readable |

Motion review found no blocking regression. The brief image fade finishing before the last text letters reads as a coherent handoff in the inspected desktop and narrow captures. Blur adds paint work and is intentionally bounded at 2px; this was visually inspected in Chromium, not profiled on physical devices or Safari. No other animation needed changing.

Executor verification: **21/21 focused unit tests**, **11/11 hero Chromium cases**, then **2/2 strengthened cancellation cases** after adding explicit next-frame clear-text assertions. Scoped ESLint and whitespace checks passed. The motion regression failed against the original source (incoming lag approximately 6.5ms) before passing with the planned implementation. Typechecking retains precisely five baseline diagnostics in `tests/e2e/inner-pages-vertical-grid.spec.ts` and `tests/e2e/projects-toggle-gap.spec.ts`; no new diagnostics.

Independent review checked the incremental source/test diff and fresh desktop/mobile playback recordings. Both 1440px and 390px captures settle to UX Engineer with no horizontal overflow. Frame sheets show the forward wave, stationary prefix, no clipped glyphs and clear settled text. The complete hero suite covers all three pairs at 1440/390/320px and playback, image readiness/failure and reduced motion. The last browser-run result also reports passed with no failed tests.

Durable session artifacts (temporary filesystem):

- Desktop recording: `/tmp/hero-wave-review/final/8034f13af3eae0b9d68c3fd2d1404302.webm`
- Mobile recording: `/tmp/hero-wave-review/final/38502fd236c2b90eb21c44f4ea7be76e.webm`
- Frame sheets: `/tmp/hero-wave-review/final/desktop-wave-contact.jpg` and `/tmp/hero-wave-review/final/mobile-wave-contact.jpg`

No builds, installs, staging, commits or deployments were performed. Browser verification is Chromium with mobile emulation; no physical-device or other-engine claims are made.
