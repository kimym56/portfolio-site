# 010 — Correct the hero letter turnover

- **Commit:** `c0f5058` plus current workspace, including rejected plan 009 implementation.
- **Severity:** MEDIUM (reference mismatch)
- **Status:** Implemented; reference frames reviewed and behavior verified in Chromium. Supersedes 009's rejected visual target.

## Diagnosis

The user rejected 009: “it's not similar.” That verdict overrides its earlier engineering approval. 009's tests only proved its arbitrary target values, not visual similarity.

Re-read `components/rotating-role.tsx:15–19,69–92` and CSS `.char`: the current implementation applies independent ±35% translation and ±35deg rotation, expo easing, and a 100ms incoming delay. This produces two separately moving labels. The actual reference shows an edge-on turnover, with letters pivoting upward into depth and the next face rotating upward from below. Its outgoing letters visibly flatten; 35deg only compresses about 18%. Independent vertical translation is the wrong model.

Primary evidence: `/tmp/hero-stagger-reference.mp4`, first wave around 0.49–1.3 seconds. Frame sheets `/tmp/hero-ref-turnover.jpg` and `/tmp/hero-ref-turnover-slow.jpg` show the same turnover in the first and slowed wave. A browser hypothesis rendered two faces around a pivot behind the glyph; `/tmp/hero-turnover-diagnostic.jpg` exhibits the correct paired rolling shape, unlike 009's sliding/fading.

Supplemental public recreation at https://framer.university/resources/staggered-text-hover-in-framer links to https://stagger.learnframer.site/. Its published component demonstrates an arm with `translateZ(-22px)` and 90deg-to-180deg rotation, a visible child at -90deg, per-letter perspective, blur and incoming 3D face. This confirms the geometrical model; it is a recreation, not the author's source. Do not copy its generated component or claim its constants are the original video values. Local read-only downloads: `/tmp/hero-ref-demo.html` and `/tmp/hero-ref-shared.mjs`.

## Current code

```tsx
const CHAR_STAGGER_S = 0.035;
const CHAR_ENTER_DURATION_S = 0.25;
const CHAR_EXIT_DURATION_S = 0.15;
const CHAR_ENTER_LAG_S = 0.1;
const CHAR_EASE = [0.19, 1, 0.22, 1];
// incoming: translateY(35%) rotateX(-35deg), blur(2px)
// visible: translateY(0%) rotateX(0deg), blur(0px)
// outgoing: translateY(-35%) rotateX(35deg), blur(2px)
```

## Target and ownership

Keep HeroSplit as the playback/readiness owner. Keep `RotatingRole` controlled and use installed Framer Motion / AnimatePresence. Replace only the incorrect geometry/timeline:

- Each character has a stationary inline-block `.charSlot` with `perspective: 500px`. Its moving `.char` has `transform-origin: 50% 50% -0.45em` (and existing WebKit alias), block display and backface visibility hidden. The pivot behind the character creates the rolling y/z trajectory natively from rotation, without an independent translateY track. Remove redundant shared-stack perspective; preserve existing word/sizer layout. Put sizer characters in identical slots so heading width remains exact.
- Review correction: use `display: inline-block` for the moving character as well. Native Chromium observation with block characters showed per-letter newlines in `innerText`; inline characters preserve ordinary text-copy behavior and the same rolling geometry.
- Incoming transform: `rotateX(-90deg)`; settled: `rotateX(0deg)`; outgoing: `rotateX(90deg)`.
- Incoming/outgoing start on **the same letter clock**, `charIndex * 0.035` seconds, including existing space slot. No incoming lag. Both use **0.32 seconds** and **cubic-bezier(0.4, 0, 0.2, 1)**. This deliberately recreates an accelerating turnover instead of 009's sharply front-loaded fade. A geometrically paired turnover is one movement with two faces; do not enforce generic shorter-exit guidance that would break face pairing.
- Incoming opacity 0 to 1 and blur `0.06em` to `0em`; outgoing opacity 1 to 0 and blur `0em` to `0.06em`. Font-relative blur is ~3.84px at desktop and ~1.4–1.7px on narrow widths. Bounded blur is an intentional paint cost, not GPU-only.
- Keep first render clear with `AnimatePresence initial={false}`, keep the fixed prefix still, keep active accessible label and outgoing aria-hidden state. Do not add hover replay, change font or content, or modify portrait/hold timing.
- Completion belongs to `RotatingRole`: report the existing callback only after both the incoming letters are visible and `AnimatePresence` has completed the outgoing role. Use a small local completion gate keyed to the controlled role index and static/motion mode; no timers. Ignore stale or static callbacks. Root independently observed the previous incoming-only callback marking `data-transitioning=false` while the old final letter still had opacity ~0.071 during Design → UX; the shared face timeline exposes this existing lifecycle weakness.

These timing/blur values are an explicit first-wave reconstruction, not claimed source measurements. Geometry is the diagnosed root cause. Compare new frames with original primary clip before claiming closeness. If full-speed playback shows two excessively crisp faces, adjust only opacity/blur after evidence, not geometry and timing blindly.

## Steps and proof

1. Back up current scoped files separately from `/tmp/hero-wave-baseline/`; preserve all prior unrelated work.
2. Replace 009's browser assertion for minimal compression/incoming lag with a meaningful turnover regression. Confirm it fails against 009's source: character goes edge-on, the two faces share start clocks, outgoing face rolls above baseline/incoming below, and no independent linear slide drives it. Use matrix rotation and actual glyph bounds relative to stationary slot (origin z is not included in DOMMatrix's transform property), and require final clear text.
3. Implement slots, native pivot rotation and paired target transition above. Keep both full transform strings and existing completion callback. Update the initial-mode test for `rotateX(0deg)` and clear blur. Avoid new timers/interfaces/dependencies.
4. Run focused role/hero units, full hero Chromium suite at existing server 3000, and scoped lint/whitespace. Existing baseline type errors already established; re-run only if changing types beyond local JSX.
5. Preserve and test immediate pause/reduced-motion settlement and no outgoing label after cancellation. Verify all roles at 1440/390/320px, no reflow or glyph clipping, no accessible split-letter announcement.
6. Message root once production is integrated. Root records the new pure playback (no screenshots mid-recording) and compares frame sheets to actual reference; executor may run tests in parallel. Root updates plan statuses.

## Scope boundaries

Production: `components/rotating-role.tsx` and `.module.css` only. Tests: focused rotating-role unit and hero-motion e2e. No HeroSplit edits, image/hold timing changes, font/layout redesign, commits, builds, dependency installs, or deployment. A short temporary browser diagnostic is okay; do not ship a demo route.

## Commands

```sh
npm test -- tests/unit/components/rotating-role.test.tsx tests/unit/components/hero-split.test.tsx
npx eslint components/rotating-role.tsx tests/unit/components/rotating-role.test.tsx tests/e2e/hero-motion.spec.ts
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/hero-motion.spec.ts --project=chromium --workers=2
git diff --check
```

## Verification and motion review — 2026-10-06

The executor implemented the paired rolling geometry and completion gate without changing HeroSplit. The original 009 visual values were replaced, not layered with another animation. Scoped baseline is `/tmp/hero-turnover-baseline/`; incremental patch is `/tmp/hero-turnover-executor.patch`.

| Before | After | Why |
| --- | --- | --- |
| 35deg tilt with independent translation and shared perspective | 90deg turn about a pivot behind each glyph, local perspective | Produces the edge-on rolling shape visible in the primary clip |
| Separate exit/entry timing and delayed incoming face | Both faces use the same 320ms clock | Keeps the two faces spatially connected |
| Completion tied only to incoming last character | Incoming and outgoing completion gate | Prevents the next hold starting while a longer old role is still visible |
| Block moving glyphs | Inline-block glyphs and stationary slots | Preserves ordinary copied text while retaining rolling geometry |

Engineering motion review: **Approve** with the deliberate font-relative blur paint cost and shared-face timing exception described above. Visual likeness remains a user judgment; no pixel-identical source reconstruction is claimed. The fixed prefix is not animated and role strings differ from the clip's repeated identical string, so the compositions necessarily differ.

Fresh executor verification: **21/21 focused units**, **11/11 full hero Chromium cases**, targeted ESLint and whitespace checks passed. Turnover regression failed against 009 (outgoing compression ~0.827, required <0.15), then passed. Completion regression failed with one outgoing role at the first settled frame, then passed with zero. Normal copied role text is `UX Engineer`. All role pairs at 1440/390/320px and cancellation/static mode passed. Typecheck reports only the same five pre-existing errors in unrelated e2e files.

Independent runtime verification at 1440px and 390px: heading bounds remain identical through the first handoff, no horizontal overflow, settled role text is ordinary `UX Engineer`, and outgoing role count is zero. Fresh playback captures were scrubbed alongside the original reference's normal and slow waves. The updated frames show paired incoming/outgoing shapes turning edge-on with glyph-relative blur, rather than 009's small slide/fade.

Final artifacts:

- Desktop: `/tmp/hero-turnover-review/final/e5fd35bf5fdf9407b636e39f34082c91.webm`
- Mobile: `/tmp/hero-turnover-review/final/c324d914141dedde2cbab178a883ca9d.webm`
- Frame sheets: `/tmp/hero-turnover-review/final/desktop-contact.jpg` and `/tmp/hero-turnover-review/final/mobile-contact.jpg`
- Executor browser evidence: `/tmp/hero-turnover-e2e/`

No physical-device/Safari verification, performance profiling, build, install, staging, commit or deployment. Existing workspace changes remain intact.
