# About Me Cursor-Tracking Character Implementation Plan

> **For agentic workers:** Use `superpowers:executing-plans` to implement this plan task by task. Steps use checkbox syntax for tracking. This document plans the work; it does not authorize unrelated changes or require parallel agents.

**Goal:** Add a stationary, pre-rendered character to the right of the existing About Me content, tracking cursor position through independently smoothed yaw and pitch.

**Architecture:** An offline Python/OpenCV pipeline inspects the MP4, annotates actual poses, extracts lossless frames, removes their visible Gemini watermark with `allenk/GeminiWatermarkTool`, then exports verified WebP assets and pose metadata. A small React client component preloads the images and draws one nearest valid pose to a canvas. The existing server-rendered About Me component retains ownership of its content and layout.

**Tech stack:** Existing Next.js 16.1.6, React 19.2.3, TypeScript, CSS Modules/global grid styles, Vitest, and Playwright; preprocessing-only Python 3.12, OpenCV, NumPy, Pillow, and GeminiWatermarkTool. No new browser dependency or runtime video component.

**Spec:** The user's “MASTER PROMPT — ABOUT ME CURSOR-TRACKING CHARACTER,” including the additional requirement to remove watermarks **after frame extraction** using [allenk/GeminiWatermarkTool](https://github.com/allenk/GeminiWatermarkTool). Its implementation constraints and acceptance checks are consolidated below.

**Approved source exception during implementation:** On 2026-10-06 the user selected “Enable tracking with source body movement” after inspection measured up to 11.75 CSS pixels of shoulder drift at a 480px-wide canvas. This overrides only the requirement that the source body remain visually stationary and its asset-promotion gate. The DOM/container must still remain fixed; no geometric correction, head simulation, image warp, or crossfade is permitted. The source's sparse 2D coverage remains a documented limitation handled by nearest valid poses.

## Repository findings and behavior trace

Inspected on 2026-10-06; these are findings, not completed implementation tasks.

- `components/about-page-content.tsx` renders the shared About Me content. `app/about/page.tsx` and `app/__animated/about/page.tsx` both consume it, through `PageReveal` with different entry variants.
- `.layout-frame` uses 12 columns, changing to 8 at `64rem` and 4 at `48rem`. Biography and tech stack use columns 1–7 on desktop, 1–6 on tablet, and the full width on mobile. The right side is currently empty; there is no character component to reuse.
- `.page-reveal-body` is a subgrid. Keep paragraphs and tech stack as its existing direct children. Their typography, order, margins, and stagger classes must remain unchanged.
- Existing themes use `--bg: #fbfbfa` and `--bg: #151514`; neither matches the video background. Matching a new wrapper to the video alone would still leave a visible rectangle against the page.
- `public/character.mp4` is H.264, **1920×1080, 24 FPS, 240 frames, 10 seconds**, approximately 2.7 MiB. Audio is irrelevant to the image pipeline.
- A temporary FFmpeg contact sheet at 3 samples/second shows a nonuniform directional sweep ending forward. The final frame is a candidate canonical center; confirm eye contact at full resolution before assigning it.
- A bottom-right crop shows a faint white sparkle watermark. Validate compatibility with the requested image tool on extracted PNGs; MP4 compression can affect detection and reconstruction.
- The decoded background is **not perfectly uniform**. At 0 seconds sampled edges were around `(242,242,242)` and `(241,241,241)`; at 9.95 seconds samples included `(240,240,240)` and `(241,239,237)`. These are decoded RGB samples, not a final color specification. A single guessed hex color is insufficient.
- Source samples also show expression changes and possible shoulder/body drift. Full-resolution review must determine whether a sufficiently dense subset meets stationary-body and facial-consistency requirements. Do not assume the source does.
- There is already substantial uncommitted work, including `app/globals.css`, unrelated components, tests, and copy. Preserve it. The source video is currently untracked. Do not reset, stash, stage, or commit unrelated files.
- Python `cv2`, NumPy, and Pillow are absent from the current interpreter. FFmpeg, FFprobe, and `uv` are available. Use an isolated preprocessing environment.

Runtime flow:

```text
MP4 → inspection + reviewed pose annotations → original-resolution PNGs
    → GeminiWatermarkTool → verified clean PNGs → background matte + WebP manifest
    → static CENTER fallback → decoded image set → pointer target (yaw, pitch)
    → independent time-based damping → nearest recorded pose → one canvas draw
```

## Global constraints

- MP4 is a source asset only: no runtime `<video>`, seeking, playback, or request for `character.mp4` from this interaction.
- No cursor-driven translation, rotation, tilt, scale, perspective, CSS 3D, or geometric image warping. All frames use identical image placement and dimensions.
- Draw exactly one pre-rendered pose at opacity 1. No crossfade, stacked character images, adjacent-frame blending, or facial morphing.
- Use 2D yaw/pitch coordinates, preserving cursor distance. Never reduce selection to `atan2` and a circular index.
- Use actual source poses only. A dense temporal sequence does not automatically supply a dense 2D pose grid.
- Preserve content, navigation, typography, text column widths, page structure, existing theme tokens, and unrelated entry animations. No new hero, CTA, custom cursor, card chrome, or idle animation.
- Fine-pointer input may track throughout the About Me section, outside the character bounds. Coarse/touch-only input and reduced motion show canonical center.
- Preload and decode every frame in the selected runtime set before enabling tracking. Keep About Me content visible throughout loading or failure.
- Preserve the full 16:9 source framing; do not crop the head/shoulders or stretch the images. A fixed resolution reduction is allowed; cursor-driven scaling is not.
- Background processing may create transparency in background pixels only. It must not deform or synthesize the character. A WebP alpha channel is not permission to blend two poses.
- Stop asset promotion if watermark remnants, body motion, background seams, or severe pose jumps cannot be resolved within these constraints. Keep the verified center fallback and report the source limitation.

## File ownership

| File | Responsibility |
| --- | --- |
| `scripts/prepare_character.py` | Offline inspect, extract, clean, and export commands; no browser logic |
| `scripts/character_export.py` | Focused export/matte/manifest implementation behind the preprocessing CLI |
| `scripts/requirements-character.txt` | Pinned preprocessing-only Python dependencies |
| `scripts/character/poses.json` | Reviewed source-frame anchors, pose coordinates, face center, background settings |
| `scripts/character/README.md` | Reproduction commands, actual inspection results, quality/budget findings, tool provenance |
| `scripts/tests/test_prepare_character.py` | Small synthetic tests for pipeline validation and matte safety |
| `.gitignore` | Ignore `.cache/character/` only; retain committed production assets and annotations |
| `.cache/character/` | Local environment, downloaded executable, immutable raw PNGs, clean PNGs, reports/contact sheets |
| `public/frames/character/*.webp` | Only the verified frames shipped to the browser, including nine canonical filenames |
| `public/frames/character/manifest.json` | Source provenance, dimensions, face center, canonical IDs, frame-to-pose mapping |
| `lib/character-pose.ts` | Shared types and small pure functions for target coordinates, damping, deadzone, selection |
| `components/cursor-tracking-character.tsx` | Image loading, canvas rendering, input/geometry caching, lifecycle |
| `components/cursor-tracking-character.module.css` | Fixed aspect ratio, static fallback/canvas visibility; no motion styles |
| `components/about-page-content.tsx` | Add the character as a sibling of existing content in the shared About Me layout |
| `app/globals.css` | Narrow About Me grid-placement rules at existing breakpoints |
| `tests/unit/lib/character-pose.test.ts` | Behavior tests for pose calculations |
| `tests/unit/components/cursor-tracking-character.test.tsx` | Loading, rendering, preference, failure, cleanup tests |
| `tests/e2e/about-character.spec.ts` | Real-browser pointer, rendering, layout, asset, and accessibility checks |

## Task 1: Inspect and annotate the real source

**Files:** Create preprocessing requirements, the `inspect` portion of `scripts/prepare_character.py`, `scripts/character/poses.json`, and `scripts/character/README.md`; add the narrow cache ignore rule.

**Produces:** An actual source report, indexed contact sheets, and manually reviewed pose anchors. Do this before editing the UI.

- [ ] Record `git status --short` and the current diff of files this feature will touch. Record existing failures only after running the relevant baseline checks; older results in `plans/README.md` are historical evidence, not current proof.
- [ ] Create the isolated tool environment. Pin these known compatible dependency versions in `scripts/requirements-character.txt`:

```text
opencv-python-headless==4.12.0.88
numpy==2.2.6
Pillow==11.3.0
```

```bash
uv venv --python 3.12 .cache/character/venv
uv pip install --python .cache/character/venv/bin/python -r scripts/requirements-character.txt
```

- [ ] Implement `inspect` with `cv2.VideoCapture`. Record width, height, FPS, reported frame count, sequentially decoded count, timestamps, duration, and SHA-256 of the source. Release capture in `finally`; reject unreadable input, invalid dimensions/FPS, or no decoded frames with a nonzero exit and an actionable message.

```python
capture = cv2.VideoCapture(str(source))
if not capture.isOpened():
    raise ValueError(f"Cannot open video: {source}")
width = int(capture.get(cv2.CAP_PROP_FRAME_WIDTH))
height = int(capture.get(cv2.CAP_PROP_FRAME_HEIGHT))
fps = float(capture.get(cv2.CAP_PROP_FPS))
reported_count = int(capture.get(cv2.CAP_PROP_FRAME_COUNT))
# Decode sequentially and use the actual decoded count for valid frame indices.
# Convert BGR to RGB before computing colors or using Pillow.
```

- [ ] Generate indexed overview sheets every 6 source frames, then detailed sheets for each candidate pose/transition. Include **frame index and timestamp** on each thumbnail. Inspect full-size candidates, including blinks and mouth/body changes; do not infer timing from equal divisions of the clip.
- [ ] Use these contact-sheet observations only as initial search windows. Refine them against individual source frames:

| Pose | Initial search window in seconds | Approximate source indices |
| --- | --- | --- |
| up | 0.7–1.5 | 17–36 |
| upper-right | 1.5–2.4 | 36–58 |
| right | 2.4–3.2 | 58–77 |
| lower-right | 3.2–4.5 | 77–108 |
| down | 4.5–5.6 | 108–134 |
| lower-left | 5.6–6.8 | 134–163 |
| left | 6.8–7.8 | 163–187 |
| upper-left | 7.8–8.8 | 187–211 |
| center | final settling interval, 9.3–10.0 | 223–239 |

These ranges are approximate and may overlap transitions. They are not ready-to-use labels. Review the beginning separately; it is not the required final neutral center.

- [ ] Annotate anchors with `sourceFrame`, normalized `yaw`, normalized `pitch`, and optional canonical `name`. Define image/screen left as negative yaw and up as negative pitch. Canonical coordinates are center `(0,0)`, up `(0,-1)`, upper-right `(1,-1)`, right `(1,0)`, lower-right `(1,1)`, down `(0,1)`, lower-left `(-1,1)`, left `(-1,0)`, upper-left `(-1,-1)`.
- [ ] Add intermediate, visually reviewed anchors where the apparent angular speed changes. Interpolate **metadata coordinates only** between local reviewed anchors to label existing transition frames; this is an estimate of orientation, not new image synthesis or equal-time pose assignment. Exclude inconsistent/blinking frames and record their indices/reasons. If a named pose is absent, document that explicitly instead of relabeling a different pose.
- [ ] Measure a fixed face reference from the canonical center, approximately the midpoint of the eyes, in source-normalized coordinates. Keep this reference fixed across poses so the input origin cannot oscillate with the selected frame.
- [ ] Compare shoulder/clothing landmarks across candidates at the intended rendered size, using difference sheets and recorded pixel displacement. Target at most one CSS pixel of visible landmark drift; expression flicker also requires visual review. Select stable frames if possible. If directional coverage cannot coexist with a stationary body, record the source conflict before proceeding.
- [ ] Sample background patches on multiple sides and multiple timestamps, excluding the character and watermark. Save modal/median RGB, min/max variation, and the border-connected background region. Derive matte tolerances from this report, not from appearance alone.

**Acceptance:** Source metadata is reproduced with OpenCV, all claimed canonical poses are visually backed by source indices, final neutral eye contact is confirmed, and background/body limitations are documented.

## Task 2: Extract a dense, valid frame set

**Files:** Extend `scripts/prepare_character.py` with `extract`; add focused preprocessing tests.

**Consumes:** Source video and reviewed annotations. **Produces:** Original-resolution lossless PNGs and a frame inventory under `.cache/character/raw/`.

- [ ] Write synthetic tests using Python `unittest` for invalid/out-of-range indices, missing canonical labels, nonfinite/out-of-range pose coordinates, mismatched source hash, and duplicate frame IDs. Verify failures before adding validation.
- [ ] Implement sequential extraction by source index. Preserve native 1920×1080 resolution, orientation, and pixels. Use deterministic names such as `frame-0239.png`; include actual source index/time and pose coordinates in the inventory. Check every image write result.
- [ ] Keep the original MP4 and raw PNGs immutable. Refuse to overwrite a completed extraction unless the explicit output directory is empty; reruns should use a fresh staging directory.
- [ ] Begin with all useful transition frames, not nine isolated screenshots. Deduplicate near-identical poses only after comparing appearance; retain each canonical frame. Do not manufacture a regular 3×3/2D lattice by interpolating images.
- [ ] Generate a yaw/pitch scatterplot and a nearest-distance heatmap over `[-1,1]²`. Evaluate both radial paths from center and horizontal/vertical sweeps. Identify unobserved regions and abrupt visual jumps. A perimeter sweep plus center will have sparse interior coverage even with many frames.
- [ ] Record provisional frame count and the worst uncovered regions. Use nearest observed poses for gaps. If no subset produces acceptable transitions, state that the current source cannot satisfy the smoothness requirement; do not substitute image warping or crossfading.

```bash
.cache/character/venv/bin/python -m unittest discover -s scripts/tests -p 'test_prepare_character.py'
.cache/character/venv/bin/python scripts/prepare_character.py inspect --source public/character.mp4 --output .cache/character/inspection
.cache/character/venv/bin/python scripts/prepare_character.py extract --source public/character.mp4 --poses scripts/character/poses.json --output .cache/character/raw
```

**Acceptance:** Extracted images exactly match decoded source frames; reviewed intermediate poses are retained and coverage limitations are visible in a report.

## Task 3: Remove the watermark after extraction with GeminiWatermarkTool

**Files:** Extend `scripts/prepare_character.py` with `clean`; document the pinned tool/version and commands in `scripts/character/README.md`.

**Consumes:** Original-resolution extracted PNGs. **Produces:** Separately stored clean PNGs plus per-frame tool outcomes. This step precedes resizing, matte processing, and WebP compression.

- [ ] Use [GeminiWatermarkTool v0.3.2](https://github.com/allenk/GeminiWatermarkTool/releases/tag/v0.3.2), whose published macOS universal artifact was verified during planning. Download into `.cache/character/tools/`, not `public/` or npm dependencies. Verify the archive's published SHA-256 before extraction:

```bash
mkdir -p .cache/character/tools
curl -fL https://github.com/allenk/GeminiWatermarkTool/releases/download/v0.3.2/GeminiWatermarkTool-macOS-Universal.zip -o .cache/character/tools/GeminiWatermarkTool-macOS-Universal.zip
```

```python
import hashlib
from pathlib import Path

archive = Path(".cache/character/tools/GeminiWatermarkTool-macOS-Universal.zip")
expected = "2c32078282b08587eef6c7a0c32dd4464dd234d0df3d9a03939b43388e5875e7"
assert hashlib.sha256(archive.read_bytes()).hexdigest() == expected
```

- [ ] Inspect the archive listing, extract it, and record the actual executable path. Make the executable runnable and inspect `--help`; validate flags/exit behavior against the **pinned release**, not assumptions about future versions. On other execution platforms use the matching release asset and its published checksum. Do not disable OS security controls automatically.
- [ ] Test three native PNGs first: canonical center, a strongly turned pose, and the frame with the clearest watermark. Use explicit `-i` and `-o`. **Never use positional simple mode: it overwrites its input.**

```bash
"$CHARACTER_GWT_BIN" -i .cache/character/raw/frame-0239.png -o .cache/character/clean/frame-0239.png
```

`frame-0239.png` is a probe if extraction retained it; use the actually selected center index for the canonical test. `CHARACTER_GWT_BIN` names the verified executable path recorded above.

Implementation finding: the video's 72px watermark is displaced from the tool's default image profile. The verified recipe uses region/snap detection and documented NS cleanup. Since residual diamonds remained across the sequence, deterministic OpenCV background-only repair follows each logged tool attempt; preserve processed/skipped status honestly. Every repaired final output requires approval of its exact hash, even when the tool skipped it. See `scripts/character/README.md` for the implemented commands and measurements.

- [ ] Implement per-file processing with `subprocess.run([str(tool), "-i", str(raw), "-o", str(clean)], capture_output=True, text=True, check=False)`. No shell interpolation. Save exit code/log, input/output hashes, dimensions, and a watermark-region difference image for every frame.
- [ ] Distinguish processed, skipped, and failed outcomes according to the pinned CLI. Exit 1 is documented as detection skip and exit 2 as a real failure; exit 0 still requires checking the actual output file. Directory-mode success does not prove every watermark was removed, so use per-file outcomes in the pipeline.
- [ ] Check dimensions, successful image decoding, and unchanged pixels outside the affected watermark region. Inspect the watermark ROI at 100% and at rendered size, including a rapid sequence of cleaned frames to catch residual flicker. Lossless PNGs make these comparisons meaningful.
- [ ] If auto detection skips a visibly marked image, inspect the documented legacy profile or explicit measured region/snap options on **one probe** and review the result before applying a fixed recipe across the sequence. Do not blanket-enable `--force` or AI denoising. MP4 compression or a mismatched logo may prevent correct reconstruction; a skipped frame with a visible watermark must block promotion.
- [ ] A truly unmarked frame may be copied losslessly to the clean directory only after it is recorded as a reviewed skip. Missing outputs or tool errors are not unmarked frames. Add tests for skip/failure outcomes and missing output by mocking the subprocess; do not download/run the external executable in unit tests.
- [ ] Run the verified recipe across all selected raw frames. Maintain one-to-one source/clean inventory coverage; reject an incomplete clean set. Keep tool/license provenance in the README. If upstream code or masks are later copied into the repo, retain their full license and copyright notices; this plan uses the external executable without vendoring its code.

```bash
.cache/character/venv/bin/python scripts/prepare_character.py clean --input .cache/character/raw --output .cache/character/clean --tool "$CHARACTER_GWT_BIN"
```

**Acceptance:** Every promoted frame is visibly clean, original PNGs remain intact, and the pipeline cannot silently accept a tool skip/error. The tool handles the visible logo only; invisible provenance data is outside this task.

## Task 4: Export seamless, budgeted WebP assets and metadata

**Files:** Extend the preprocessing script with `export`; generate `public/frames/character/`; record final quality and budgets in the asset README.

**Consumes:** Verified clean native PNGs and reviewed annotations. **Produces:** Final WebP images and manifest.

- [ ] Use the background sampling report to create a border-connected alpha matte. Protect the entire character region, including light-colored eyes/skin, hair edges, and shoulders; a global color threshold would wrongly erase bright foreground pixels. Test with a synthetic pale foreground enclosed by background to prove it stays opaque.
- [ ] Apply the same measured algorithm/settings to all frames. Remove the sampled background contribution from partially covered edge pixels where feasible, then verify hair/clothing edges against both `--bg` themes. Matte processing changes background/edge coverage only; never transform character pixels or synthesize poses. Keep the source aspect ratio and fixed source coordinates.
- [ ] Prefer transparent WebP on the existing page background, because a fixed source-colored rectangle fails the current dark/light themes. If transparent matting cannot preserve character edges, report the limitation rather than globally recoloring the page or adding a card. Do not use CSS filters to recolor the character.
- [ ] Measure memory before choosing density/resolution: `decodedBytes = frameCount × width × height × 4`, plus canvas and decoder overhead. For example, 96 frames at 768×432 need about **121.5 MiB** of decoded RGBA pixels; WebP transfer size does not describe resident memory.
- [ ] Start quality trials near 64–96 useful frames; this is a trial range, not permission to discard poses to meet an arbitrary count. Compare 640×360 and 768×432 exports with the largest planned CSS canvas and DPR 2. Prefer the smallest set/resolution passing face sharpness and transition review. If sharper larger assets materially exceed the budget, record that tradeoff rather than calling it lightweight.
- [ ] Use an initial desktop/tablet decoded-image budget of 128 MiB and transfer target of 8 MiB. Actual device/visual measurements decide the final asset choice. Touch/reduced-motion loads center only. Restrict decode concurrency to four to limit transient memory spikes; no decoding occurs inside the animation loop.
- [ ] Export canonical assets as `center.webp`, `up.webp`, `upper-right.webp`, `right.webp`, `lower-right.webp`, `down.webp`, `lower-left.webp`, `left.webp`, and `upper-left.webp`; intermediate assets as `pose-<source-index>.webp`. Avoid duplicate encoded files for canonical poses. For each frame store `id`, `src`, `sourceFrame`, `yaw`, and `pitch`.
- [ ] Write the following manifest shape, using real measured numbers and mappings. Face center is normalized to the full source frame and remains fixed. Dimensions describe the final assets; source dimensions/hash are recorded separately.

```ts
export type PoseName =
  | "center" | "up" | "upper-right" | "right" | "lower-right"
  | "down" | "lower-left" | "left" | "upper-left";

export interface PoseFrame {
  id: string;
  src: string;
  sourceFrame: number;
  yaw: number;
  pitch: number;
}

export interface CharacterManifest {
  schemaVersion: number;
  width: number;
  height: number;
  source: { sha256: string; width: number; height: number; fps: number; frameCount: number };
  faceCenter: { x: number; y: number };
  sampledBackgroundRgb: [number, number, number];
  canonical: Record<PoseName, string>; // Values are IDs in frames.
  frames: PoseFrame[];
}
```

- [ ] Validate all files, dimensions, unique IDs, in-bounds coordinates, source provenance, and nine canonical mappings before publication. Check every asset is WebP and that source/clean inventories match. Stage a complete export outside `public/`; replace the production asset directory only after validation, retaining the previous generated set for rollback until browser verification passes.

```bash
.cache/character/venv/bin/python scripts/prepare_character.py export --input .cache/character/clean --poses scripts/character/poses.json --output .cache/character/export
```

**Acceptance:** Seam-free light/dark backgrounds, crisp center and turns, nine valid canonical assets, a consistent manifest, and measured transfer/decode costs. No runtime watermark processing, background segmentation, or image manipulation.

## Task 5: Implement and test the 2D pose math

**Files:** Create `lib/character-pose.ts` and `tests/unit/lib/character-pose.test.ts`.

**Interfaces:** Define the manifest types from Task 4 here. Export `clampAxis(value)`, `mapPointer(dx, dy, radiusX, radiusY)`, `dampAxis(current, target, deltaSeconds, timeConstantSeconds)`, `updateDeadzone(normalizedX, normalizedY, wasCentered)`, and `selectNearestFrame(frames, yaw, pitch, previousId?)`.

```ts
export function clampAxis(value: number): number;
export function mapPointer(dx: number, dy: number, radiusX: number, radiusY: number): { yaw: number; pitch: number };
export function dampAxis(current: number, target: number, deltaSeconds: number, timeConstantSeconds: number): number;
export function updateDeadzone(normalizedX: number, normalizedY: number, wasCentered: boolean): boolean;
export function selectNearestFrame(frames: readonly PoseFrame[], yaw: number, pitch: number, previousId?: string): PoseFrame;
```

These are interface signatures; give each exported function its implementation in the module rather than adding a separate declaration file.

- [ ] Write behavior tests first: horizontal movement changes yaw without changing pitch; vertical movement changes pitch without changing yaw; unequal cursor distances on the same ray produce distinct targets; both axes clamp; damping is independent of refresh rate; deadzone hysteresis prevents boundary flicker; and selection uses actual 2D distances.

```ts
expect(mapPointer(50, 0, 100, 100)).toEqual({ yaw: 0.5, pitch: 0 });
expect(mapPointer(0, -50, 100, 100)).toEqual({ yaw: 0, pitch: -0.5 });
expect(mapPointer(500, -500, 100, 100)).toEqual({ yaw: 1, pitch: -1 });
expect(dampAxis(dampAxis(0, 1, 1 / 120, 0.08), 1, 1 / 120, 0.08))
  .toBeCloseTo(dampAxis(0, 1, 1 / 60, 0.08), 10);
expect(updateDeadzone(0.10, 0, true)).toBe(true);
expect(updateDeadzone(0.10, 0, false)).toBe(false);
const frames = [
  { id: "center", src: "/frames/character/center.webp", sourceFrame: 239, yaw: 0, pitch: 0 },
  { id: "up", src: "/frames/character/up.webp", sourceFrame: 30, yaw: 0, pitch: -1 },
  { id: "right", src: "/frames/character/right.webp", sourceFrame: 70, yaw: 1, pitch: 0 },
]; // Synthetic test data; these indices do not annotate the real video.
expect(selectNearestFrame(frames, 0, -0.8).id).toBe("up");
expect(selectNearestFrame(frames, 0.8, 0).id).toBe("right");
expect(selectNearestFrame(frames, 0.1, 0.1).id).toBe("center");
```

- [ ] Implement small pure functions. Keep defaults local to this interaction, not a new configuration/service abstraction:

```ts
const clampAxis = (value: number) => Math.max(-1, Math.min(1, value));
const mapPointer = (dx: number, dy: number, radiusX: number, radiusY: number) => ({
  yaw: clampAxis(dx / radiusX),
  pitch: clampAxis(dy / radiusY),
});
const dampAxis = (current: number, target: number, dt: number, tau: number) =>
  current + (target - current) * (1 - Math.exp(-dt / tau));
const updateDeadzone = (x: number, y: number, wasCentered: boolean) =>
  Math.hypot(x, y) <= (wasCentered ? 0.12 : 0.08);
```

Use positive, finite radii from cached geometry. Start `tauYaw = tauPitch = 0.08` seconds; tune through visual review without introducing overshoot or long latency. Normalization by separate radii makes this a physical ellipse around the face.

- [ ] Compute nearest frame by `(frame.yaw-yaw)² + (frame.pitch-pitch)²`. For exactly equal distances keep the previous frame if tied, otherwise deterministic manifest order. Never choose a non-nearest frame to conceal missing source coverage. Empty frame sets are an explicit error; the component then uses center fallback.
- [ ] Within the deadzone set both targets to zero; damp toward center, then pin both values and the **canonical center ID** when `Math.hypot(currentYaw, currentPitch) < 0.01`. This avoids choosing a near-neutral transition frame with a different expression. Reduced motion/coarse pointer pins center immediately without damping.

```bash
npm run test -- tests/unit/lib/character-pose.test.ts
```

**Acceptance:** Tested 2D target mapping, stable center behavior, elapsed-time damping, and deterministic closest-existing-pose selection.

## Task 6: Build the stationary client renderer

**Files:** Create the character component, its CSS Module, and focused lifecycle unit tests.

**Interface:** `CursorTrackingCharacter({ className?: string })`. Statically import the generated manifest; assert its shape in preprocessing/asset tests. Resolve its center ID once. No public tuning props are needed for this single integration.

- [ ] Write focused tests with mocked canvas, image decode, RAF, media queries, and observers: center exists before decoding; tracking waits for the whole set; failed preload preserves center; same selected ID does not redraw; touch input is ignored; live reduced-motion change stops tracking; unmount cancels work; late decode completion cannot restart an unmounted component.
- [ ] Server-render one decorative `<img src="/frames/character/center.webp" alt="">` with intrinsic dimensions and the final fixed aspect ratio. Render the canvas hidden initially, with `aria-hidden="true"`. Give the wrapper `aria-hidden="true"` and no focus target; the visual carries no unique content.
- [ ] Decode center first; then, only for `(any-pointer: fine)` plus `(any-hover: hover)` and no reduced motion, load/decode the remaining frames with four workers. Reject the set if any required frame fails. Keep the static center on failure and allow normal content/navigation to work.
- [ ] Once a frame is ready for canvas display, perform an atomic fallback-to-canvas swap using `hidden`/`display`, with **no opacity transition**. At any moment one character surface is visible. Show the canvas only after its first center draw succeeds. If canvas/context support fails, retain the image.
- [ ] Register a passive `window.pointermove` listener. Ignore touch pointers. Track mouse, and hovering pen events (`buttons === 0`), within the cached About Me section bounds; pointers outside the section, pointer leave, and window blur target neutral. This covers biography/chips without requiring the cursor to hover the canvas. The shared container is found through the nearest `.about-card`; absence of that container fails safely to center.
- [ ] Cache section/canvas rectangles, influence radii, and face center through `ResizeObserver` and invalidated resize/scroll geometry reads. Coalesce reads into RAF, outside the draw loop. Update after fonts/layout settle and on DPR changes. If the pointer is stationary during scroll/resize, recompute its target from the last client coordinates after updating geometry.

```ts
// For an unchanged aspect-ratio canvas, or a contain draw rectangle:
faceCenterX = canvasRect.left + drawOffsetX + manifest.faceCenter.x * drawWidth;
faceCenterY = canvasRect.top + drawOffsetY + manifest.faceCenter.y * drawHeight;
radiusX = Math.max(canvasRect.width, Math.min(sectionRect.width / 2, viewportWidth / 2));
radiusY = Math.max(canvasRect.height, Math.min(sectionRect.height / 2, viewportHeight / 2));
// Values are CSS pixels, like PointerEvent.clientX/clientY; do not multiply by DPR.
```

Implementation ruling: the initial X-radius example above leaves rightward poses unreachable inside the section because the character sits near its right edge. Use `radiusX = canvasRect.width * 0.75`, with positive finite geometry, and verify both leftward/rightward poses in the actual section. Retain the Y-radius calculation and fixed face origin. This adjusts cursor influence, never image/container placement.

- [ ] Maintain pointer, target/current axes, deadzone latch, selected ID, image cache, timestamp, RAF handle, and geometry in refs/effect-local variables. React state is allowed only for load/surface status; no pointermove or per-frame state updates.
- [ ] Separate CSS size from backing size: `canvas.width = round(cssWidth*dpr)`, `canvas.height = round(cssHeight*dpr)`. Use `ctx.setTransform(dpr,0,0,dpr,0,0)` for high-DPI coordinate setup only—no pose rotation or geometric simulation. Use a fixed `contain` draw rectangle, the manifest aspect ratio, and `globalAlpha = 1`. Resize resets the context, so redraw the selected frame after a backing-size change.
- [ ] Before a changed transparent frame draw, clear the canvas once, then issue exactly one `drawImage` at the same destination coordinates. Clearing is necessary to avoid stale silhouettes with transparent WebP. Do not clear or draw when the selected ID, size, and display mode are unchanged.
- [ ] Schedule RAF only while responding/settling. Clamp a resumed `dt` to 0.05 seconds and reset the previous timestamp on restart. Stop after both axes reach target within 0.001; the next valid pointer target wakes the loop. Avoid perpetual polling of a settled pose.
- [ ] Use `IntersectionObserver` and `visibilitychange` to stop work while offscreen/hidden. Reset timing on return. Media-query changes immediately stop tracking and show canonical center when disabled; newly enabled fine-pointer mode must wait for complete decoding before responding. Abort future preload jobs and ignore pending completions during cleanup.
- [ ] Remove event/media-query listeners, cancel pending RAF, disconnect observers, and release image references on unmount. Keep center on unsupported APIs instead of hiding the character. No added Framer Motion animation is needed for this component.

```css
/* CSS Module: source size controls aspect ratio; no pointer-responsive transforms. */
.root { position: relative; width: 100%; aspect-ratio: 16 / 9; }
.root img, .root canvas { display: block; width: 100%; height: 100%; }
.root [hidden] { display: none; }
```

```bash
npm run test -- tests/unit/components/cursor-tracking-character.test.tsx tests/unit/lib/character-pose.test.ts
```

**Acceptance:** One visible image surface and one pose per draw, stable geometry, full preloading, no React animation rerenders, no idle/offscreen loop, and safe static fallback.

## Task 7: Integrate only into the existing About Me grid

**Files:** Modify `components/about-page-content.tsx` and the relevant About Me rules in `app/globals.css`. Retain existing About Me copy/style tests.

- [ ] Import the client character into the existing server component. Add it after the existing tech-stack group as another direct child of `.page-reveal-body`:

```tsx
<CursorTrackingCharacter className="about-character" />
```

Do not wrap/reorder the existing paragraph or tech-stack nodes. Do not change `SITE_COPY` or either route wrapper.

- [ ] Place it across the existing two text rows on desktop, using only About Me selectors:

```css
.about-character {
  grid-column: 8 / -1;
  grid-row: 1 / span 2;
  align-self: start;
  justify-self: end;
  max-width: 30rem;
}
@media (max-width: 64rem) {
  .about-character { grid-column: 7 / -1; }
}
@media (max-width: 48rem) {
  .about-character {
    grid-column: 1 / -1;
    grid-row: auto;
    justify-self: center;
    max-width: 24rem;
  }
}
```

These rules preserve desktop/tablet text widths. On mobile the character follows the existing biography and stack. Check the narrow tablet area in the actual page; keep the image contained without enlarging it over the text or changing the established breakpoint conventions.

- [ ] Do not give the character `.page-stagger`, whose existing entrance translates elements. The character has no cursor movement or independent entrance animation; keep the existing text entry behavior intact.
- [ ] Validate both `/about` and `/__animated/about` because they share this content. Preserve normal routing and first-visit reveal behavior. Check layout after the existing text entrances have settled.
- [ ] Confirm heading/subtitle/paragraph/chip text, chip ordering, text widths, and paragraph spacing remain the same. No change to shared Projects/Contact grid selectors.

```bash
npm run test -- tests/unit/pages/about-page-copy.test.tsx tests/unit/pages/about-page-tech-stack.test.tsx tests/unit/style/about-vertical-rhythm.test.ts tests/unit/style/about-tech-stack-three-line-layout.test.ts
```

**Acceptance:** Right-side desktop/tablet placement, mobile stack after content, preserved text layout/copy, and no unrelated UI additions.

## Task 8: Verify the complete interaction and record limits

**Files:** Create `tests/e2e/about-character.spec.ts`; finalize reproduction/quality documentation.

- [ ] In Playwright, wrap `CanvasRenderingContext2D.prototype.drawImage` via `page.addInitScript` before load and record the drawn image source and `globalAlpha` for this canvas. Pair that with screenshots to verify real frame selection; don't expose new production debug controls to make tests possible.
- [ ] Move the pointer from the measured face center horizontally over the biography, then vertically, then at two distances along the same direction. Resolve drawn source IDs to manifest yaw/pitch and verify distinct horizontal/vertical responses, distance-sensitive targets, and canonical center after settling. Choose intermediate expectations from actual recorded coverage; do not assert an invented pose exists.
- [ ] Sweep across the center/deadzone boundary repeatedly and test rapid reversals. Watch for flicker, ghosting, facial-expression jumps, stationary shoulder landmarks, and missing-coverage jumps. Record a short real-pointer sequence; numerical smoothness alone is insufficient evidence of visual quality.
- [ ] Assert character wrapper/canvas bounds remain unchanged after cursor moves and that computed transform/perspective are `none`. Check every draw has alpha 1 and exactly one source frame, with no layered fallback/canvas visibility or opacity transition. Source/body stability needs frame inspection in addition to bounds tests.
- [ ] Check viewport widths 1440, 1024, 820, 768, 390, and 320 CSS pixels. Inspect desktop right placement, tablet containment, mobile DOM order, no horizontal overflow/overlap, unchanged image ratio, and both light/dark themes. At DPR 1 and 2 verify backing canvas sizing independently from CSS geometry and inspect facial sharpness.
- [ ] Test reduced motion initially enabled and toggled during active tracking: canonical center immediately, no further tracking draws/RAF loop. Test touch-only emulation with coarse pointer and hybrid input; touch events never move the pose. Verify ordinary keyboard navigation is unchanged and the character adds no screen-reader/focus noise.
- [ ] Delay one frame request: center remains visible and all About Me content renders while loading. Fail one required image request: center remains and pointer motion cannot start partial playback. Block canvas context and observers in separate fallback checks. Navigate away/back during preload to check cleanup and stale completion safety.
- [ ] Capture network requests and assert this feature never requests `character.mp4`; confirm component/helper source contains no runtime `<video>`, `currentTime`, play/pause, `rotateX`, `rotateY`, perspective, or pointer-driven transform. Check only one active renderer/listener set after remount.
- [ ] Profile a 10-second sweep and an idle period: no React commits per pointer movement, image decode in startup only, layout reads during invalidation only, no RAF/draw loop while idle/offscreen/hidden. Record downloaded bytes, decoded-image estimate, largest CSS/DPR case, frame count, and representative device/browser. Aim for responsive 60 FPS where hardware supports it, with first response on the next available animation frame after preload; no claim of universally guaranteed 60 FPS.
- [ ] Run focused checks first, then the existing affected About Me regressions. Run build/typecheck once, comparing failures against the recorded baseline; do not repair unrelated failures under this task.

```bash
.cache/character/venv/bin/python -m unittest discover -s scripts/tests -p 'test_prepare_character.py'
npm run test -- tests/unit/lib/character-pose.test.ts tests/unit/components/cursor-tracking-character.test.tsx tests/unit/pages/about-page-copy.test.tsx tests/unit/pages/about-page-tech-stack.test.tsx tests/unit/style/about-vertical-rhythm.test.ts tests/unit/style/about-tech-stack-three-line-layout.test.ts
npx playwright test tests/e2e/about-character.spec.ts tests/e2e/about-page.spec.ts --project=chromium --workers=1
npx eslint components/cursor-tracking-character.tsx components/about-page-content.tsx lib/character-pose.ts tests/unit/lib/character-pose.test.ts tests/unit/components/cursor-tracking-character.test.tsx tests/e2e/about-character.spec.ts
npx tsc --noEmit
npm run build
git diff --check
```

If reusing an existing development server, set `PLAYWRIGHT_BASE_URL` to its actual address; otherwise the existing configuration starts port 4100. Do not stop another task's server. Other browser engines/physical touch hardware are additional checks only if available; record what was actually tested.

- [ ] Review the final diff against the initial workspace state. Retain only intended generated assets and feature changes; caches/tool binaries stay ignored. If committing is requested during execution, stage exact feature files/hunks, never `git add .` in this dirty workspace.
- [ ] Document the final frame indices, pose coverage, canonical center choice, background samples/matte, watermark tool checksum/recipe/outcomes, image resolution/count, measured budgets, verification results, and unresolved source limitations. Do not mark “ultra-smooth” complete if visual sweeps reveal unavoidable gaps or body movement.

**Acceptance:** Visual and automated evidence supports the master prompt, with any source-dependent shortfall made explicit. A stable center remains available even if interaction assets or platform capabilities fail.

## Requirement coverage / completion gate

| Master-prompt requirement | Plan tasks |
| --- | --- |
| 1–2: stationary rendering, no runtime MP4 | 1, 6, 8 |
| 3: inspect actual source, final canonical center | 1 |
| 4–5: independent axes and dense real-pose coverage | 1, 2, 4, 5 |
| 6–9: face-relative pointer, damping, one frame, deadzone | 5, 6, 8 |
| 10–12: About Me placement, responsive ratio, DPR canvas | 6, 7, 8 |
| 13: sampled background with no theme seam | 1, 4, 8 |
| 14–16: preloading, lightweight loop, pointer/touch behavior | 4, 6, 8 |
| 17: reduced motion is stable canonical center | 6, 8 |
| 18–19: premium visual review and staged integration | All tasks, with asset review before UI edits |
| Added requirement: GeminiWatermarkTool after extraction | 2 → 3 → 4; originals preserved and every output verified |

Do not add a lookup acceleration structure, pose graph, global interaction service, generative interpolation, or extra animation library unless a measured failure proves the current small design insufficient. For roughly 100 frames, a simple nearest-distance scan belongs in the existing RAF controller.
