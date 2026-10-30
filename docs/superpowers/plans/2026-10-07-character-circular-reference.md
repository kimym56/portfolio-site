# Experiment circular character implementation

Goal: replace active atlas/2D nearest-pose tracking with the requested `/Users/yongminkim/Development/Experiments/cursor tracker test` approach:128 clockwise video-frame bins, shortest-path angular damping, immediate canonical CENTER deadzone. User's explicit request to use this approach supersedes the earlier two-axis tracking requirement. Preserve the About layout, existing accessibility/lifecycle, and source-body-movement approval.

## Global constraints

- Existing shared feature branch; no staging/commits/child agents or unrelated dirty-tree edits. Do not modify the reference project or original assets.
- One predecoded transparent real image per canvas draw, alpha1; no blend/warp/container transforms/runtime MP4. Keep canvas/component stationary and16:9.
- Use the same verified source video SHA256 `0fd062f25fcf13ec48f97786e434df1100c0649a1c87623b6ff8349ffee4511e`; reuse previously watermark-cleaned approved PNGs in `.cache/character/clean` and raw `.cache/character/raw`, annotations `scripts/character/poses.json`, inspection `.cache/character/inspection/report.json`. Verify original approval hashes before export; do not relabel historical GWT skips as removals.
- Keep static reduced-motion/touch fallback, four-worker full predecode, canvas/DPR/error/observer/unmount/idle/offscreen safeguards. No experiment hero/debug/progress/pill/telemetry UI or new dependency.

## Task 1: Export a circular video frame sequence

- [x] Add focused circular export alongside existing offline pipeline, e.g. `scripts/prepare_character_circular.py`; reuse `character_export.verify_inputs`, `matte`, `sha`. New assets `public/frames/character-circular/`; preserve atlas and original video namespaces.
- [x] Mirror reference eight16-bin segments:source ranges `[36,60)`, `[60,80)`, `[80,100)`, `[100,124)`, `[124,160)`, `[160,184)`, `[184,208)`; closing segment source208..221 followed by24..35. Sample16 entries per segment using reference linspace(endpoint=False,dtype=int), filtering unavailable/reviewed excluded frames first. When exactly16 approved entries remain, use all16 in order to prevent linspace duplicating the first entry. Preserve conservative reviewed exclusions132..140,162..169,190..196 rather than reference's narrower blink boundaries. All128 ring entries must be unique approved source frames. CENTER239 separately.
- [x] Common640×360 export, WebP quality90, native8px matte using sampled background; one fixed full-frame reduction, no registration. Decoded129 frames=113.38MiB approximately, below prior128MiB target. Source detail still exceeds native atlas; DPR backing remains independent.
- [x] Manifest:width,height,source actual video hash/dimensions/fps/frameCount,faceCenter existing reviewed pupil reference,sampledBackgroundRgb,`trackingModel:"circular"`, `ringFrameCount:128`, canonical nine names, frames array128 ring entries in slot order followed byCENTER. Each frame{id,src,sourceFrame,yaw,pitch,ringIndex}; yaw/pitch preserve original reviewed metadata, not runtime selection; center ringIndex=null,id=center,src=center.webp. Ring file namesframe_000.webp…frame_127.webp,IDs frame-000…frame-127. Canonical compass IDs reference slots0,16,32,48,64,80,96,112; these are phase bins rather than calibrated physical angles.
- [x] Verify staging/encoded dimensions/hash/source/canonical/count/provenance, no nonempty overwrite, native pixels preserved except matte and uniform reduction. Focused meaningful exporter tests and old Python tests; source-dependent tests skip explicitly when optional local inputs absent.
- [x] Save all-frame light/dark contact sheets and report/budgets under `.cache/character/circular-reference/`; inspect wrap sequence and watermark region. Append repeatable CLI/documentation and source limitations to character README. Report reference timeline differences honestly.

## Task 2: Adapt existing renderer to circular behavior and prove it

- [x] Switch active manifest to circular. Extend existing pose helper ownership with normalizeAngle, elapsed-time angular damping, angle→ring index and circular deadzone as needed. Retain old asset/math helpers for prior offline manifests without a new runtime toggle.
- [x] Track passive Pointer Events anywhere in viewport while character visible; direction `atan2(dy,dx)+PI/2` relative to fixed measured face center; clockwise fromUP. Cursor distance controls deadzone only, not radial pose intensity. CENTER immediately inside deadzone/inactive input. Reference deadzone radius min(viewport width,height)×0.12, exit at1.15×entry; no angular update from near-zero vector, retain last direction while centered.
- [x] Damping follows shortest wrapped path and matches reference0.24/frame at60Hz using exponential elapsed-time damping with tau=-1/(60*ln(1-0.24)). Preserve speed across refresh rates and reversals. Stop idle loop on angular settling; draw only changed selected frame. Leaving deadzone uses last angular state and must draw a directional frame even when current/target angles already match (e.g. initialUP); no center-to-perimeter crossfade or invented radial frames.
- [x] Keep cached geometry, stable draw rectangle, contained16:9 About rendering, full predecode before pointer playback, center-only touch/reduced-motion startup and static SSR/error fallback. Do not import reference per-frame layout reads, React metrics or continuous idle loop.
- [x] Adapt existing unit/e2e cases to active manifest/frame count/dimensions/model; meaningful tests cover compass slots, wrap shortest path,60/120Hz equivalence, same-angle different distance outside deadzone, hysteresis, immediateCENTER, global pointer reach. Preserve lifecycle regressions.
- [x] Replace atlas slow-axis proof with actual circular slow orbit and wrap/reversal browser evidence; check one frame/alpha1/fixedbounds/noMP4, accessibility, predecode/failure, idle/offscreen, responsive themes and DPR. Save evidence under circular-reference/runtime.
- [x] Run focused unit/Python/browser checks and scoped lint; build after browser checks. Record unrelated baseline failures, do not repair unrelated files. Inspect desktop/tablet/mobile and actual orbit sequence.

## Review/completion

Independent asset review then runtime/assembled review; retain uncommitted changes and evidence. Report angular behavior accurately, including discrete CENTER-to-ring switch, real shoulder/face variation, skipped blink transitions and wrap source jump.

Completed2026-10-07: independent asset and final runtime reviews PASS;55unit47Python10browser/scopedlint/build pass. Active circular renderer uses all128 observed ring slots, immediateCENTER deadzone and globalviewportpointer. Source/body/expression/wrap limitations documented; existing unrelated standalone TypeScript test error remains. Changes uncommitted; evidence `.cache/character/circular-reference/`.
