# About Character Loading Refinement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:executing-plans` to implement this plan task by task. Execute inline; no delegation is required. Steps use checkboxes. This request produces a plan, not a deployment or implementation.

**Goal:** Preserve all 173 poses and the current visual quality while reducing avoidable rendering work, warming assets before About navigation, and retaining unaffected files in the browser cache after artwork updates.

**Architecture:** Extend the existing shared-base/four-atlas pipeline. Keep the native-sized composition canvas alive and replace only its changing rectangle. Give each image its own content-derived URL, and use React DOM's native preload API on About-link intent with a small generated asset list.

**Tech Stack:** Existing Next.js 16.1.6, React 19.2.3, Canvas 2D, Python/Pillow/NumPy, Vitest and Playwright. No additional runtime dependencies.

**Spec:** The user requirements and decisions are incorporated below. Prior implementation and measurements: [2026-10-21 plan](2026-10-21-about-character-progressive-loading.md) and `scripts/character/README.md`. This is a follow-up to that completed local implementation; it does not replace its completion record.

## Requirements and scope

- Center plus all source frames 20–191, including blink poses: 173 poses total. Enable tracking only after the complete set decodes. No 16-pose startup, synthesized intermediate poses, or resolution reduction.
- Preserve pose selection, damping, deadzone, placement, native dimensions, transparent edges and the static body. Keep a single visible canvas and one complete-pose draw to it.
- Keep current Q95 encoded bytes for this phase. Q95 head RGB is lossy; exact alpha and the lossless base do not make the entire animation lossless. Do not silently switch to a larger lossless pack or further reduce quality.
- Preserve reduced-motion/touch fallback, hovering pen input, keyboard navigation, hidden/offscreen suspension, no idle RAF, failure fallback, unmount cleanup and DPR behavior.
- Preserve `prefetch={false}` and existing navigation cookies. Asset warming must not prefetch a route or mark an About visit as seen.
- No unconditional download of About atlases on other pages. Pointer hover/focus expresses intent; browsers can still fetch assets that ultimately go unused.
- Original frames and previous packed files remain intact. Preserve unrelated workspace changes. No commits, pushes, deployments, paid services, or source-video regeneration in this plan.

## Evidence and boundaries

Previous local production Chromium measurements, 8 Mbps / 40 ms latency, three cold-cache runs:

| Metric | Original full frames | Current packed implementation |
| --- | ---: | ---: |
| Assets | 173 | 5 |
| Encoded image bytes | 9,203,340 | 2,073,864 |
| Decoded image estimate, before canvases/browser overhead | 129,143,808 | 30,050,496 |
| Median first tracking draw from navigation | 10.148 s | 2.609 s |

These are historical measurements, not results of this follow-up. A new matched baseline is necessary. At 8 Mbps the current image payload alone takes approximately 2.07 seconds to transfer at full throughput; no subsecond cold-direct-entry promise is made. The existing lossless pack is 5,549,992 bytes and has a different startup cost.

The About HTML already preloads the four atlases. Earlier atlas discovery on direct entry is therefore not a new feature here. Intent warming mainly benefits navigation from another page. Cache granularity mainly benefits return visits after artwork changes. Incremental composition mainly benefits runtime work, not download time.

Research references and limits:

- [Gaze Pong, Reddit, 2025-11-09](https://www.reddit.com/r/webdev/comments/1osctjr/): author reports 81 facial poses in an approximately 3 MB WebP sprite sheet; no before/after startup benchmark.
- [Kylan's X post, 2025-10-21](https://x.com/kylancodes/status/1980528164079300964) and [Face Looker](https://github.com/kylan02/face_looker): equivalent cursor-facing image-grid concept. Reducing poses/resolution is suggested there but conflicts with this scope.
- [React sequence discussion](https://www.reddit.com/r/reactjs/comments/1i1449m/) links to [Media.Monks' renderer](https://reindernijhoff.net/npm/fast-image-sequence/), which offers concurrency limits, workers, TAR and WebCodecs. These are alternatives, not proof of a speedup for our five-image pack.

## Files and ownership

| File | Responsibility/change |
| --- | --- |
| `scripts/pack_character_tracking.py` | Per-image URL hashes; generate a small preload inventory alongside the existing manifest/report |
| `scripts/tests/test_pack_character_tracking.py` | Cache invalidation isolation, deterministic output, existing alpha/pixel checks |
| `public/frames/character-tracking-packed/manifest.json` | Same schema and pose mapping, new per-file URLs |
| `public/frames/character-tracking-packed/preload.json` (new) | `{ "base": string, "atlases": string[] }` generated from the same manifest |
| `public/frames/character-tracking-packed/report.json` and new hash directories | Preserve bytes/quality; record content hashes |
| `components/cursor-tracking-character.tsx` | Incremental composition, retaining existing controller lifecycle |
| `components/site-header.tsx` | About-link intent preloads using the small inventory |
| `components/about-page-content.tsx` | Use generated preload inventory for existing media-gated HTML links |
| `tests/unit/components/cursor-tracking-character.test.tsx` | Initial paint, neutral restoration, body reuse and lifecycle |
| `tests/unit/components/site-header.test.tsx` | Intent handlers and unchanged navigation cookies |
| `tests/e2e/about-character.spec.ts` | Asset identity tracking, rendering equivalence and navigation/cache checks |
| `package.json`, `scripts/character/README.md` | One-command staged export and verified operating instructions |

`next.config.ts` already matches `/frames/character-tracking-packed/:version([a-f0-9]{20})/:asset`; reuse it. No header change is necessary when the directory becomes a per-file hash. Keep mutable root JSON outside the immutable rule.

## Task 1: Record the current packed baseline

**Files:** Read the current component/tests and `.cache/character/full-quality-loading/benchmark.cjs`; keep new experimental instrumentation/results under `.cache/character/loading-refinement/`.

- [ ] Snapshot the task-start versions of only the files this plan will change into the ignored evidence directory. This is the rollback source in a workspace with pre-existing edits.
- [ ] Run the current focused checks before editing; distinguish existing failures from regressions. The known About first-in-site animated-markup test failure is unrelated and must be rechecked, not silently fixed.
- [ ] Build and start a local production server on a free port. Adapt the existing benchmark's URL and artifact location; do not overwrite its historical JSON or stop user-owned servers.
- [ ] Use the same browser/version/viewport for paired runs. Record three runs per scenario: fresh direct `/about`; fresh home → immediate click; home → hover for 500 ms → click; home → keyboard focus for 500 ms → click; warm reload. Also test a no-About-intent home visit.
- [ ] Collect asset request start/end, encoded bytes, decode completion, first non-neutral draw, page errors, CPU long tasks, and frame intervals during the same ten-second pointer path. Record both navigation-relative and click-relative times. Do not subtract the prefetch period from total download cost.
- [ ] Use cache-disabled CDP only for matched historical direct-entry comparisons. Use a fresh context with caching enabled for intent/reload scenarios, otherwise preloading reuse is artificially disabled. Report the known duplicate-center CDP behavior separately from normal five-file inventory.
- [ ] Repeat the pointer path with Chromium 4× CPU throttling. Treat it as a diagnostic proxy, not evidence about physical low-end hardware.

**Deliverable:** Baseline JSON/traces and a table separating transfer, decode and drawing time. No arbitrary loader delays or guessed performance targets.

## Task 2: Isolate cache invalidation per image

**Interfaces:** Keep `pack(source_manifest: Path, output: Path, quality=95)` and manifest schema version 1. Emit additional `preload.json` with only base/atlas URLs. Keep `report.version` as the whole-pack fingerprint; it no longer names the directory containing every asset.

- [ ] Add and run this failing regression test in the existing `PackedCharacterTests` fixture. It changes pixels inside existing bounds so the shared patch geometry remains stable:

```python
def test_changing_a_directional_frame_keeps_the_base_url(self):
    first = pack(self.manifest_path, self.output, quality=None)
    pixels = self.originals['one'].copy()
    pixels[4, 6] = [200, 10, 90, 128]
    Image.fromarray(pixels).save(self.source / 'one.webp', lossless=True, exact=True)
    second = pack(self.manifest_path, self.root / 'changed', quality=None)
    self.assertEqual(first['base']['src'], second['base']['src'])
    self.assertNotEqual(first['atlases'][0]['src'], second['atlases'][0]['src'])
```

- [ ] Add a fixture with more than 48 directional frames. Change one frame within its original bounds and assert only its atlas URL changes. Assert unchanged pose IDs, rectangles and dimensions; bounds/group membership changes are allowed to invalidate multiple atlases.
- [ ] Replace pack-wide URL construction with per-blob hashing; keep the encoding and grouping identical:

```python
asset_hashes = {name: hashlib.sha256(data).hexdigest() for name, data in blobs.items()}
def asset_src(name):
    return f'/frames/character-tracking-packed/{asset_hashes[name][:20]}/{name}'
# base.src = asset_src('center.webp')
# atlas.src = asset_src(f"{atlas['id']}.webp")
for name, data in blobs.items():
    target = output / asset_hashes[name][:20] / name
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
preloads = {'base': result['base']['src'], 'atlases': [a['src'] for a in result['atlases']]}
(output / 'preload.json').write_text(json.dumps(preloads, indent=2) + '\n')
```

Keep all current source/path/dimension/alpha/reconstruction validations before publishing output. Keep the nonempty-output rejection. Each URL's hash must match that file's bytes.

- [ ] Regenerate Q95 into a fresh staging directory; confirm all five SHA-256 values match the current report and total bytes remain 2,073,864. Copy missing hash directories to public before updating root manifests. If a target already exists, compare its bytes and reject a mismatch; never overwrite immutable content with different bytes. Retain old directories.
- [ ] Fix browser-test asset filtering: `assetNamespace` currently assumes every image shares the base directory. Use an exact URL set from `[packed.base.src, ...packed.atlases.map(a => a.src)]` for expected assets and the root packed namespace to detect unexpected ones. Verify immutable headers for all five, not only the first atlas.
- [ ] Run Python packing tests and the existing five-asset browser test. Check a simulated artwork update with unchanged URLs reusing cache; the first migration itself changes existing URLs and can require one full download.

**Deliverable:** Changing one atlas does not invalidate the base and unrelated atlases. No claim of faster cold startup from this task.

## Task 3: Reuse the stationary body in the composition canvas

**Interfaces:** Keep `draw(id: string, force = false)`, `composedId` and the existing canvas lifetime. No new renderer class or frame cache.

- [ ] Add a failing component test for center → direction → different direction → center. After initialization, assert the original base is not drawn full-size again, while the directional patch and restored center patch use the proper source rectangles. Use existing `mount`, `step`, `decodeAll` and `pointer` helpers.
- [ ] Replace only the `if (composedId !== id)` composition block:

```ts
if (composedId !== id) {
  if (composedId === undefined) {
    sourceCtx.clearRect(0, 0, manifest.width, manifest.height);
    sourceCtx.drawImage(base, 0, 0);
  }
  if (composedId !== undefined || id !== center.id) {
    const { x, y, width, height } = packed.patch;
    sourceCtx.clearRect(x, y, width, height);
    if (entry && atlas) {
      sourceCtx.drawImage(atlas, entry.sx, entry.sy, width, height, x, y, width, height);
    } else {
      sourceCtx.drawImage(base, x, y, width, height, x, y, width, height);
    }
  }
  composedId = id;
}
```

- [ ] Keep the existing complete source-canvas → visible-canvas draw. Do not optimize the scaled visible canvas into a partial redraw: filtering at patch edges needs the complete pose. Keep error fallback and the native source canvas size unchanged; if its backing store is ever reset, reset `composedId` too.
- [ ] In Playwright, compare actual displayed frames against full recomposition from the same decoded packed images for every pose, including neutral returns, blink/seam frames and reverse order. Compare pixel buffers within the same browser; this is equivalence to current Q95 rendering, not to lossless originals. Retain source-artwork comparisons separately.
- [ ] Run component tests, all-sector orbit, DPR 1/2 and light/dark checks, delayed/failed atlas fallback and idle/hidden/unmount checks. Repeat the paired pointer profile; report actual timing and removed full-body draws, not an inferred FPS percentage.

**Deliverable:** One patch replacement and one final image draw per changed directional pose after initialization; no ghosting, changed body pixels, or extra retained image memory.

## Task 4: Warm images when the user intends to open About

**Interfaces:** `preload.json` from Task 2 supplies `{ base: string, atlases: string[] }`. Add a local `warmAboutCharacter(): void` function to `SiteHeader`; keep it inside the component so it can read `pathname`. Reuse React DOM `preload` rather than a custom global cache.

- [ ] Extend header tests to fail before implementation: a fine-hover pointer or keyboard focus on About requests the five URLs; initial render and other links request none; reduced-motion and touch-only contexts request none; hover/focus do not change transition cookies. Keep existing click/cookie tests.
- [ ] Implement using the installed React API and a narrowly scoped optional `saveData` check:

```ts
import { preload } from 'react-dom';
import characterPreloads from '@/public/frames/character-tracking-packed/preload.json';

function warmAboutCharacter() {
  if (pathname === '/about' || typeof window.matchMedia !== 'function') return;
  if (!window.matchMedia('(any-pointer: fine) and (any-hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (connection?.saveData) return;
  for (const href of [characterPreloads.base, ...characterPreloads.atlases]) {
    preload(href, { as: 'image', fetchPriority: 'low' });
  }
}
```

Attach `onFocus={warmAboutCharacter}` and `onPointerEnter` calling it only for mouse or hovering pen (`pointerType === 'pen' && buttons === 0`). Keep the About link's current `onClick` and `prefetch={false}`. React handles equivalent preload calls; avoid a permanent “loaded” boolean that mistakes a hint for download success.

- [ ] Switch `AboutPageContent` to `preload.json.atlases` for its existing server-rendered `<link>` elements. Retain the media condition. Do not make preload hints imply readiness; actual decoding and full-set validation stay in the character controller.
- [ ] Verify a no-intent home visit makes zero character requests. Hover/focus then navigation should reuse fetched files in a fresh cache-enabled context; repeated intent should not transfer duplicates. Test immediate click, incomplete hover download, aborted navigation and an atlas failure. The image fallback and page content must remain usable.
- [ ] Run header unit tests and production browser navigation measurements. Verify the global header bundle includes only the small URL inventory, not the 172-frame metadata; inspect emitted chunks if tree-shaking is uncertain.

**Deliverable:** The first About visit from another page can overlap image download with user intent time, without modifying routing/cookies or automatically downloading the pack for every visitor. Direct `/about` behavior retains its current HTML preload path.

## Task 5: Make artwork regeneration repeatable and verify the combined result

**Files:** `package.json`, `scripts/character/README.md`, relevant tests. Reuse the existing packer's validation/CLI; do not add a second publisher or a runtime generation service.

- [ ] Add an offline convenience command, with the existing Python environment activated:

```json
"character:pack": "python scripts/pack_character_tracking.py"
```

Document the complete workflow:

```sh
source .cache/character/venv/bin/activate
npm run character:pack -- --output .cache/character/reproduction/refinement-q95 --quality 95
python -m unittest discover -s scripts/tests -p 'test_pack_character_tracking.py'
```

The output directory must be fresh. One invocation generates and validates images, full manifest, preload inventory and report. Promotion follows the verified copy-before-manifest procedure in Task 2; do not invoke Python automatically on every Vercel build. Visual review remains required when artwork changes.

- [ ] Rerun the paired Task 1 scenarios against the combined implementation. Add warm-cache reload and single-atlas-update results. Report median/range rather than selecting a best run. If results are noisy, repeat only the affected comparison.
- [ ] Run focused verification:

```sh
.cache/character/venv/bin/python -m unittest discover -s scripts/tests -p 'test_pack_character_tracking.py'
npm run test -- tests/unit/components/cursor-tracking-character.test.tsx tests/unit/components/site-header.test.tsx tests/unit/lib/character-pose.test.ts tests/unit/lib/character-frame-regions.test.ts
npx eslint components/cursor-tracking-character.tsx components/site-header.tsx components/about-page-content.tsx tests/unit/components/cursor-tracking-character.test.tsx tests/unit/components/site-header.test.tsx tests/e2e/about-character.spec.ts
npx tsc --noEmit
npm run build
git diff --check
```

- [ ] Run `tests/e2e/about-character.spec.ts` against a local production server via `PLAYWRIGHT_BASE_URL`, excluding its three development-only overlay cases (`dev toggle|frame grid|map matches`). Run those three against a development server separately. Recheck `tests/e2e/about-page.spec.ts` and report the known navigation-reveal failure separately if it remains.
- [ ] For native behavior, verify navigation/preload and transparency in installed WebKit/Firefox browsers if available using temporary Playwright scripts; report unavailable engines as untested. Chromium CPU emulation is not a substitute.
- [ ] Update the README with actual results and unresolved tradeoffs. Keep deployed Vercel cache/header verification as a post-deployment check, not a claim based on local `next start`.

## Acceptance and decision gates

- Every pose remains available on the first tracking response; no missing-frame substitution.
- Same encoded bytes/quality and same rendered output as the current pack. Total production image payload remains 2,073,864 bytes for unchanged artwork.
- No full-body reconstruction after initialization; no sustained idle work or retained full-frame cache.
- No character downloads on a home visit without intent; warm navigation reuses exact URLs without normal duplicate image transfers.
- Unchanged image URLs survive a one-atlas content update. Patch-bound changes can legitimately affect multiple files.
- Cold-direct-entry timing does not materially regress in matched runs. Treat a repeatable >10% median slowdown as a regression to investigate, not statistical significance from only three runs. Intent-navigation timing is reported separately; there is no promised subsecond target.
- Quality decision remains explicit: Q95 is the current speed/appearance choice. Fully lossless is available but larger; this plan does not claim to remove its bandwidth tradeoff.
- Consider a worker only if traces demonstrate meaningful decode/main-thread blocking after these changes. Consider WebCodecs only as a separate measured prototype with transparency, complete-pose readiness, memory, reverse/random access and browser compatibility checks. Neither is an automatic next phase.
- Stop when these changes pass their evidence gates. Do not add Rive/Three.js, TAR extraction, global background loading, a service worker or a new asset service to chase hypothetical gains.

## Rollback

Restore this task's snapshotted component/header/manifest changes selectively, preserving unrelated work. Retained old content directories allow the original manifests to work again. Since the hash URL shape and existing header rule are reused, no infrastructure rollback is required. Revert intent warming or incremental composition independently if either fails its checks.
