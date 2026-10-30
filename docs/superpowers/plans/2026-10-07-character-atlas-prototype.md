# Character atlas movement prototype

User approved using the supplied atlas despite soft detail and source shoulder movement. The inspected image has 9 columns and 8 rows, not 81 poses. Reuse the existing one-frame canvas interaction and existing About Me integration.

## Global constraints

- Work in the current feature branch; preserve unrelated dirty changes. No staging, commits, child agents, publishing, or layout changes.
- Keep original video assets intact. Use a separate `/frames/character-atlas/` namespace.
- Render exactly one source pose at full opacity. No crossfade, image warping, synthesized poses, cursor-driven DOM transforms, or runtime video.
- Preserve reduced-motion, touch fallback, predecode, deadzone, independent yaw/pitch damping, DPR handling, and lifecycle cleanup.
- Source: `/Users/yongminkim/Downloads/ChatGPT Image Oct 7, 2026, 12_06_21 AM.png`; SHA256 `319f67ac3070ec1f18f53b2e84de3c33bbe86a915d2a4da2dbd97d19d8db30ad`.
- Inspection and raw crops: `.cache/character/atlas-inspection/`. Native resolution and body variation are accepted prototype limitations, not production quality claims.

## Task 1: Extract and verify atlas assets

Create `scripts/prepare_character_atlas.py`, focused annotation data in `scripts/character/atlas-poses.json`, focused Python tests, and 72 WebPs plus manifest in `public/frames/character-atlas/`.

- [x] Verify source hash and dimensions (1672×941), and use reviewed cuts: x `[0,186,372,557,743,929,1115,1300,1486,1672]`; y `[0,118,234,350,467,584,701,817,941]`.
- [x] Preserve source-exact native crops in cache. Place all frames at a constant position on one common native-resolution 16:9 padded canvas, without per-pose scale, stretch, registration, or warping. Account for final row's extra bottom background.
- [x] Reuse `character_export.matte`, optionally extending its edge-band parameter with default8 for old video compatibility; use an appropriate 1–2 pixel band for native atlas. Sample actual background. Preserve opaque interior pixels.
- [x] Record watermark review honestly: this atlas has no visible watermark. Document allenk/GeminiWatermarkTool stage as reviewed-unmarked skip; do not claim watermark removal or apply old video ROI repairs.
- [x] Use qualitative yaw by column `[-1,-0.8,-0.45,-0.15,0,0.2,0.55,0.8,0.85]` and pitch by row `[-0.65,-0.4,-0.2,0,0.2,0.45,0.75,1]`. Mark coordinates as visual estimates, not physical angles.
- [x] Canonical CENTER=r4c5. Preserve all nine canonical IDs and frame src/yaw/pitch interface. Manifest source must honestly have `kind: atlas`, original image dimensions/hash/rows/columns; per-frame sourceRow/sourceColumn/sourceBox. No fake fps/frameCount/sourceFrame.
- [x] Measure neutral face center on the padded canvas; report recipe and budgets. Generate light/dark contact sheets for all frames and axis diagnostics under `.cache/character/atlas-prototype/`.
- [x] Verify extraction pixels, no neighboring character leakage, common dimensions, matte interior preservation, provenance and count/canonical coverage with meaningful Python tests. Run old matte tests for compatibility. Document repeatable CLI in existing character README.

## Task 2: Reuse renderer and prove movement

After Task1 assets pass review, change active manifest import in `components/cursor-tracking-character.tsx`; adapt `lib/character-pose.ts` provenance types only as necessary for video/atlas. Update existing unit and browser tests to derive asset namespace, dimensions and frame count from active manifest.

- [x] Keep About layout and runtime algorithm intact; no new UI, toggle, abstraction or dependency.
- [x] Preserve all meaningful lifecycle regression tests. Add slow horizontal and vertical sweeps proving multiple actual intermediate atlas images between center and extremes; selection metadata must reflect rendered source assets.
- [x] Browser proof: correct face center, single-frame opacity1, stationary DOM bounds, no MP4 requests/seeking, static touch/reduced-motion, DPR crisp backing canvas, preload completion, no idle/offscreen loop.
- [x] Save atlas-specific sweep evidence and desktop/tablet/mobile light/dark screenshots under `.cache/character/atlas-prototype/`; inspect rendered visuals before declaring completion.
- [x] Run focused renderer/math unit tests, atlas/Python tests, character browser tests and lint/build as sufficient proof. Record unrelated failures without changing unrelated files.

## Completion

Review each task for specification compliance and quality, then review the scoped final prototype. Leave changes uncommitted and retain evidence. Report movement improvement separately from accepted source fidelity limitations.

Verified complete 2026-10-07:43 Python,42 unit,10 browser tests, focused lint and production build pass. Independent asset/runtime reviews pass; all changes remain uncommitted. Existing unrelated repo-wide lint and standalone TypeScript failures persist. Evidence: `.cache/character/atlas-prototype/` and scoped task ledger.
