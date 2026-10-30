# Character capture prompts

Use [the neutral reference image](../../public/frames/character/center.webp) for every capture. Attach that same image and copy the full prompt from the selected file; each prompt is standalone and contains its actual fixed pitch and all shared constraints.

For a single still image containing all 81 poses, use [pose-atlas-9x9](pose-atlas-9x9.md). It requests a 9 × 9 matrix combining nine yaw values with nine pitch values, with the exact reference pose at its center. Inspect the generated cells before cropping; identity and grid geometry remain generation targets. The video prompts below remain available as an alternative.

Generate **pitch-00 first** and inspect identity, neutral matching, fixed shoulders/body, framing, and intermediate head motion before generating more clips. Only generate the remaining sweeps after those quality checks pass. Each listed capture is eight seconds.

- [pitch-00](pitch-00.md) — target pitch +0°; level, neither upward nor downward.
- [pitch-up-04](pitch-up-04.md) — target pitch -4°; upward by 4 degrees.
- [pitch-up-08](pitch-up-08.md) — target pitch -8°; upward by 8 degrees.
- [pitch-up-12](pitch-up-12.md) — target pitch -12°; upward by 12 degrees.
- [pitch-up-16](pitch-up-16.md) — target pitch -16°; upward by 16 degrees.
- [pitch-down-04](pitch-down-04.md) — target pitch +4°; downward by 4 degrees.
- [pitch-down-08](pitch-down-08.md) — target pitch +8°; downward by 8 degrees.
- [pitch-down-12](pitch-down-12.md) — target pitch +12°; downward by 12 degrees.
- [pitch-down-16](pitch-down-16.md) — target pitch +16°; downward by 16 degrees.
- [validate-and-extract](validate-and-extract.md) — coding-agent prompt for review, native extraction, verified watermark cleanup, coverage checks, and staged export.

The intended sweep grid spans yaw −24° to +24° at pitches 0°, −4°, −8°, −12°, −16°, +4°, +8°, +12°, and +16°. Image-left yaw is negative; image-right is positive. Upward pitch is negative; downward is positive. Horizontal sweeps at several fixed pitches provide interior two-dimensional coverage to address the existing video's sparse perimeter coverage.

Nine separate videos are a convenient capture organization, not mandatory. One longer video containing all the same fixed-pitch sweeps and neutral holds can work if each segment passes the same checks and receives reviewed orientation labels.

AI video cannot guarantee calibrated angles, constant identity, exact neutral matching, or stationary shoulders/body. Treat prompt angles and timestamps as targets and inspect the actual frames. A rigged 3D character with a locked body and camera is the most reliable way to produce precise, repeatable dense pose coverage. The prompts alone do not establish asset quality or authorize promotion of failed captures.
