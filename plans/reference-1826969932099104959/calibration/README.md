# Fitted hero turnover

Open [the review gallery](review.html) for the original clip, actual Motion playback, desktop/mobile hero recordings and aligned frames. [The scrubber](specimen.html) compares the native reference frames with the fitted same-text specimen, and offers the previous model for comparison.

## Diagnosis and implementation

The previous model revealed its incoming face too early, so two recognizable glyphs overlapped. Its deeper `-0.45em` pivot also moved the faces farther from the baseline. A single transition for rotation, opacity and blur could not reproduce the separate visibility and sharpness phases in the reference.

The existing `RotatingRole` owns the correction. It retains per-letter variants, stable grid sizing, word-space stagger slots, simultaneous keyed presence, no mount entrance, and completion after both incoming and outgoing labels finish. `HeroSplit` continues to own image readiness, portrait fades, holds, pause/resume, visibility and reduced motion.

| Property | Outgoing | Incoming |
| --- | --- | --- |
| Rotation | 0° → 90°, 320 ms, `[.13, 0, .42, 1]` | −90° → 0°, 290 ms, 90 ms delay, `[.33, 0, .23, 1]` |
| Opacity | 1 → 0, 290 ms, `[.25, 0, .26, 1]` | 0 → 1, 340 ms, 100 ms delay, `[.33, 0, .27, 1]` |
| Blur | 0 → .14em, 320 ms, `[.3, 0, .4, 1]` | .13em → 0, 320 ms, 90 ms delay, `[.35, 0, .2, 1]` |

Each property adds **50 ms × character slot** to its delay. The local perspective is `6em`; the pivot depth is `-0.3em`. These font-relative values scale with the hero's typography. All values except stagger are fitted reconstruction parameters, not recovered author constants. The chosen ±90° face model is one plausible implementation of the observed 2D motion.

## How the fit was made

1. Extract the first S's vertical intensity profile in a fixed ROI from 23 normal native frames. Fit vertical scale, displacement, contrast and Gaussian softness against the quiet-frame profile. Ignore low-contrast crossover frames when fitting geometry.
2. Fit a perspective/rotation model to those measurements, then fit opacity and blur separately. The raw measurements and model are in [glyph-profiles.json](glyph-profiles.json) and [trajectory-fit.json](trajectory-fit.json).
3. Render the same static glyph pixels in Chromium. This eliminates font, weight, tracking and raster differences from the motion comparison. The complete `Start Deploying` specimen uses glyph textures from the original quiet frame; it is a research artifact, not a site route.
4. Compare the rounded candidate with the previous model at the native timestamps, and check it against the slowed passage. Slow comparison assumes approximately 3× playback and uses quiet slow-pass textures for its slightly different static states.
5. Bundle the actual production `RotatingRole` into a review-only Motion specimen. Record at real speed and sample its computed styles on animation frames. Replay those observed poses for an additional aligned comparison. Fake browser clocks were discarded because they did not reliably advance Motion's internal frame loop.

## Evidence and limits

[render-comparison.json](render-comparison.json) records the pixel comparison in the fixed S ROI; smaller is better:

| Comparison | Mean squared pixel error |
| --- | ---: |
| Previous model, normal passage | 2366.83 |
| Fitted mathematical model, normal passage | 40.06 |
| Actual Motion component's observed poses, normal passage | 296.36 |
| Previous model, slowed passage | 2688.13 |
| Fitted model, slowed passage | 745.56 |

These numbers measure this isolated glyph specimen, not overall perceptual similarity of the hero. Normal frames were used for fitting; the slower passage was a separate check. Real Motion poses include mount/frame scheduling differences, particularly around incoming visibility. [The actual Motion aligned sheet](normal-actualMotion-aligned.png) shows the remaining difference instead of hiding it behind the mathematical fit.

The site's different role strings and serif typography still change the appearance. The hero uses a forward wave for its automatic role cycle; the reference's hover return is a separate right-to-left interaction, which the automatic hero does not have. No new hover interaction was added.

## Verification

- Updated the existing browser regression to require delayed incoming visibility and the fitted blur range. It failed on the old simultaneous-face model (13.3 ms phase gap) before the correction.
- 22 focused unit/style checks passed.
- All 11 Chromium hero checks passed, including all role pairs at 1440, 390 and 320 px, pause during a handoff, reduced motion, image failures, stable layout and completion after the outgoing tail.
- Scoped ESLint and `git diff --check` passed.
- TypeScript still reports the same five existing errors in `inner-pages-vertical-grid.spec.ts` and `projects-toggle-gap.spec.ts`; the changed component and review specimen introduced no reported type errors.

## Reproduce

Run from the repository root, with the existing development server on port 3000:

```sh
node plans/reference-1826969932099104959/calibration/measure.mjs
node plans/reference-1826969932099104959/calibration/fit.mjs
node plans/reference-1826969932099104959/calibration/build-specimen.mjs
node plans/reference-1826969932099104959/calibration/build-motion.mjs
node plans/reference-1826969932099104959/calibration/record.mjs
node plans/reference-1826969932099104959/calibration/render.mjs
```

The build scripts use installed `sharp`, `esbuild` and Playwright. The review files and recordings stay under this reference folder and are not imported into the shipped site.
