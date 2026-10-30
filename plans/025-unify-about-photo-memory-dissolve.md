# 025 — Unify the About photo memory dissolve

- **Commit:** `c0f5058` plus the current uncommitted workspace; inspect the current files before editing.
- **Severity:** HIGH
- **Category:** Cohesion, hierarchy & spatial consistency; physicality
- **Scope:** Five application/test files, plus this plan and its index.
- **Status:** Superseded by the comfort revision below. The user reported that the blur/haze hurts their eyes. Current source uses a plain 500ms opacity crossfade with no photo blur or zoom; do not reintroduce the shared blur described in the historical plan.

## Problem

The user wants a gradual memory-like dissolve in which the image and its perimeter become hazy through the handoff, then the new image comes into focus. The current effect instead grows the outgoing image while shrinking the incoming image and independently sharpening it. The user explicitly reports that the result feels like a scale-up followed by a sharp image change, which is unintended.

This is one combined choreography problem. Do not treat the requested slow 1400ms duration as a defect: it is a deliberate preference for this occasional editorial portfolio interaction. Remove the conflicting zoom and give the overlapping images one shared blur envelope. Do not add slide, bounce, or another image-entry effect.

## Where

| File | Lines at audit | Current responsibility |
| --- | --- | --- |
| `components/about-history.module.css` | 23–29 | Transparent frame, clipped rounded image surfaces, separate sharp captions |
| `components/about-history.module.css` | 35–40 | Independent opacity, blur, and opposing image-scale transitions |
| `components/about-history.tsx` | 91–99 | Automatic/preview photo selection; `displayed.image` is the common selected identity |
| `components/about-history.tsx` | 210–220 | Persistent preloaded images, per-photo caption, image error fallback |
| `tests/e2e/about-photo-motion.spec.ts` | New focused file | Verify the shared envelope, absence of zoom, and cancellation against a real browser |

### Current code

```css
/* components/about-history.module.css */
.photoFrame { position: relative; isolation: isolate; flex: 1; min-height: 10rem; border-radius: .25rem; }
.photo { position: absolute; inset: 0; opacity: 0; border-radius: inherit; }
.photo[data-image-state="active"] { opacity: 1; }
.photoSurface { position: absolute; inset: 0; overflow: hidden; border-radius: inherit; background: var(--surface-soft); }
@media (prefers-reduced-motion: no-preference) {
  .history[data-keyboard="false"] .photo { transition: opacity 1400ms cubic-bezier(.4, 0, .2, 1); }
  .history[data-keyboard="false"] .photoSurface { filter: blur(6px); transition: filter 1400ms cubic-bezier(.4, 0, .2, 1); }
  .history[data-keyboard="false"] .photo[data-image-state="active"] .photoSurface { filter: blur(0); }
  .history[data-keyboard="false"] .photo img { transform: scale(1.035); transform-origin: center 55%; transition: transform 1800ms cubic-bezier(.22, 1, .36, 1); }
  .history[data-keyboard="false"] .photo[data-image-state="active"] img { transform: scale(1); }
}
```

```tsx
// components/about-history.tsx; abbreviations here cover unchanged Image props only.
const displayed = preview ?? automaticPhoto;
<div className={styles.photoFrame} id="about-story-photo">
  {photos.map((photo, index) => <div key={photo.image} className={styles.photo}
    data-image-state={displayed.image === photo.image ? "active" : "inactive"}
    aria-hidden={displayed.image !== photo.image}>
    <div className={styles.photoSurface}>
      <Image /* preserve the existing src, alt, fill, priority, eager loading, sizes, onLoad and onError */ />
    </div>
    <span className={styles.photoNote}>{photo.imageNote}</span>
  </div>)}
  {/* Existing unfiltered error fallback follows the layers. */}
</div>
```

### Reproduced evidence

On Chromium, paused the actual CSS transitions at the following elapsed times during Yonsei → San Francisco. These are runtime values, not estimates:

| Elapsed | Outgoing opacity / blur / scale | Incoming opacity / blur / scale |
| --- | --- | --- |
| 350ms | .7634 / 1.420px / 1.02318 | .2366 / 4.580px / 1.01182 |
| 490ms | .5000 / 3.000px / 1.02791 | .5000 / 3.000px / 1.00709 |
| 700ms | .2244 / 4.653px / 1.03186 | .7756 / 1.347px / 1.00314 |
| 1050ms | .0406 / 5.756px / 1.03433 | .9594 / .244px / 1.00067 |

The blur is technically present on both layers. The defect is perceptual and structural: the strongest outgoing blur belongs to a nearly invisible, enlarged image while the dominant incoming image has already cleared. Do not claim there is a literal discrete image-source cut.

## Target

1. **No zoom:** remove both scale selectors, their transform origin, and their transform transitions. Images, clipped surfaces, and the frame stay at their actual size throughout. Do not compensate with padding, width, height, or a frame transform.
2. **Keep the slow crossfade:** preserve 1400ms `cubic-bezier(.4, 0, .2, 1)` on photo opacity. Preserve persistent preloaded Next.js images and the selected image's meaningful alt text.
3. **One shared blur:** put all image layers inside one new absolute `.photoScene` wrapper. Its children retain individual opacity and rounded `.photoSurface` clipping. Remove the per-surface filter transitions. Apply the blur to the shared wrapper AFTER its clipped children have been composited; neither the shared wrapper nor the existing transparent frame may clip the blurred perimeter.
4. **Sharp captions:** move the per-photo caption spans outside the filtered scene into sibling overlays. Each caption follows its corresponding photo's active/inactive opacity using the same 1400ms curve. Inactive captions must be hidden from assistive technology; retain only the selected caption's meaning. No caption blur, scale, or position animation.
5. **Keep the fallback outside the blur** and preserve its readable rounded background.

Exact shared blur envelope for a fresh visible pointer/touch/automatic image change:

```ts
// Native Web Animations API, one owned Animation on the shared scene.
// Keep timing aligned with the existing 1400ms CSS opacity transition.
[
  { filter: "blur(0px)", offset: 0, easing: "cubic-bezier(.4, 0, .2, 1)" },
  { filter: "blur(6px)", offset: .35 },
  { filter: "blur(6px)", offset: .5, easing: "cubic-bezier(.4, 0, .2, 1)" },
  { filter: "blur(0px)", offset: 1 },
]
// options: { duration: 1400, easing: "linear", fill: "both" }
```

The options-level linear easing is only a timeline: the two changing segments have the explicit cubic-bezier above. At 490ms both photos have 50% opacity and the common image surface has 6px blur. Hold that softness until 700ms, then resolve both the content and perimeter to a crisp final state at 1400ms. This is a proposed correction requiring visual acceptance, not an already verified design.

**Why these values:** 1400ms preserves the user's established pace; 6px preserves the previously preferred haze and stays well below the performance guide's approximately 20px ceiling. The .35 handoff follows the measured midpoint of the existing opacity curve. The .5 hold prevents the dominant incoming image from becoming sharp too early. Reuse the existing local curve rather than introducing global motion tokens or another library.

### Ownership and interruption

- Drive the pulse from changes to `displayed.image`, covering automatic progression, hover, tap, Escape restoration, and replay without separate handlers for each route.
- Keep one scene element ref, one owned animation handle, and the previous displayed identity in refs local to `AboutHistory`. No generic animation service, per-frame React state, timer, or new dependency.
- Start in a settled, unfiltered state. Initial hydration must not pulse. Selecting the already displayed image must not pulse.
- Use a layout effect for this visual coordination, following the existing before-paint settlement pattern in `components/rotating-portrait.tsx:17–26`. Read the current computed scene filter BEFORE canceling the old handle when retargeting. Replace the first keyframe's 0px with that actual current blur; do not snap to 0px or 6px on rapid selection. Continue toward the 6px peak and then settle to 0px over the new 1400ms handoff.
- In cleanup, cancel only the handle owned by that effect. If handling `animation.finished`, catch cancellation and ensure an older completion cannot clear a newer handle. The underlying CSS filter is `none`, so releasing a finished effect must leave a crisp image.
- If `keyboard` is true, motion is reduced, the document is hidden/loading, or Web Animations is unavailable, cancel and clear the shared filter before paint. Preserve the existing instant keyboard opacity and reduced-motion 120ms pointer fade. Do not pulse when returning to a visible tab without a new image selection.
- Do not replay a pulse just because the reduced-motion preference or keyboard gate changes. Track the selected identity even on the settled path.

## Conventions to follow

- CSS modules own layout, rounded clipping, responsive geometry, and opacity transitions. Native Web Animations already owns the local skill-flight effects in `components/about-history.tsx:54–89`; keep this pulse equally local with explicit cancellation ownership.
- `components/rotating-portrait.tsx:17–26` is the exemplar for stopping an old tween and selecting a static state before paint. Reuse the ownership principle without migrating About images to Framer Motion.
- Preserve the existing `environment` subscription, keyboard flag, image readiness/failure arrays, and `useAboutReading` clock.
- The site's personality is an occasional editorial portfolio story; the long dissolve is intentional. Do not shorten other transitions as part of this task.

## Steps

1. Read the current component, stylesheet, focused story units, and photo interactions in `tests/e2e/about-playgrounds.spec.ts`. Preserve unrelated working-tree edits.
2. Remove the image scaling rules and per-surface blur rules. Add the shared absolute image scene and move caption overlays outside it. Keep the transparent outer frame, 4px rounded image clipping, image fit/position, layout sizes, and fallback behavior.
3. Implement the single interruptible shared blur pulse and the static gates described above. Preserve existing image opacity timing and independently synchronized sharp-caption opacity.
4. Add focused real-browser coverage in `tests/e2e/about-photo-motion.spec.ts`: sample 0/350/490/700/1050/1400ms; assert no transformed images, a single common blur at the handoff, a sharp final image, and sharp captions. Verify rapid reversal, no replay on same-source selection, instant keyboard selection, reduced motion initially and enabled mid-transition, and no stale pulse after hiding/unmounting.
5. Verify hover, 320px touch selection, automatic chapter advancement, Escape restoration, and final replay. Image loading failure must still leave the story and fallback readable.
6. Record/scrub forward AND reverse swaps before calling the choreography accepted. Report perceptual uncertainty instead of asserting the timeline alone proves a good result.

## Out of scope

- No Home/hero changes, story copy changes, character changes, word-reveal changes, skill-transfer timing changes, new image assets, scroll effects, directional slides, springs, bounce, masks that permanently feather the final image, or public component APIs.
- Do not restore the rejected 4px-in/2px-out variant, native display/starting-style experiment, or any automatic scale.
- Do not install dependencies or rewrite the reading clock. Do not modify historical plans 019–024 as part of implementing this change.

## Verification

**Code and behavior**
- `npx vitest run tests/unit/pages/about-history.test.tsx`
- `npx eslint components/about-history.tsx tests/e2e/about-photo-motion.spec.ts`
- `npx tsc --noEmit`; distinguish any pre-existing diagnostics from new ones.
- Against the already running preview: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/about-photo-motion.spec.ts tests/e2e/about-playgrounds.spec.ts --project=chromium --workers=1`.
- No layout shifts, horizontal overflow at 320/390px, duplicate accessible images, changed alt text, missing captions, or unreadable image-failure fallback. No lingering native animation handles after completion/cancellation.

**Feel**
- Record one full forward and reverse transition and rapid reversal; inspect at 0, 350, 490, 700, 1050, and 1400ms. Both images and their perimeter must remain hazy through the handoff, with no perceived swelling and no sharp incoming rectangle underneath the outgoing halo.
- Inspect desktop and mobile, light and dark, full speed and slowed playback. Reduced motion must have no blur or transform; keyboard must settle immediately even mid-transition.
- Test a physical mid-range touch device and Safari if available because filter performance varies. Browser emulation is not physical-device performance verification; report unavailable checks honestly.
- Ask for visual acceptance of the corrected handoff. Do not infer acceptance solely from passing numeric assertions.

## Audit coverage and limits

Scoped to About image opacity, blur, zoom, perimeter, and caption transitions. Applied all eight audit categories: purpose/frequency and the slow duration are intentional; interruption, reduced-motion and keyboard gates already exist and must be preserved; 6px blur is bounded but physical-device performance was not measured; no additive opportunities survive the scope. The two confirmed symptoms are opposing scale and independent blur visibility, handled together by this plan. No unrelated app-wide audit, builds, installs, or application-source edits were performed.

## Implementation and verification — 2026-10-30

Implemented the single shared native blur envelope, removed all About photo scaling, and kept the photo composite transparent and unclipped so its edges soften. Image surfaces retain rounded clipping, and caption overlays remain sharp outside the filter. Existing preloaded Next.js images, alt text, readiness/error handling, automatic reading, and skill flights are preserved.

The controller reads the current blur before canceling/replacing its owned effect. Completion is identity-guarded; unmount, keyboard, reduced motion, and hidden/loading environments clear the effect. Initial hydration and same-photo clicks do not pulse. Review identified one existing Escape path that did not mark keyboard input; this now settles the restored photo immediately. The new regression was observed failing before that one-line correction and passing afterward.

Verification:

- **11/11 focused unit tests passed**, including new owned-animation unmount cleanup.
- **12 distinct Chromium browser cases passed across focused runs**: four new motion cases, seven existing photo cases, and full real-time story completion/replay. Three existing caption assertions were updated to select the active caption, replacing their obsolete last-span selector.
- TypeScript, ESLint on the four touched TypeScript files, and whitespace checks passed.
- Inspected forward and reverse frame contact sheets at 0/490/700/1400ms: no transforms, common 6px blur through the handoff, crisp final images and separate captions. Contact sheet: `/tmp/about-shared-memory-frames.png`.
- Verified a 320px dark-mode touch handoff with no horizontal overflow; existing 320/390/1440px photo/story layout and touch selection cases passed. Dark screenshot: `/tmp/about-shared-memory-dark-320.png`.
- Physical touch hardware, Safari/WebKit, and a production build were not tested. No dependencies, commits, or unrelated application files were changed.

## Comfort revision — 2026-10-30

The user reported eye discomfort from the blurry/hazy treatment. Removed the entire shared-filter controller, its refs and lifecycle effects, and the now-unnecessary scene/surface wrappers. Photo layers directly own rounded clipping again. The current effect is opacity only: **500ms `cubic-bezier(.4, 0, .2, 1)`**, with no blur, zoom, or feathered edges. The shorter overlap avoids the previous prolonged double-image state. Keyboard changes remain immediate; reduced-motion pointer changes retain the 120ms fade. Captions stay sharp and follow the same opacity timing as their photos.

The old owned-animation unmount unit was removed with the deleted controller. Browser coverage now checks that images, captions, frame and all descendants stay unfiltered and untransformed during forward/reverse fades, plus rapid selection, Escape and reduced motion. Earlier test counts above document the superseded implementation.

Comfort revision verification: **10/10 story units and 2/2 Chromium motion cases passed**, along with TypeScript, targeted ESLint and whitespace checks. No production build, physical-device, or Safari checks were run for this revision.
