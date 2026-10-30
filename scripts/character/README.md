## Page placement update (2026-10-22)

Cursor tracking now lives in the Home hero, with its four media-gated atlas preloads in `app/page.tsx`. About Me displays the former Home portrait slideshow through `RotatingPortrait`. Home's role labels keep their original letter animation, independently of portrait downloads. The shared `useRotationPlayback` controller retains decode gating for portraits, the initial two-second/subsequent five-second holds, hidden-tab suspension and reduced-motion handling. Character tracking now locates its containing section instead of requiring `.about-card`; all 173 poses and the packed image bytes are unchanged.

The loading measurements below were captured before this page swap and are historical, not a fresh Home startup benchmark. The 2026-10-22 loading-refinement plan has not been implemented by the swap. Verify current placement with `tests/unit/pages/character-page-swap.test.tsx`, `tests/e2e/hero-motion.spec.ts`, `tests/e2e/rotating-portrait.spec.ts` and the relocated character browser cases still in `tests/e2e/about-character.spec.ts`.

# Offline character source inspection

## Current packed About character (2026-10-21)

The runtime keeps the original `public/frames/character-tracking/manifest.json` for pose IDs and clock mapping and loads images from `public/frames/character-tracking-packed/manifest.json`. It retains all 173 poses: neutral plus every source frame 20–191, including the blink. Older counts and runtime descriptions below are historical.

The packer reads the existing lossless 576×324 exports; it does not regenerate video or invent/synthesize poses. Pixels changing from neutral fit within a 177×217 rectangle. A two-pixel reference border expands the saved patch to `(191,34,181,221)`, and two duplicated edge texels isolate atlas cells. Four eight-column atlases hold 48, 48, 48, and 28 directional patches. The original neutral WebP is copied byte-for-byte as the shared base.

The selected encoding is WebP quality 95, method 6, with lossless alpha. Total base/atlas payload is **2,073,864 bytes**, compared with **9,203,340 bytes** before packing (77.5% reduction). Decoded asset pixels occupy **30,050,496 bytes** before canvas/browser overhead, compared with 129,143,808 bytes for full frames (76.7% reduction). The source-sized composition canvas adds 746,496 bytes; the visible canvas depends on CSS size and DPR. No full-frame image cache is reconstructed.

The base remains lossless. Patch RGB is lossy: this is not a byte-identical replacement for the original face pixels. All 172 reconstructions retain exact source alpha. Offline all-pose visible-pixel mean RGB error was about 0.95/255, and the browser comparison on representative cardinal/blink poses was about 0.74–0.76/255 within the head rectangle. Side-by-side reference/candidate views and light/dark page rendering were inspected without visible edge seams or face-detail loss at the intended size. Lossless packing is also supported and verifies every reconstructed RGBA pixel against the source; the measured lossless variant totals 5,549,992 bytes.

Reproduce into an empty staging directory:

```sh
.cache/character/venv/bin/python scripts/pack_character_tracking.py --output .cache/character/reproduction/packed-q95 --quality 95
.cache/character/venv/bin/python scripts/pack_character_tracking.py --output .cache/character/reproduction/packed-lossless --lossless
.cache/character/venv/bin/python -m unittest discover -s scripts/tests -p 'test_pack_character_tracking.py'
```

The script validates source inventory/dimensions, public asset paths, encoded transparency, and lossless pixel reconstruction before writing outputs. It refuses nonempty destinations. `manifest.json` records source-manifest hash linkage; `report.json` records asset hashes, transfer/decode budgets, and the content-derived asset version. Review regenerated candidates before copying their manifest/version directory into `public/frames/character-tracking-packed/`; retain originals for rollback.

The About server HTML preloads atlases only for `(any-pointer: fine) and (any-hover: hover) and (prefers-reduced-motion: no-preference)`. The controller decodes the center plus every atlas before enabling motion, then reconstructs only the selected pose. It clears and replaces the RGBA head rectangle at native integer coordinates before scaling one completed frame onto the visible canvas. There is no reduced-pose startup preview. Normal geometry, input, damping, neutral, reduced-motion, failure, unmount, and no-idle-loop behavior are retained. A required decode/draw failure leaves the neutral fallback.

Only content-hashed asset directory URLs receive `Cache-Control: public, max-age=31536000, immutable`. Mutable root manifests do not. No Blob service, framework upgrade, runtime MP4, Rive, or Three.js is used. Vercel production headers still require checking after an authorized deployment; the implementation has only been verified locally.

Matched local production measurements in Chromium 145, fresh contexts with browser cache explicitly disabled, 8 Mbps throughput / 40 ms latency, three runs:

| Metric | Before | Packed |
| --- | --- | --- |
| First tracking draw after navigation | 10.079–10.336 s | 2.586–2.618 s |
| Median first draw | 10.148 s | 2.609 s |
| Wait after center decode | 9.557–9.825 s | 1.791–1.828 s |
| Image decodes | 173 | 5 |
| Observed image requests with cache disabled | 174 | 6 |

The extra request is the SSR center fetched again by JavaScript when CDP disables caching; observed bytes were 9,254,304 versus 2,124,828. The real asset inventory is 173 versus 5. Atlas requests began around 49–53 ms after navigation in the packed runs. The benchmark is local production evidence, not a guarantee for every device/connection. Original frames and neutral remain intact for rollback.

Benchmark JSON, lossless candidates, and comparison sheets are under ignored `.cache/character/full-quality-loading/`. Browser test screenshots and interaction evidence are under `.cache/character/new-source/runtime/`.

## Historical full-frame export notes (2026-10-13)

The About page now imports `public/frames/character-tracking/manifest.json`. Earlier pipelines below are retained for reference. The current source is the supplied eight-second, 1920×1080, 24fps video, SHA-256 `064159f373878dd3c2dc69569acf124ce8805b5d2c76dfa32cadf5d95b1421bc`.

`tracking-poses.json` records visually reviewed orientation anchors and nine canonical poses. Intermediate coordinates interpolate those labels; they are not calibrated physical angles. Frames 134–142 are excluded because of a blink. The source provides a broad clockwise sweep and a neutral-to-upward lead-in, with sparse interior poses toward image-left. The exporter does not invent missing head orientations.

On 2026-10-13, face-crop review corrected understated pitch labels at source frames 16–40 and 88–96. Those poses already look strongly upward/downward. Earlier labels made nearest-pose selection jump from frame 191 to 36 near 1 o'clock and skip intermediate downward poses near 6 o'clock. The corrected coordinates and regenerated samples use these existing transitions. Regression checks cover both sectors, distance response, and the stationary body.

The complete tracking loop now retains every source frame from 20 through 191, except the reviewed blink at 134–142. The former 96-frame sampling step is removed: frames 89, 90, 185, and 186 are present. Frames 1–19's neutral-to-upward motion are trimmed; frame 0 remains solely as the neutral still and fixed body reference. Frame 20 is the closest opening head crop to frame 191 among the reviewed seam candidates. Loop boundaries are recorded in the annotations and exported manifest.

Rebuild into a fresh staging directory using the isolated environment and dependencies described below:

```sh
.cache/character/venv/bin/python scripts/prepare_character_tracking.py \
  --video '/Users/yongminkim/Downloads/Reference_video_generation_instr…_1080p_20261012213417.mp4' \
  --output .cache/character/reproduction/tracking \
  --diagnostics .cache/character/reproduction/tracking-diagnostics
.cache/character/venv/bin/python -m unittest discover -s scripts/tests -p 'test_prepare_character_tracking.py'
```

The exporter validates source provenance, removes the background, and composites the moving head/neck region over frame 0's stationary body using alpha-correct feathering. It produces 164 transparent, lossless 592×333 WebPs, a manifest, a contact sheet, and a hash/report inventory. The slightly smaller 16:9 export keeps the full sequence within the existing 128 MiB decoded-image budget (123.33 MiB, excluding the canvas). On-screen placement and size remain fixed. Review the contact sheet and themed browser rendering before replacing `public/frames/character-tracking`; nonempty export destinations are rejected.

Runtime maps cursor position to yaw/pitch around a cached face center, smooths each axis, and selects the nearest available source pose. Cursor distance affects selection and returning to center is smooth. Reduced motion and touch-only input retain the neutral pose. Full preloading, static fallback, offscreen/hidden pausing, DPR updates, and unmount cleanup remain supported. The video is an offline source, never requested during playback.

```sh
npm test -- tests/unit/components/cursor-tracking-character.test.tsx tests/unit/lib/character-pose.test.ts
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/about-character.spec.ts --workers=2
```

The MP4 is an immutable source asset, never a runtime animation. Run preprocessing with the isolated Python environment:

```sh
uv venv --python 3.12 .cache/character/venv
uv pip install --python .cache/character/venv/bin/python -r scripts/requirements-character.txt
.cache/character/venv/bin/python scripts/prepare_character.py inspect --source public/character.mp4 --output .cache/character/inspection --poses scripts/character/poses.json
.cache/character/venv/bin/python -m unittest discover -s scripts/tests -p 'test_inspect_character.py'
```

`inspect` sequentially decodes with OpenCV, releases capture even on failure, converts BGR to RGB, and records source SHA-256, reported/decoded counts, dimensions, FPS, nominal/decoded timestamps, duration, and background samples. It creates an overview every six source frames, detailed sheets for each pose window and final return, and native-resolution candidate PNGs every six frames plus frames 223–239. These inspection candidates and masks are cache artifacts, not promoted runtime images. The diagnostic command can overwrite inspection output; extraction must independently enforce immutable completed raw output.

`--poses` additionally creates `body-drift.json`, `body-differences.jpg`, and `face-reference.png`. It checks source SHA-256 and compares reviewed canonical frames with the final center at 480 CSS pixels wide. Grayscale template matching records shifts of fixed clothing regions; independent shoulder silhouette edges at rows 960/1000/1040 provide an additional geometric measurement. Difference images amplify absolute differences fourfold solely for inspection. They never become runtime assets. Landmark diagnostics apply specifically to the reviewed 1920×1080 source.

`poses.json` stores reviewed canonical and intermediate source indices. Yaw/pitch are estimates of apparent orientation in screen coordinates: left is negative yaw, up is negative pitch. They are not calibrated physical angles. Only metadata may be linearly interpolated between adjacent reviewed anchors. Exclude every index in inclusive `excludedRanges`; do not extrapolate or generate pixels. Retain canonical source frames while deduplicating. The input origin is the fixed final-center eye midpoint `(953,474)` = `(0.4963541667,0.4388888889)` in source coordinates.

The source includes all nine directions and final neutral eye contact (frame 239), but follows a perimeter sweep plus a single upper-left return toward center. Interior 2D coverage is sparse. Beginning frames have an open-mouth smile unlike the final neutral. Blink/eyelid transitions are conservatively excluded at 132–140, 162–169, and 190–196. Reviewed open-eyed poses still vary in smile shape and eye appearance with orientation.

Measured shoulder drift reaches 11.75 CSS pixels relative to final center, and lapel drift reaches 7.36 CSS pixels at 480 width. The source fails the original ≤1 CSS pixel body-stationarity gate. The user subsequently explicitly authorized tracking with this source body movement; this exception permits existing source pixels to move between poses. It never authorizes cursor-driven translation, rotation, scale, warping, blending, or synthesis. Preserve full 16:9 placement at fixed dimensions.

Background patches at eleven timestamps, on five sides/locations excluding character and bottom-right sparkle, have global median RGB `(240,240,239)` and sampled range `(237,236,236)` to `(244,243,243)`. Maximum sampled channel deviation is 4. The saved four-connected border region at this threshold is a diagnostic seed, not a finished matte; antialiasing, hair edges and unsampled field variation need visual review. The low-contrast animated sparkle at the bottom-right must be removed only in background pixels. Any remaining watermark or visible matte seams continue to block promotion.

Full measurements, current baseline failures, and reproduction outputs are recorded in `.superpowers/sdd/2026-10-06-about-cursor-tracking-character/task-1-report.md`. The cache is narrowly ignored at `/.cache/character/`.

## Native source extraction

The completed verified extraction lives at `.cache/character/raw/` and must not be overwritten. Task2 used this exact command:

```sh
.cache/character/venv/bin/python scripts/prepare_character.py extract --source public/character.mp4 --poses scripts/character/poses.json --output .cache/character/raw
```

For a new reproduction, choose fresh paths instead. All commands below using `.cache/character/reproduction/` are illustrative new-run paths, separate from the actual verified `raw/`, `clean/` and `export/` directories:

```sh
.cache/character/venv/bin/python scripts/prepare_character.py extract --source public/character.mp4 --poses scripts/character/poses.json --output .cache/character/reproduction/raw
```

This creates 192 original native1920×1080 PNGs, preserving source pixels and indices, plus immutable completed inventory/hash records. Nonempty output is rejected; a failed attempt also needs a fresh directory.

## Native PNG watermark cleanup

Cleanup uses the external [allenk/GeminiWatermarkTool v0.3.2](https://github.com/allenk/GeminiWatermarkTool/releases/tag/v0.3.2), MIT license, copyright (c) 2024 AllenK (Kwyshell). No upstream code or masks are vendored. The verified macOS universal archive lives only under `.cache/character/tools/`; executable path is `.cache/character/tools/GeminiWatermarkTool`. Its archive SHA-256 is `2c32078282b08587eef6c7a0c32dd4464dd234d0df3d9a03939b43388e5875e7`. `--version` reports `0.3.2`. The cache also holds the pinned upstream README and full license for provenance. No OS security controls were disabled.

```sh
mkdir -p .cache/character/tools
curl -fL https://github.com/allenk/GeminiWatermarkTool/releases/download/v0.3.2/GeminiWatermarkTool-macOS-Universal.zip -o .cache/character/tools/GeminiWatermarkTool-macOS-Universal.zip
shasum -a 256 .cache/character/tools/GeminiWatermarkTool-macOS-Universal.zip
unzip -l .cache/character/tools/GeminiWatermarkTool-macOS-Universal.zip
# Extract only after the SHA-256 above matches; archive contains GeminiWatermarkTool.
unzip .cache/character/tools/GeminiWatermarkTool-macOS-Universal.zip -d .cache/character/tools
chmod +x .cache/character/tools/GeminiWatermarkTool
.cache/character/tools/GeminiWatermarkTool --help
.cache/character/venv/bin/python scripts/prepare_character.py clean --input .cache/character/reproduction/raw --output .cache/character/reproduction/clean-unreviewed --tool .cache/character/tools/GeminiWatermarkTool --recipe video-snap-ns
.cache/character/venv/bin/python -m unittest discover -s scripts/tests -p 'test_*character.py'
```

Always use explicit `-i`/`-o`: positional mode overwrites input. `clean` requires an empty, separate output directory and original native PNGs matching their extraction hashes. It runs each file through `subprocess.run` without a shell, records logs/exit codes/commands/input and output hashes/dimensions, and stores amplified ROI differences. Exit 1 is a skip; exit 2 or other nonzero codes are failures; exit 0 must supply a decodable native-size PNG. Tool failures block inventory completeness; skips remain blocked unless explicitly reviewed as unmarked or repaired through the video recipe’s documented local stage. A truly unmarked skip may be copied losslessly only with an explicit reviewed filename in a JSON `reviewedUnmarked` list, bound to `rawInventorySha256`, passed through `--review`; errors never become reviewed skips. `reviewedUnmarked` authorizes a lossless copy only for the `auto` recipe. Every `video-snap-ns` output receives local repair, so even a reviewed-unmarked tool skip is recorded as `repaired-after-skip` and requires exact final-output `reviewedClean` hash approval before promotion. Extra raw inspection PNGs such as coverage heatmaps are not pose frames.

The `auto` recipe uses the tool's standard image detection and automatic legacy fallback. Three initial probes (center 239, right 78, down 126) all skipped. The source video logo is instead at approximately `(1704,865)`, size 72×72. `video-snap-ns` uses exactly `--fallback-region 1650,810,180,180 --snap --denoise ns`, with upstream default snap threshold 0.60, size 16–160, NS strength 85 and radius 10. These settings were reviewed on one probe before processing the set. The ROI `(1650,810)-(1830,990)` contains background only. Both the GWT output and final repaired output must have zero changed pixels outside it. Reverse-alpha alone leaves a diamond outline; the legacy profile produces a dark diamond. The tool’s documented deterministic NS cleanup reduces the compressed video residual, but all-frame review exposed faint diamonds on early poses and 36 snap-detection skips. After each GWT attempt, the video recipe therefore applies native OpenCV Navier–Stokes inpainting with radius 5 over the full verified background-only ROI (180×180). This deterministic background restoration follows the requested tool and precedes matte/resize/WebP processing. Actual GWT-produced PNGs are retained in `clean/tool-output/`; skipped attempts produce no pretend tool output. A skipped raw frame is used as the local repair input and recorded as `toolStatus: skipped`, exit 1, `status: repaired-after-skip`, never as unmarked/tool success. The all-frame native ROI range was RGB minimum `(238,237,233)`, maximum `(250,250,252)`; the entire region is far to the right of the character. No force processing or AI denoising is used, and no matte/resize/WebP step occurs before cleanup.

`clean/inventory.json` preserves source frame indices, yaw/pitch, anchors, timestamps, coverage and face reference. Its frame `sha256` identifies the clean PNG, while `cleaning.inputSha256` identifies the raw PNG; `toolOutputSha256` identifies the pre-repair output when one exists. The exact local residual method/radius/ROI is recorded per frame. `cleaning.complete` checks one-to-one output coverage and valid outcomes; `cleaning.promotionReady` additionally requires every frame's visual review. A JSON `reviewedClean` map of filename to final PNG SHA-256, together with `rawInventorySha256`, may be passed through `--review` only after inspecting the exact recipe's ROI at native/rendered size and the sequence for residual flicker. Numeric success alone never certifies visually removed watermarks. Review artifacts and actual outcomes are recorded in `task-3-report.md`.

## Manual review gate for reproduction

The first illustrative `clean-unreviewed` run above is pending visual review and cannot be exported. Inspect every one of its 192 exact final native PNGs: native watermark ROI, contrast-enhanced diagnostic ROI, rendered full-frame edges, and successive-frame sequence. Verify the repair stays inside the background-only ROI and that no watermark/remnant flickers. Tool exit status, hashes and numeric checks cannot autoapprove visual quality. An approval file must be written only after this manual all-output review.

Create `.cache/character/reproduction/review.json` with the following shape. Replace the illustrative strings with the SHA-256 of the actual reproduction raw `inventory.json` and each manually reviewed final PNG; include all192 filenames, not only these two examples. Compute hashes with `shasum -a 256`, but do not interpret hashing as approval.

```json
{
  "rawInventorySha256": "<SHA-256 of reproduction/raw/inventory.json>",
  "reviewedClean": {
    "frame-0024.png": "<SHA-256 of manually reviewed clean-unreviewed/frame-0024.png>",
    "frame-0239.png": "<SHA-256 of manually reviewed clean-unreviewed/frame-0239.png>"
  }
}
```

Then run the identical cleanup recipe into another fresh directory, binding that manual review through `--review`:

```sh
.cache/character/venv/bin/python scripts/prepare_character.py clean --input .cache/character/reproduction/raw --output .cache/character/reproduction/clean-reviewed --tool .cache/character/tools/GeminiWatermarkTool --recipe video-snap-ns --review .cache/character/reproduction/review.json
```

The deterministic rerun must match every manually reviewed final-output hash before its promotion gate is true. Changed outputs are not approved by the earlier review; inspect and review them again. Preserve both runs. The actual existing verified `.cache/character/clean/` approval was independently reviewed and recorded in Task3; no new review or batch rerun was performed while documenting this example.

The export gate additionally requires the independent final review record `cleaning.approval`; `clean --review` does not write that separate record. After verifying that every rerun PNG exactly matches the prior manual approval, a reviewer must explicitly record this approval in the fresh `clean-reviewed/inventory.json`. The existing verified cache already has its coordinator approval. The following record operation checks hash equality before recording the earlier human review; it does not perform or replace visual review:

```sh
.cache/character/venv/bin/python - <<'PYREVIEW'
import hashlib, json
from pathlib import Path
root = Path('.cache/character/reproduction')
review = json.loads((root / 'review.json').read_text())
inventory_path = root / 'clean-reviewed/inventory.json'
inventory = json.loads(inventory_path.read_text())
raw_hash = hashlib.sha256((root / 'raw/inventory.json').read_bytes()).hexdigest()
assert review['rawInventorySha256'] == raw_hash
assert inventory['cleaning']['promotionReady']
assert len(review['reviewedClean']) == len(inventory['frames']) == 192
for frame in inventory['frames']:
    actual = hashlib.sha256((root / 'clean-reviewed' / frame['file']).read_bytes()).hexdigest()
    assert review['reviewedClean'][frame['file']] == actual
    assert inventory['cleaning']['reviewedOutputHashes'][frame['file']] == actual
inventory['cleaning']['approval'] = {
    'reviewer': 'Manual all-output reviewer',
    'method': 'Native ROI, contrast ROI, full-frame edges and successive-frame visual review',
    'rawInventorySha256': raw_hash,
    'outputHashes': review['reviewedClean'],
}
inventory_path.write_text(json.dumps(inventory, indent=2) + '\n')
PYREVIEW
```

Run that record operation only after the stated human review, and use the actual reviewer identity. The assertions are provenance checks, not automatic visual approval. Export below passes the corresponding reproduction `--raw` explicitly; the source-matching inspection report from the initial inspect command is reused.

## Transparent WebP export

```sh
.cache/character/venv/bin/python scripts/prepare_character.py export --input .cache/character/reproduction/clean-reviewed --poses scripts/character/poses.json --output .cache/character/reproduction/export --raw .cache/character/reproduction/raw --inspection .cache/character/inspection/report.json --count 64 --width 960 --quality 90
.cache/character/venv/bin/python -m unittest discover -s scripts/tests
```

`export` requires a fresh staging directory and checks actual bytes of every clean/native raw PNG against their inventory hashes. Every clean byte hash must also match both `cleaning.reviewedOutputHashes` and final `cleaning.approval.outputHashes`. Both raw-inventory approval hashes must match the actual raw inventory. `promotionReady` alone never authorizes an export. Source MP4 SHA-256, pose metadata, native dimensions, timing and fixed face reference are verified. All 192 inputs are checked even when a smaller runtime set is selected.

Matting uses the measured RGB `(240,240,239)`, maximum channel tolerance 4, and four-connected border flood. Enclosed pale foreground is explicitly protected. The uniform eight-native-pixel boundary band estimates coverage using nearest solid interior color and subtracts sampled background contribution where possible; opaque interior RGB is unchanged. The first three-pixel-band trial left white jaw/hair/collar fringes on dark previews and was rejected. The final method changes background/partial coverage only, followed by one fixed full-frame 16:9 reduction. No cropping, geometric transforms, source-pose blending or synthesis occurs.

The chosen set has 64 distinct yaw/pitch coordinates at 960×540, WebP quality 90. All nine canonical labels retain their original reviewed poses; center uses frame 239, and redundant neutral frames 234–238 are removed. Farthest-point selection in the reviewed 2D coordinates preserves directional coverage. The 96-frame768×432 trial slightly improves sampling density (maximum distance from an original pose to a retained pose0.0556 vs 0.0833), but neither density fixes the perimeter source's radial gaps. Worst grid distance remains roughly 0.58. At 480 CSS pixels/DPR 2,960 source pixels avoid upsampling and show clearer facial details: face-crop mean absolute RGB error against the960 alpha reference is 1.78, versus 3.42 for 768 and 4.39 for 640 at quality 90.

64×960×540×4 = 132,710,400 bytes (126.5625 MiB) resident decoded pixels, near the 128 MiB decoded-image budget. The canvas at 480 CSS/DPR2 adds 1.978 MiB; four concurrent decode buffers may add 7.910 MiB, yielding a 136.45 MiB accounting estimate before browser/decoder overhead. This set is not lightweight. The 96×768×432 trial needs 121.5 MiB decoded pixels and remains below the 8 MiB transfer target; the sharper 64-frame960 set is preferred for the desktop face quality tradeoff. Runtime implementation must restrict decode concurrency to four and load only center for touch/reduced motion.

`manifest.json` uses the exact Task4 interface; every frame has one WebP, fixed normalized face center, original source index and reviewed/interpolated coordinate metadata. The nine canonical filenames are distinct, with no duplicate canonical encodes. Cache `export-report.json` binds individual WebP hashes, selected source/clean hashes, algorithm settings, dimensions, transfer and decoded budgets. Staging and rejected trials are retained. Source shoulder movement remains the explicit user exception; original radial pose gaps and selection jumps remain source limitations and must be disclosed by the runtime review.

Final chosen transfer is 2,594,444 bytes (2.474 MiB), including the manifest. The validated set is promoted at `public/frames/character/`; full staging remains `.cache/character/export/`. Independent coordinator hash/dimension and canonical theme review passed. Full commands, trial measurements and risks are recorded in `.superpowers/sdd/2026-10-06-about-cursor-tracking-character/task-4-report.md`.

## Browser verification and runtime limits

The shipped renderer is mounted on `/about`. Its wrapper and canvas retain fixed 16:9 bounds, use no transform/perspective, and draw one opaque real WebP per draw. Pointer input is relative to the fixed face center and preserves both axes and distance. All 64 frames decode before tracking starts; touch-only and reduced-motion startup decode only center. Missing canvas/observers or any required frame failure leave center available. Reduced motion toggled during tracking returns immediately to center.

```sh
.cache/character/venv/bin/python -m unittest discover -s scripts/tests
npm run test -- tests/unit/lib/character-pose.test.ts tests/unit/components/cursor-tracking-character.test.tsx tests/unit/pages/about-page-copy.test.tsx tests/unit/pages/about-page-tech-stack.test.tsx tests/unit/style/about-vertical-rhythm.test.ts tests/unit/style/about-tech-stack-three-line-layout.test.ts
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/about-character.spec.ts tests/e2e/about-page.spec.ts --project=chromium --workers=1
npx eslint components/cursor-tracking-character.tsx components/about-page-content.tsx lib/character-pose.ts tests/unit/lib/character-pose.test.ts tests/unit/components/cursor-tracking-character.test.tsx tests/e2e/about-character.spec.ts
npx tsc --noEmit --incremental false
npm run build
```

Recorded 2026-10-06 using local macOS headless Chromium 145, existing development server port 3000: 36 Python tests pass; 45 focused unit tests pass with one existing About tech-stack gap expectation failure; all nine character browser tests pass, with the existing first-visit About reveal test failing separately. ESLint and production build pass. Full TypeScript checking retains five existing diagnostics in `inner-pages-vertical-grid.spec.ts` and `projects-toggle-gap.spec.ts`; the new tests add none. The existing `/__animated/about` route remains 404 and is not claimed verified.

Artifacts are ignored under `.cache/character/task8/`: actual draw-source/alpha proof, six viewport widths × two theme screenshots, DPR2 screenshot, 22 chronological real-pointer sweep screenshots plus `sweep-contact-sheet.jpg`, a separate `real-pointer.webm`, and `profile.json`. Geometry preservation from Task7 is reused rather than redoing the baseline content comparisons. Tested widths are 1440, 1024, 820, 768, 390 and 320 CSS pixels; DPR1 and DPR2 canvas backing dimensions are checked independently. Largest character geometry is 480×270 CSS pixels, with 960×540 backing pixels at DPR2. Mobile follows the unchanged tech stack. Light/dark captures show no background rectangle or watermark; facial detail remains clear at the largest case.

A ten-second pointer sweep recorded 262 real mouse moves, 129 additional draws using 41 real poses, 64 startup decodes, and no additional tracked layout reads or React commits. The following one-second idle interval added no pose RAF callbacks or draws; offscreen and simulated document-hidden checks also stopped them. One pointer listener remains after navigating away/back during delayed preload. Runtime image resource bodies totaled 2,583,862 bytes; manifest-inclusive export remains 2,594,444 bytes. Decoded pixels remain 126.5625 MiB plus canvas/decode/browser overhead described above. The RAF callback timing is evidence for this local automated run only, not a universal 60 FPS or physical-device guarantee. Screenshots/probes add measurement overhead; physical touch hardware and other browser engines were not tested. Hybrid touch rejection and document visibility are browser event emulations.

Visual inspection of the actual pointer sequence shows single clean silhouettes without crossfade ghosting, while head orientation, smile/eye appearance and shoulder pixels change discretely. Deadzone and damping stabilize targeting, but missing radial poses still cause nearest-pose jumps, especially when crossing the sparse interior or reversing direction. The real source cannot support an “ultra-smooth” dense 2D animation or stationary body claim. Source body movement is the user's explicit accepted exception; CSS geometry stays stationary. No pose synthesis, warping, crossfade or non-nearest concealment is permitted. See `task-8-report.md` in the task workspace for complete commands, measured coordinates, evidence and remaining limits.

Final-review follow-up independently asserts both DPR2 axes: `.cache/character/task8/dpr2-proof.json` records480×270 CSS and960×540 backing at DPR2. The existing axes case also enforces zero computed transition durations on wrapper/image/canvas and one invariant draw destination tuple `[0,0,480,270]`. Only the affected axes and touch/DPR2 cases were rerun; both pass, focused ESLint passes, and standalone tsc retains the same five baseline errors. Source and device limitations above remain unchanged.

## Native atlas prototype

The separately authorized atlas prototype uses 72 real cells (8 rows × 9 columns), not a 9×9 grid. It preserves the original video namespace. Its source is the supplied 1672×941 RGB PNG, SHA-256 `319f67ac3070ec1f18f53b2e84de3c33bbe86a915d2a4da2dbd97d19d8db30ad`. `atlas-poses.json` binds reviewed integer cuts, visual ordinal yaw/pitch estimates, nine canonical names, and neutral r4c5. Coordinates are not measured physical angles; columns8/9 have similar orientation and up/down coverage is asymmetric.

```sh
PYTHONDONTWRITEBYTECODE=1 .cache/character/venv/bin/python scripts/prepare_character_atlas.py --source '/Users/yongminkim/Downloads/ChatGPT Image Oct 7, 2026, 12_06_21 AM.png' --poses scripts/character/atlas-poses.json --output public/frames/character-atlas --cache .cache/character/atlas-prototype/export
PYTHONDONTWRITEBYTECODE=1 .cache/character/venv/bin/python -m unittest discover -s scripts/tests
```

The command above describes the completed export. For reproduction choose fresh empty output and cache paths; existing directories are rejected. Source hash/dimensions are checked before writes. Cache `native/rNcN.png` retains untouched source-exact RGB crops, with write protection; `export-report.json` binds raw/encoded hashes, crop boxes, matting, face measurement and budgets. `contact-light.png`, `contact-dark.png` show all72 exported frames at native resolution; `axis-light-480.png` and `axis-dark-480.png` enlarge the neutral row and column to480×270 for inspection only.

Every 185–186×116–124 crop is placed at constant `(19,1)` on a224×126 native16:9 transparent canvas. No pose-specific scaling, centering, registration, stretch, warp, or resizing occurs. The final row's extra bottom background stays within that canvas and is matted; it never changes character placement. Crops retain source row geometry and real shoulder/head variation. Export is lossless WebP (`method=6`, `exact=True`), retaining encoded opaque interior RGB bytes and native alpha exactly. All nine canonical filenames retain the existing IDs; manifest source has `kind: atlas`, actual hash/dimensions/rows/columns, and each frame has sourceRow/sourceColumn/sourceBox. No video timing or invented source-frame indices are recorded.

The actual3×3 top-corner sample median is RGB `(234,235,234)`, corner range `(231,233,231)`–`(236,237,236)`. Background-only bright seam pixels elsewhere reach255; tolerance6 left isolated bright chips and was rejected. The final four-connected border matte uses tolerance24 and a2-native-pixel edge band. It preserves enclosed pale pixels and solid interior. All72 alpha masks have one connected character and no detached boundary islands. The legitimate r2c1 hair tip reaches the top crop boundary; it is preserved. No broad component deletion, AI cleanup, or video ROI repair occurs. `character_export.matte` accepts an optional edge band, keeping the old video's8-pixel default.

The allenk/GeminiWatermarkTool v0.3.2 stage is **reviewed-unmarked skip**, with `toolInvoked:false`: visual inspection found no visible watermark in the atlas or crops. No removal is claimed and no tool output is fabricated.

Neutral pupil midpoint is manually measured at approximately native `(91,55)` (±1px), becoming padded `(110,56)` and normalized faceCenter `(0.49107142857142855,0.4444444444444444)`. This fixed origin applies to every pose. Final72-frame transfer including manifest is994,171 bytes (0.948MiB); decoded images are8,128,512 bytes (7.752MiB). At480CSS/DPR2 the canvas adds2,073,600 bytes and four native decode buffers add451,584 bytes, totaling10,653,696 bytes (10.160MiB) before browser overhead. The native224-pixel canvas enlarges2.143× at480CSS and4.286× atDPR2. Soft detail, source identity/clothing differences, asymmetric poses, near-duplicate orientations and shoulder movement remain accepted **prototype** limitations, not production fidelity claims.

Atlas tests keep public manifest/provenance/canonical/dimension/alpha validation active in clean checkouts. Source-specific integration cases explicitly skip when the optional supplied Downloads PNG is absent; source-exact reconstruction additionally needs the ignored native cache. The verified local run includes all seven atlas cases without skips.

## Historical atlas runtime verification (2026-10-07)

At this historical checkpoint, `CursorTrackingCharacter` imported `public/frames/character-atlas/manifest.json`. The preceding video runtime measurements describe the retained video experiment; this prototype uses the atlas's72 frames and fixed padded face center. Renderer selection, deadzone, independent axis damping, four-worker predecode, fallback, pointer preferences, DPR sizing and lifecycle algorithm are unchanged. Types accept original video source-frame provenance or atlas source row/column/crop-box provenance.

```sh
npx vitest run tests/unit/components/cursor-tracking-character.test.tsx tests/unit/lib/character-pose.test.ts
PYTHONDONTWRITEBYTECODE=1 .cache/character/venv/bin/python -m unittest discover -s scripts/tests
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/about-character.spec.ts --workers=1
npx eslint components/cursor-tracking-character.tsx lib/character-pose.ts tests/unit/components/cursor-tracking-character.test.tsx tests/unit/lib/character-pose.test.ts tests/e2e/about-character.spec.ts
npm run build
```

Run browser proof before build when reusing a live development server. Verified locally:42 renderer/math tests,43 Python tests,10 Chromium character cases, focused lint and production build pass. Whole-repository lint retains9 unrelated errors in existing helper/cache CJS and `grid-overlay-toggle.tsx`; standalone TypeScript checking retains the existing `projects-toggle-gap.spec.ts:3` error.

Atlas runtime evidence lives under `.cache/character/atlas-prototype/runtime/`: `slow-axis-sweeps.json` records actual drawn source assets with source row/column/box; four slow sweep screenshots, twelve responsive screenshots (1440/1024/820/768/390/320, light/dark),21 chronological sweep screenshots, inspected `sweep-contact-sheet.jpg`, DPR2 proof and lifecycle profile remain available. Slow horizontal movement renders three intermediate left cells and two intermediate right cells before the furthest reachable pose; vertical movement renders two intermediate up cells and three intermediate down cells. The right card boundary reaches r4c8 rather than nearly identical r4c9 with the unchanged mapping. Thus the proof covers the usable interaction region, not every atlas cell at each viewport.

The ten-second real-pointer run made241 moves and139 additional draws using52 distinct source poses. All72 decodes completed at startup; tracked layout reads and React commits stayed unchanged during movement. One-second idle added no ticks or draws, and hidden/offscreen checks stopped work. DPR2 uses960×540 backing storage at480×270CSS without CSS transforms. Native224×126 assets remain visibly soft when enlarged; sharp backing storage cannot restore absent source detail. Desktop/tablet/mobile light/dark and chronological sweep inspection show single silhouettes, no background rectangle or visible watermark, and unchanged placement; discrete source pose steps and real shoulder/head variation remain visible. No blended/warped/synthesized pixels or runtime video are used. This is a movement prototype, not a production fidelity or universal frame-rate claim. Physical touch hardware and browsers other than local Chromium were not tested. Full results and limitations are recorded in `.superpowers/sdd/2026-10-07-character-atlas-prototype/task-2-report.md`.

## Circular reference video export

The active circular sequence uses the same approved source video and native cleaned PNG hash chain above. It is a separate export namespace; it does not alter the original video or atlas exports. Reproduce into a **fresh** directory:

```sh
PYTHONDONTWRITEBYTECODE=1 .cache/character/venv/bin/python scripts/prepare_character_circular.py --input .cache/character/clean --raw .cache/character/raw --poses scripts/character/poses.json --inspection .cache/character/inspection/report.json --output .cache/character/reproduction/circular --diagnostics .cache/character/reproduction/circular-diagnostics
PYTHONDONTWRITEBYTECODE=1 .cache/character/venv/bin/python -m unittest discover -s scripts/tests
```

The script verifies every existing approved clean/raw PNG and the original source before selecting 128 unique clockwise ring frames plus neutral frame239. It exports transparent640×360 WebPs at quality90 using the existing eight-native-pixel matte and one full-frame Lanczos reduction. No registration or synthesized pose pixels are used. The manifest preserves reviewed yaw/pitch metadata, fixed pupil reference, provenance and nine canonical IDs; runtime compass directions identify phase slots0,16,…112 rather than calibrated physical pose angles.

Sampling mirrors the experiment's eight sixteen-bin segments and `linspace(0,len(valid)-1,16,endpoint=False,dtype=int)` after approved-frame filtering. Reviewed blink exclusions remain132–140,162–169,190–196. The160–183 segment has exactly16 approved candidates: the experiment's formula would duplicate160 and omit183, so this segment deliberately uses every approved candidate in source order. Other segments retain the reference formula. These conservative exclusions also change sampled timing around blinks compared with the experiment's narrower exclusions133–139,162–168,191–195.

The closing segment follows208–221 then24–35, so the ring contains a real source timeline jump (selected220→24) and wraps selected33→36. Body/shoulder drift, facial expression changes, blink gaps, and the immediate neutral-to-perimeter switch remain properties of the source/selection. Circular direction uses cursor distance only for the center deadzone; this sequence does not provide calibrated radial intensity. Decoding129 images requires118,886,400 bytes (113.3789MiB), below the128MiB image budget; canvas DPR allocation remains separate. Four concurrent image decodes add3,686,400 bytes of temporary pixel storage. Source-dependent tests explicitly skip if optional approved local source/cache inputs are absent.

The diagnostics directory contains an export report with exact source/clean/raw/encoded hashes, sequence, transfer/memory budget and native matte statistics, all-frame light/dark contact sheets, enlarged watermark-region sheets, and closing-segment/wrap sheets. These outputs support visual review; hash checks do not substitute for reviewing the images. The exporter refuses every nonempty asset output, including partial failed exports.


## Historical circular runtime verification (2026-10-07)

`CursorTrackingCharacter` imports `character-circular/manifest.json`: 128 ring frames followed by CENTER. Pointer Events anywhere in the viewport use clockwise `atan2(dy,dx)+PI/2` around the cached, fixed face center. Distance only controls a circular deadzone: entry at `min(innerWidth,innerHeight)*0.12`, exit at 1.15 times entry. CENTER is immediate on entry or inactive input and retains the last angular state. Leaving CENTER draws the ring even when the initial UP angle is already settled. There is a discrete CENTER-to-ring switch, with no invented radial frames or crossfade.

Wrapped exponential angular damping uses `tau=-1/(60*ln(1-0.24))`, matching the experiment's 0.24 interpolation at 60Hz while preserving speed at 120Hz and on reversal. Angles select the nearest circular bin; old two-axis math helpers remain for retained offline manifests. Four workers fully decode all129 assets before pointer playback. Reduced motion/touch-only startup decodes CENTER only. The renderer draws changed bins only, stops settled/hidden/offscreen animation work, and retains existing canvas failure, SSR, cleanup, cached geometry and DPR behavior. CSS and About layout are unchanged.

Run the focused verification commands in the historical runtime section above; the same paths now exercise circular behavior. Circular browser artifacts are in `.cache/character/circular-reference/runtime`: `direction-proof.json`, `circular-orbit.json`, nine chronological orbit screenshots, twelve responsive light/dark screenshots, `inspection-sheet.jpg`, DPR2 proof and ten-second `profile.json`. The actual slow orbit draws all128 ring slots in order, and wrap/reversal sequences pass through127/0 without traveling through the opposite side. The ten-second run recorded293 pointer moves,490 additional draws,129 total decodes, unchanged6 measured layout reads and12 React commits; one-second idle, hidden and offscreen checks add no work. These are local Chromium observations, not universal frame-rate guarantees.

Visual inspection shows fixed placement, one silhouette, transparent backgrounds and no visible watermark, with improved detail versus the retained native atlas. Real shoulder/head/expression changes and discrete source transitions remain visible, including conservative blink gaps and the closing source timeline jump. Desktop/tablet/mobile light/dark and DPR2 were checked; physical touch hardware and other browsers were not tested. Focused55 unit cases,10 browser cases and scoped lint pass; Python47-case proof is reused from independently reviewed Task1 with no Python changes. Standalone `tsc --noEmit` still reports only the pre-existing `tests/e2e/projects-toggle-gap.spec.ts:3` String/page error. The intentionally missing-observer browser test also triggers an unrelated Next development-tools ResizeObserver exception while the character SSR fallback passes. Full Task2 results are in `.superpowers/sdd/2026-10-07-character-circular-reference/task-2-report.md`.
