# Reference video: evidence and next steps

Source: https://x.com/raunofreiberg/status/1826969932099104959/video/1

## Download and frame extraction

The highest-resolution MP4 exposed by the post was downloaded as [reference.mp4](reference.mp4). Decoded dimensions are **1370 × 720**. Container duration is **9.466667 seconds**. All **521 native frames** were extracted losslessly to PNG without adding or interpolating frames; the last timestamp is **9.450000 seconds**. The stream advertises a nominal 60fps, but frame timestamps are variable, so timing analysis uses each frame's original presentation timestamp.

[metadata.json](metadata.json) records the download URL, original post, SHA-256, download time and stream metadata. [frame-index.csv](frame-index.csv) maps every frame to its original timestamp and file. The source's 0–3s normal, 3–6s slow, and 6–9s normal bands are preserved as viewing labels; the final 0.466667s is retained as a tail rather than discarded.

## Review artifacts

- [Frame viewer](viewer.html): original clip, frame slider, Previous/Next controls and arrow-key stepping across all 521 frames. Open locally in a browser; it is a standalone review artifact, not a site feature.
- [0–3s normal contact sheet](normal-0-3.jpg)
- [3–6s slow contact sheet](slow-3-6.jpg)
- [6–9s normal contact sheet](normal-6-9.jpg)
- [First letter, normal passage](first-turnover-dense.jpg)
- [First letter, slow passage](slow-turnover-dense.jpg)

Overview sheets select the nearest native frame every 100ms. Dense normal samples target every 20ms; dense slow samples target every 50ms. Labels show the **actual selected native timestamp**, not the requested sampling time. Duplicate selected frames can appear where the recording has no frame at a requested instant. Individual PNGs remain the authoritative full-resolution captures.

## What the frames establish

The initial wave travels left to right, including a gap in the letter timeline for the word space. The return travels right to left. Glyphs leave upward while flattening and losing contrast; incoming glyphs become visible below and recover their upright, sharp appearance. The band from 3–6s is useful for inspecting the transition, but the slow wave's final letters keep settling beyond 6s. Treat the speed bands separately from individual animation-event boundaries.

First-letter landmarks in the normal pass:

| Timestamp | Frame | Visible evidence |
| --- | --- | --- |
| 0.450000s | 0027 | First S still sharp and upright |
| 0.483333s | 0028 | First measurable movement of S |
| 0.533333s | 0031 | S rising, flattening and softening; next t begins |
| 0.600000s | 0035 | Outgoing S much flatter and dimmer |
| 0.633333s | 0037 | Outgoing S almost edge-on; lower face faint |
| 0.683333s | 0040 | Incoming S visibly recovering from below |
| 0.766667s | 0045 | Incoming S nearly upright, some softness remains |
| 0.800000s | 0046 | S visually close to settled |

These are captured landmarks, not claims about the exact CSS transform or easing implementation.

## Measured stagger and speed

Native frames were decoded to grayscale. Interior regions of each baseline letter were compared with a quiet frame within the same speed band. The first mean-square pixel difference greater than 50 marks an **apparent onset**. A line was fitted to onset time versus character slot; slots include the space between words. The complete regions, threshold and samples are recorded in [letter-timing-measurements.json](letter-timing-measurements.json).

| Passage | Fitted interval per character slot | Fit residual RMS | Direction |
| --- | --- | --- | --- |
| Initial normal wave | 50.04ms | 5.83ms | Left → right |
| Slow wave | 151.04ms | 9.05ms | Left → right |
| Final normal return | 50.00ms | Below timestamp rounding | Right → left |

The slow/normal stagger ratio is **3.018**, consistent with approximately a **3× slowdown**. This is a measurement of the recorded behavior, not proof of an exact playback-rate setting. For example, initial S/t/a onsets are 0.483333/0.533333/0.583333s; their slow-pass onsets are 3.666667/3.816667/3.966667s.

An additional nearest-image-state fit for just S is in [first-letter-speed-fit.json](first-letter-speed-fit.json). Its unconstrained full-cycle fit was **rejected**: incoming/settled frames can be mistaken for the initial identical glyph. Its outgoing-only estimate is about 2.82×, with a 10.6ms residual, and is less reliable than the independent multi-letter stagger fit. Do not use its rejected full-cycle ratio. Likewise, some last-difference times in the multi-letter data remain noisy from video compression or minor baseline differences; they are not trustworthy per-letter duration estimates without visual confirmation.

## What remains unmeasured

Video frames do not uniquely identify the author's source implementation. We have not established exact rotation angles, pivot depth, perspective, per-face phase offsets, opacity curves, blur radius, tween duration or spring constants. A sequential pair of 90-degree faces and a 180-degree front/back turnover can produce similar 2D landmarks. Different combinations of perspective and pivot depth can also fit one frame. These need multi-frame comparison rather than selection by taste.

The normal S visibly moves and recovers over roughly 0.3–0.4s, but a precise duration requires separating its outgoing and incoming phases and accounting for the recording's timestamps and compression. Do not turn this rough range into an exact duration token yet.

## Implication for the current hero

At this audit, `components/rotating-role.tsx:15–17` uses **35ms** stagger, **320ms** per face, and `[0.4, 0, 0.2, 1]` easing. CSS uses a pivot at `-0.45em`, local 500px perspective and blur `0.06em`. Those are reconstruction hypotheses from the earlier implementation, not extracted source values.

The **35ms stagger is 30% shorter** than the reference's measured ~50ms. This is a proven cadence mismatch. The other values still need a fit. In particular, inspect whether incoming-face visibility starts at the same time as the outgoing face or later; do not assume synchronized transforms also mean synchronized visible opacity.

Another adaptation issue is independent of timing: the clip turns over identical text at fixed glyph positions, whereas the hero replaces `Design Engineer`, `UX Engineer` and `Frontend Engineer`, whose words and widths differ. This can make a correct letter motion look unlike the reference because the incoming glyphs occupy different x positions. Motion reconstruction should be validated separately from this content/layout adaptation.

## Recommended remaining steps

1. **Build a temporary matched reference specimen.** Use the same `Start Deploying` text, black background, glyph height, weight and spacing as the clip. Match its static screenshot first. Keep it outside the shipped site so font/content differences do not contaminate the motion comparison.
2. **Measure the complete single-letter trajectory.** Track upper/lower glyph centers, projected height, contrast, blur and visibility onset across the dense normal and slow frames. Normalize distances by visible glyph height. Fit candidate turnover models against all landmarks, not a single attractive frame.
3. **Fit timing separately from geometry.** Use the measured ~50ms stagger. Determine outgoing/incoming phase offsets, duration and easing from the trajectory. Estimate blur after the static typography and perspective agree. Change one parameter family at a time and record the result.
4. **Compare aligned playback.** Render the specimen at the reference resolution. Align event onset and compare native timestamp landmarks with side-by-side crops and overlays, then watch both at normal speed. A matching slowed demonstration alone is insufficient. Record the remaining discrepancies explicitly.
5. **Adapt the verified specimen to the hero.** Decide how to handle different role widths and shared words. Retain the existing stable heading footprint, image-readiness gate, pause/visibility/reduced-motion handling and completion after both faces finish. Tests should cover the measured cadence and actual cancellation/layout behavior, rather than merely approving arbitrary constants.

Download/extraction, timestamp indexing, contact sheets and stagger measurement are complete. No hero source was changed during the initial analysis pass.

## Implementation follow-up

The controlled same-text specimen, trajectory fit and hero integration are now complete. See [the calibration evidence](calibration/README.md) and [review gallery](calibration/review.html) for the fitted parameters, actual Motion playback, aligned first-letter frames and desktop/mobile hero recordings. The current hero uses the measured 50ms cadence and separately fitted outgoing/incoming rotation, opacity and blur phases. The evidence retains the remaining difference between the mathematical model and actual Motion's frame scheduling; this is a fitted reconstruction, not a claim to have recovered the author's source constants.
