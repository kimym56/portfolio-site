# HCI Lab pointing visual

Custom figure built with [Hairline](https://github.com/lucasmarkes/hairline),
MIT © Lucas Marques. The unmodified kernel, bench and builder are vendored
from commit 37d2e78 (see vendor/LICENSE); no runtime dependency is installed.

The illustration connects the Capstone_MTA pointing task and Capstone_PCEM
gaze/cursor analysis. A ring represents gaze, a bead represents the cursor,
and a raised target represents the current aim point. The trajectories and
spring response are illustrative, not experiment recordings or model results.

Regenerate from the site root (Playwright Chromium, ffmpeg, `cwebp` and `img2webp` required):

```sh
node scripts/hci/export.mjs
```

Outputs in `public/media/hci-lab/`:

- `pointing.mp4`: eight-second loop used by AboutMe; the story controls playback.
- `pointing.webp`: portable animated WebP, not used for autoplay on the site.
- `pointing-still.webp`: reduced-motion, loading and video-error fallback.
- `hairline-pointing.html`: standalone interactive figure; open with `?play=1`.

The chapter retains the existing image-readiness gate and uses the existing
story pause/visibility/reduced-motion state. The dark asset panel is intentional
in both page themes. The export palette raises contrast for the small picture area.

References:

- https://github.com/kimym56/Capstone_MTA
- https://github.com/kimym56/Capstone_PCEM

Upstream source: https://github.com/lucasmarkes/hairline/tree/main/skills/hairline-create

## Alternative directions (awaiting selection)

Preview `/media/hci-lab/versions/index.html` on the local dev server. The page
compares three independently animated figures: the moving-target experiment,
gaze/cursor time alignment, and x/y aim-point histogram comparison. The last
direction follows the charts in the P-CEM poster; all plotted values remain
schematic. These previews do not change the AboutMe integration.

Rebuild their standalone pages after editing `scripts/hci/versions/*.js`:

```sh
node scripts/hci/build-versions.mjs
```

## Re-reading the full references

The initial abstract concepts missed the central 2023 contribution. The
source-based replacements are at `/media/hci-lab/research/index.html`; build
them with `node scripts/hci/build-research.mjs`. Their common spatial drawing
is approximately redrawn from the demo at 6:00. It is not raw participant
data, a recovered gaze time series, or a new trained simulation. Reveal timing
is illustrative. The variants change presentation, not the research subject.

Evidence reviewed: the 30-page 2022 presentation, 18-page 2023 presentation,
11-page final report, poster, live experiment and App.js, the 9:22 demo with
its Korean transcript and visual sequences, and the local résumé.

- **2022:** moving-target collection and inverse modeling of reward preferences
  (accuracy/time/effort). The presentation reports AWS monthly-limit and monitor
  calibration limitations; MTurk was not a frictionless completed pipeline.
- **2023 report pp. 3–5:** extend an existing RL pointing model with gaze-dependent
  positional perception noise. Gaze is controlled along the cursor–target line,
  allowing the ratio to extend from −0.5 to 1.5. Position noise depends on visual
  eccentricity; gaze updates follow the model's 100 ms planning intervals.
- **Report pp. 6–7 and demo 5:47 onward:** human above model, with spatial cursor,
  gaze, and moving-target trajectories. The demo's model paths average 300 runs.
  Overshoot/correction and gaze shifting are observed behaviors, not a perfect
  convergence animation.
- **Color:** the video uses white target, green cursor, purple gaze. Report p. 6
  explicitly notes that its stills use the opposite cursor/gaze color assignment.
- **Evaluation:** completion time, aim-point x/y/distance distributions, error
  rate. The simulation remains faster/more accurate than humans in the presented
  evaluation and has limitations in modeling gaze. Avoid showing a model that
  perfectly copies a human or histograms that magically become identical.
- **Résumé:** approximately 30% / 45% improvement is recorded there; the inspected
  report does not establish the exact calculation. Do not fabricate a numerical
  chart from that résumé line.

## Explain the work to a general viewer

The source-faithful trace plots still required prior HCI knowledge. The next
direction, `/media/hci-lab/explain/index.html`, shows a recognizable seated
person, screen, hand on a mouse, arrow cursor, and target. The gaze line and
mouse action have plain-language annotations. The caption connects this familiar
action to the research model; explanatory copy is part of the visual.

Build it with `node scripts/hci/build-explanation.mjs`. The preview has three
manual stages (look, move, click), optional playback, and a static reduced-motion
state. It remains separate from AboutMe until the user selects it. Do not
substitute an unexplained technical plot for this general-audience goal.

## Original-footage alternative

The person-at-a-desk drawing was judged contrived. The next option at
`/media/hci-lab/demo/index.html` uses the actual demo's 6:10–6:18 comparison.
Only empty margins/debug text are trimmed or covered; the full task width,
source timing, and recorded paths are retained. Person stays above simulation.
Two labels and a target/mouse/eyes legend are baked into the portable assets.

Regenerate with `node scripts/hci/export-demo.mjs /path/to/the/original-1080p-demo.mp4`.
It produces MP4, animated WebP, and a static poster. The preview uses native
video controls and does not autoplay under reduced motion. This alternative
uses footage instead of the Hairline drawing; it has not replaced AboutMe.
