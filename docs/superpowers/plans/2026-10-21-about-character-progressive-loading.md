# About Character Full-Quality First-Visit Implementation Plan

> **For agentic workers:** Use `superpowers:executing-plans` to implement this plan task by task. Execute inline unless the user requests delegation.

**Goal:** Deliver the complete 173-pose animation from the first interactive response, with a much smaller first-visit download and no reduced-pose preview.

**Architecture:** Store the unchanged center/body once and pack only the changing head/neck pixels for all 172 directional frames into four WebP atlases. Decode the complete optimized set before enabling tracking. Reconstruct the selected source frame in a source-sized offscreen canvas, then draw that single completed frame to the existing visible canvas.

**Tech Stack:** Existing Next.js 16.1.6, React 19, TypeScript, Canvas 2D, Python/Pillow/NumPy export tooling, Vitest, Playwright. No new browser dependencies or hosted services.

**Spec:** This document incorporates the user's correction: first visitors must get the complete motion, rather than begin with 16 poses. It replaces the earlier progressive-loading proposal entirely. The filename is retained so the existing review link remains valid. Implemented locally on 2026-10-21. The completion record below distinguishes completed checks from deployment-only verification.

## Global constraints

- Retain every current pose: center plus source frames 20–191, including all blink transitions. Do not decimate, synthesize, remap, or substitute poses.
- Preserve original clock angles, damping, neutral deadzone, dimensions, placement, transparency, fixed body pixels, and About page content.
- Keep the original lossless frames and source manifest intact as the visual reference and rollback source.
- Keep the stationary base lossless. Image quality 95/90 numbers below are experimental candidates, not approved visual equivalence; choose an encoding only after visual verification. If no compressed candidate preserves appearance, retain lossless packing and report its actual startup time.
- Enable motion only after center and every atlas decode successfully. While loading or on failure, show the center image and keep ordinary navigation/content usable. No partial-pose interaction.
- Preserve reduced-motion behavior, touch-only fallback, hovering pen input, DPR rendering, visibility suspension, no idle RAF, unsupported-browser fallback, and cleanup.
- Keep one visible image surface and one complete full-opacity pose per visible-canvas draw. Offscreen reconstruction is not a layered visual effect.
- Preserve unrelated changes. No staging, commits, framework upgrade, deployment, or paid storage provisioning is included in this planning request.

## Evidence and feasibility

Current assets: 173 lossless 576×324 WebPs, totaling 9,203,340 bytes. The current four-worker loader waits for every image before enabling tracking. In the earlier local cold-cache Chromium test at 8 Mbps and 40 ms latency, center decoded at 1.29 s and tracking began at 11.48 s.

An in-memory experiment on the actual exported images found that every pixel differing from center fits in the common rectangle `(x=193, y=36, width=177, height=217)`: approximately 20.6% of each original frame. These are measured bounds for today's asset set, not values to hard-code into a general exporter.

Four atlas candidates used an eight-column grid with up to 48 directional patches per atlas. The initial dimensions were 1416×1302 for the first three atlases and 1416×868 for the last. Measurements exclude the 50,964-byte center and small manifest:

| Candidate | Atlas bytes | Current verification |
| --- | ---: | --- |
| Lossless WebP, method 4 | 5,653,966 | In-memory encoding only |
| WebP quality 95, method 6, full alpha quality | 1,975,922 | Lossy; visual comparison required |
| WebP quality 90, method 6, full alpha quality | 1,539,458 | Lossy; visual comparison required |
| WebP quality 85, method 6, full alpha quality | 1,289,534 | Lower-priority candidate; visual comparison required |

These experiments changed no production assets and did not measure browser decode/render performance. Atlas size reduction comes from storing a shared base, cropping repeated pixels, and potentially changing encoding quality; packing alone is not the explanation.

With the initial lossless geometry, decoded atlas/base pixels require roughly 27.8 MB before canvas and browser overhead, versus roughly 129.1 MB for the current full-frame sequence. Reconstruct only the selected pose; do not recreate and cache 173 full-frame images at runtime.

Even a fully cached Vercel edge must transfer assets to a first-time visitor. A 2 MB payload takes about two seconds at 8 Mbps before other overhead. The plan can preserve full motion quality and substantially reduce waiting, but it cannot promise instant interaction on every connection.

## Decisions

1. **Replace repeated frame content with a shared base and packed patches.** This attacks transfer, decode count, and memory while retaining every pose.
2. **Compare high-quality WebP candidates against lossless.** Start the review with quality 95 and the lossless reference. Choose the smallest candidate that passes the stated appearance checks; use lossless if the candidate has visible differences. Quality numbers alone are not proof.
3. **Discover critical assets from the About server-rendered HTML.** Preload the small atlas set only for fine, hovering input with no reduced-motion preference. Do not add About-only image preloads to the global root layout.
4. **Keep the current full-clock selector and renderer controller.** No Rive/Three.js migration, runtime video seeking, service worker, Blob storage, or framework upgrade is needed.

## File ownership

| File | Responsibility |
| --- | --- |
| `scripts/pack_character_tracking.py` (new) | Pack the existing lossless frame exports without regenerating the video source |
| `scripts/tests/test_pack_character_tracking.py` (new) | Bounds, exact lossless reconstruction, atlas inventory, deterministic output, invalid-input rejection |
| `public/frames/character-tracking-packed/manifest.json` (new) | Importable base/atlas metadata and frame-ID source rectangles |
| `public/frames/character-tracking-packed/<content-hash>/` (new) | Immutable center and four generated atlas assets |
| `components/cursor-tracking-character.tsx` | Decode packed assets, reconstruct selected frames, retain full-set readiness and lifecycle handling |
| `components/about-page-content.tsx` | About-only, preference-gated preload discovery |
| `next.config.ts` | Long-lived immutable headers restricted to versioned packed assets |
| `tests/unit/components/cursor-tracking-character.test.tsx` | Packed decoding, reconstruction calls, complete readiness, fallback/lifecycle tests |
| `tests/e2e/about-character.spec.ts` | Complete pose coverage, browser visual proof, cold-start timing, network/headers |
| `scripts/character/README.md` | Document the active packed runtime and reproducible packing command |

Keep `lib/character-pose.ts`, the original pose manifest, and developer frame-map geometry unchanged. Original pose IDs and source indices remain the authority for selection and labels; the packed manifest only locates their rendered pixels.

## Packed asset contract

The generated manifest has this shape; actual paths and hashes are computed from encoded output:

```ts
type PackedCharacterManifest = {
  schemaVersion: 1;
  sourceManifestSha256: string;
  width: number;
  height: number;
  base: { src: string; width: number; height: number };
  patch: { x: number; y: number; width: number; height: number };
  atlases: { id: string; src: string; width: number; height: number }[];
  frames: { id: string; atlasId: string; sx: number; sy: number }[];
};
```

Every original directional ID has exactly one entry. The center uses only the base. Source/destination patch dimensions are the shared patch width/height. Add a small duplicated-edge gutter if browser tests reveal sampling bleed; if used, source rectangles point inside the gutter and exported byte/memory reports include it. Never sample neighboring cells when drawing.

Hash the encoded base/atlas inventory to derive the output directory. Keep the importable manifest outside that directory so new deployments can point to a new immutable asset version. Never overwrite a content-hashed directory with different bytes or mark the mutable root manifest immutable.

## Task 1: Capture baseline and build a lossless packer

**Files:** New packer and Python tests; generated candidates under ignored `.cache/character/full-quality-loading/` until encoding review is complete.

- [ ] Before runtime edits, record a cold-cache production baseline under 8 Mbps / 40 ms latency: navigation, center decode, complete decode, first valid tracking draw, requests/bytes, errors, and browser version. Use a free port; if a pre-existing build issue prevents production measurements, use the same development mode before/after and report the limitation.
- [ ] Add failing tests for a tiny synthetic sequence in which only a small RGBA rectangle changes. Confirm packing rejects inconsistent dimensions, missing/duplicate frame IDs, invalid source paths, and a nonempty output destination.
- [ ] Implement the packer using the existing isolated Python environment. Load original manifest frames; compute the union of all RGBA differences from center; crop that shared rectangle from every directional frame. Use direct RGBA paste, not alpha-over paste, when placing cells in an atlas.
- [ ] Encode center losslessly and patches into four atlases of at most 48 poses each, retaining manifest order and all IDs. Derive grid dimensions and source rectangles deterministically.
- [ ] For the lossless candidate, decode each atlas and verify all 172 reconstructions are byte-for-byte identical to their original RGBA frame arrays:

```python
reconstructed = reference.copy()
reconstructed[y:y+h, x:x+w] = decoded_atlas[sy:sy+h, sx:sx+w]
assert np.array_equal(reconstructed, original_frame)
```

- [ ] Add real-inventory tests asserting center plus every source frame 20–191 remains present exactly once. Generate hashes, byte counts, decoded-pixel estimates, and reconstructed frame/contact-sheet diagnostics.
- [ ] Run `.cache/character/venv/bin/python -m unittest discover -s scripts/tests -p 'test_pack_character_tracking.py'` and confirm the focused tests pass.

**Deliverable:** A reproducible lossless representation preserving all original pose pixels, with smaller memory and fewer image requests. Do not integrate a visually unreviewed lossy candidate yet.

## Task 2: Select encoding using all-pose visual comparisons

**Files:** Packer/tests as needed; candidate diagnostics in the ignored directory; selected generated packed assets and manifest.

- [ ] Export lossless and quality-95 WebP candidates; compare quality 90 only if quality 95 passes and a further size reduction is useful. Preserve lossless alpha and the stationary base. Record actual encoded sizes; do not assume the exploratory totals will match the finalized gutter/layout recipe.
- [ ] Reconstruct every candidate frame and generate side-by-side and difference views over both light and dark backgrounds. Inspect face detail, eyes, hair/texture, transparency edges, and the rectangle seam at normal display size and DPR 2. Check the full turn, blink transition, and UP loop seam in motion.
- [ ] Verify the region outside the patch remains identical to center for every pose. Measure patch RGB error and alpha differences, but do not treat a single similarity score as a replacement for visual review.
- [ ] Select the smallest candidate with no visible degradation at intended display sizes. If the comparison exposes visible compression, select lossless; report the larger payload rather than dropping poses or silently accepting worse artwork. Present any material visual-quality tradeoff before choosing a visibly different result.
- [ ] Publish only the selected version into the new local packed namespace; keep originals untouched. Save the exact packing command/encoding recipe in the README and report inventory.

**Deliverable:** One complete, visually verified 173-pose asset representation. Roughly 2 MB is a candidate budget, not an established result or a reason to accept visible degradation.

## Task 3: Render complete frames from the packed assets

**Files:** Character component and its unit tests.

- [ ] Update the mocked image harness to identify decoded assets by URL. Add failing tests proving tracking stays centered until all four atlases and base decode; once ready, every original frame ID is selectable without another image request. Retain failure, reduced-motion, touch, geometry, visibility, and unmount checks.
- [ ] Import the packed manifest alongside the existing pose manifest. Use maps keyed by original frame IDs and atlas IDs. Decode the base and all atlases, using the existing maximum of four workers. Validate dimensions and complete frame inventory before enabling response.
- [ ] Create one detached HTML canvas at source dimensions for reconstruction; no worker or `OffscreenCanvas` API requirement. For a changed selected pose, clear it, draw the lossless base, then replace the common patch rectangle with the chosen atlas cell at native integer coordinates:

```ts
sourceCtx.clearRect(0, 0, width, height);
sourceCtx.drawImage(baseImage, 0, 0);
if (frame.id !== center.id) {
  sourceCtx.clearRect(patch.x, patch.y, patch.width, patch.height);
  sourceCtx.drawImage(atlasImage,
    entry.sx, entry.sy, patch.width, patch.height,
    patch.x, patch.y, patch.width, patch.height);
}
```

Clearing before replacing the patch is mandatory: transparent pixels must replace old pixels, not blend over a face from the base. Reconstruct at native dimensions and only then scale the completed frame to the visible canvas, preserving the existing DPR/contain geometry.
- [ ] Draw the source canvas once at full opacity to the visible canvas. Reuse the reconstructed frame for geometry-only redraws. Keep original frame IDs/labels, full clock sectors, selected-frame deduplication, damping, and idle behavior.
- [ ] Retain center on any required atlas failure. Do not enable a partial-pose substitute. Preserve terminal canvas failure and ignore pending decode completions after cleanup.
- [ ] Run the focused component, pose, and frame-region unit suites. Add tests that patch replacement uses clear-before-draw and has the correct native source/destination rectangle; preserve behavioral tests rather than asserting unrelated implementation details.

**Deliverable:** Full pose density from the first interactive response, with no runtime full-frame cache expansion and no change to the selected poses.

## Task 4: Start loading earlier and configure safe caching

**Files:** About server component, `next.config.ts`, E2E network assertions.

- [ ] Add atlas image preload links in the shared About server-rendered content. Use the media condition `(any-pointer: fine) and (any-hover: hover) and (prefers-reduced-motion: no-preference)`. Keep the center eagerly discoverable with intrinsic dimensions. Reuse exact manifest URLs so preload and `Image.decode()` share requests.
- [ ] Check both direct `/about` entry and navigation to `/__animated/about`: every required atlas should begin fetching before the character effect would otherwise discover it. Preloading must not make unrelated routes or touch/reduced-motion visitors fetch directional assets.
- [ ] Add `Cache-Control: public, max-age=31536000, immutable` only for the generated content-hashed packed directory paths. Keep the mutable manifest outside that rule. On the Vercel deployment, inspect actual headers and response bytes; local configuration alone is not production evidence.
- [ ] Assert one request per asset URL in the successful cold-load path and verify repeat visits reuse fresh browser cache. Treat cache wins as repeat-visit benefits, not the explanation for cold-start improvements.

**Deliverable:** Early first-visit discovery and safe versioned delivery, without extra services or reliance on a visitor having cached assets.

## Task 5: Prove visual fidelity and cold-start improvement

**Files:** Existing E2E suite; ignored benchmark/visual artifacts.

- [ ] Adapt canvas probes: the visible canvas now draws a composed canvas rather than an image with `.src`. Use the existing displayed-frame label for selected identity, atlas source rectangles for draw verification, and rendered pixel checks for appearance. Do not add production-only test instrumentation.
- [ ] Delay one atlas and confirm center remains visible; release it and verify the latest stored pointer selects the correct full-quality pose. Fail an atlas in a separate test and confirm stable center/content/navigation. Keep remount cleanup coverage.
- [ ] On the first pointer orbit after readiness, test all 172 directional sector centers plus neutral. Compare IDs with the original manifest and assert no additional frame downloads. Verify reverse turns, UP wraparound, stationary body, neutral return, and no idle RAF.
- [ ] Compare packed rendering with original frames in the browser at DPR 1 and 2 and both themes, including the patch edge and transparent hair pixels. Lossless reconstruction must pass the offline exact comparison; investigate browser rounding or sampling differences before claiming equivalent rendering.
- [ ] Repeat the matched cold-cache measurement from Task 1. Record full-set readiness, first response, payload, decode duration, memory estimate, and page errors. Target complete readiness within 3 seconds after center decode at 8 Mbps / 40 ms for a visually accepted approximately-2-MB candidate. If lossless is selected or the target is missed, report the measured result and bottleneck; do not claim zero-delay loading.
- [ ] Run focused Python, unit, browser, lint, type, and production-build checks:

```sh
.cache/character/venv/bin/python -m unittest discover -s scripts/tests -p 'test_pack_character_tracking.py'
npm run test -- tests/unit/components/cursor-tracking-character.test.tsx tests/unit/lib/character-pose.test.ts tests/unit/lib/character-frame-regions.test.ts
npx playwright test tests/e2e/about-character.spec.ts tests/e2e/about-page.spec.ts --project=chromium --workers=1
npx eslint components/cursor-tracking-character.tsx components/about-page-content.tsx next.config.ts tests/unit/components/cursor-tracking-character.test.tsx tests/e2e/about-character.spec.ts
npx tsc --noEmit
npm run build
git diff --check
```

The browser config starts port 4100 in development unless `PLAYWRIGHT_BASE_URL` is supplied. Use a free production-server port and that variable for timing. Keep unrelated pre-existing failures separate. A preview deployment/header check is part of delivery validation only when deployment is authorized; creating this plan does not publish anything.

**Deliverable:** A complete pose set from the first response, visual comparison evidence, and a measured first-visit improvement at stated conditions.

## Completion criteria and rollback

- [ ] All 173 original poses remain available from the first interactive response; no coarse startup preview or pose substitutions.
- [ ] Chosen encoding passes visual comparison, including transparent edges, fixed body, both themes, DPR 2, and full-turn motion.
- [ ] The successful request path transfers only the selected center/atlas set; it does not also download the original 173 frames.
- [ ] No retained cache of 173 reconstructed full-size images; source canvas and decoded atlas memory are measured separately.
- [ ] Reduced-motion, touch fallback, no-idle work, lifecycle cleanup, failure handling, and both About routes pass their checks.
- [ ] Before/after numbers distinguish cold browser, edge cache, warm browser, and server mode. State any device/browser not checked.

Original assets remain intact. Roll back by reverting the packed-runtime/preload/header integration and returning the component to its original frame-loading path. No database migration, storage service, or irreversible asset replacement is involved.


## Local implementation result (2026-10-21)

- Completed Tasks 1–5 locally: reproducible packer and tests, quality-95 asset review, packed renderer, preference-gated HTML preloads, immutable asset headers, and browser/network verification.
- Preserved all 173 poses. Selected payload is 2,073,864 bytes; original is 9,203,340 bytes. Source/base and alpha preservation were checked; head RGB uses quality-95 lossy WebP and was compared visually and numerically.
- Matched production cold-cache median first draw improved from 10.148 s to 2.609 s at 8 Mbps / 40 ms latency. Five decoded assets replace 173. Cache-disabled CDP measurements fetch center twice in both versions; normal first visits fetch only the five packed assets, and reloads transfer zero image bytes.
- Focused verification: 75 Vitest cases and 4 Python cases passed; every character browser case passed in its applicable environment (13 in production plus 3 development-only overlay cases). Typecheck, scoped ESLint, production build, and whitespace checks passed.
- Compared DPR 1/2 and light/dark rendering. All-sector first-orbit selection, source seam/blink poses, fixed-body checks, delayed/failed atlas fallback, reduced motion, touch fallback, no-idle work, and cleanup passed.
- The separate About first-in-site page-reveal test fails for the untouched navigation/rewrite behavior as well as the modified page. It is outside the image loader change; the character heading/content test passes.
- Vercel deployment and deployed-header checks remain unperformed because this task did not authorize publishing. Local production headers and warm-browser cache reuse are verified. Original lossless frames remain intact; no commits or deployments were made.

Reproduction details and before/after measurement tables are in `scripts/character/README.md`. Raw measurement and visual artifacts remain under ignored `.cache/character/full-quality-loading/` and `.cache/character/new-source/runtime/`.
