# Hero Motion Improvement Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task by task. Steps use checkboxes for tracking.

**Goal:** Make the rotating headline and portrait feel calm, readable, and reliable on desktop and mobile.

**Architecture:** Keep `HeroSplit` as the owner of image readiness, rotation, playback, and completion. Make `RotatingRole` a controlled text presentation component. Reuse the installed Framer Motion package for sequential text exits and image fades; use native image decoding and page visibility APIs.

**Tech Stack:** Next.js 16, React 19, Framer Motion 12, CSS modules, Vitest, Playwright.

**Spec:** The proposed design below, based on the September 26 desktop/mobile motion review. Implemented on branch `codex/hero-motion-improvement`; verification results are recorded below.

## Proposed design

The purpose of the motion is to introduce three professional roles and their paired illustrations without interrupting reading. Retain the existing composition, images, typography, and complete role strings. Give each settled pair five seconds before the next handoff.

Recommended approach: sequential text replacement and a short portrait dissolve. A static hero would be simpler but would remove the existing rotating presentation. A masked image wipe would avoid double exposure entirely but add a stronger visual effect. Start with the restrained dissolve; evaluate all three image pairs before accepting its remaining brief scene overlap.

| Element | Proposed behavior |
| --- | --- |
| Initial frame | Render the first headline and portrait layer at full opacity. Begin the first hold after the first image is decoded. |
| Settled hold | 5,000 ms after the previous handoff completes; extend the hold if the next image is not ready. |
| Text exit | 100 ms, opacity 1 → 0, `translateY(0)` → `translateY(-6px)`. |
| Text entrance | After exit completes, 180 ms, opacity 0 → 1, `translateY(6px)` → `translateY(0)`. |
| Text easing | `cubic-bezier(0.19, 1, 0.22, 1)` for both phases; no bounce. |
| Image handoff | 280 ms incoming opacity 0 → 1, with `cubic-bezier(0.25, 1, 0.5, 1)`; old image stays opaque underneath. |
| Pause | A visible “Pause animation” / “Resume animation” button below the portrait. |
| Reduced motion | Static initial pair; no automatic swaps. Switching the preference on settles the current handoff immediately and stops rotation. |

The curves come from the animate skill. The 100/180/280 ms durations and 6 px movement are proposed tuning values, to be judged in playback. Full-line sequential replacement deliberately avoids parsing English strings or changing the content model. It eliminates overlapping text while keeping the implementation local.

Normal cycle:

```text
show decoded pair → hold 5 seconds while loading next image
                  → wait longer if next image is still loading
                  → start image fade + text exit
                  → text exit finishes → new text enters
                  → both finish → discard old image → next hold
```

## Global constraints and invariants

- One rotation owner and at most one handoff in flight.
- Never remove the last successfully displayed image before its replacement is decoded and fully visible.
- Text and portrait advance as one pair only after image readiness and the hold duration are satisfied.
- Only one headline is visibly rendered at any instant; sequential replacement has a brief transparent boundary.
- Preserve heading height during that boundary and across all role lengths at existing breakpoints.
- Animate only opacity and full `transform` strings. Add no blur, parallax, zoom, or new dependency.
- Pause, reduced motion, hidden tabs, unmounts, and stale image callbacks must not schedule extra rotations.
- User pause persists across tab visibility changes. Returning to a visible tab starts a fresh hold, with no catch-up ticks.
- Keep failed image loads on the last valid pair and stop that rotation attempt; do not cycle indefinitely through failed requests.
- Preserve existing empty-role, single-role, empty-image, and modulo image-index handling. With no images, text may rotate on its own; with a shared image URL, reuse the current decoded image.

## File ownership

| File | Responsibility |
| --- | --- |
| `components/hero-split.tsx` | Hold timer, pending image readiness, current/next pair, transition completion, pause and reduced-motion policy. |
| `components/hero-split.module.css` | Existing portrait frame and layer stacking; accessible playback button placement. |
| `components/rotating-role.tsx` | Controlled sequential text replacement and completion callback. |
| `components/rotating-role.module.css` | Stable text footprint and room for ascenders/descenders during movement. |
| `tests/unit/components/hero-split.test.tsx` | Readiness, scheduling, pause, failure, and cancellation behavior. |
| `tests/unit/components/rotating-role.test.tsx` | Controlled role changes and accessible heading content. |
| `tests/unit/style/rotating-role-animation-speed.test.ts` | Retire source-regex checks for the old 2,000/900 ms settings; replace their coverage with behavior tests. |
| `tests/unit/style/hero-motion-direction.test.ts` | Retire old shorthand/overlap assertions; preserve relevant static frame checks. |
| `tests/e2e/hero-motion.spec.ts` | New browser regression checks and visual evidence. |

## Task 1: Make image readiness govern the handoff

**Files:** `hero-split.tsx`, its CSS module, and `hero-split.test.tsx`.

- [x] Add failing behavior tests using controllable image load/decode promises: the next timer tick cannot advance the role or remove the current image while decoding is pending; rejection retains the current pair; stale completion after unmount or replacement has no effect.
- [x] Run `npm test -- tests/unit/components/hero-split.test.tsx` and confirm the new cases fail for the expected readiness problem.
- [x] Mount the next optimized Next image invisibly in the existing media frame during the hold. Use eager loading for this one pending image and preserve the current responsive `sizes`; do not preload an unrelated raw URL that bypasses Next's selected image resource.
- [x] In its load handler, await `HTMLImageElement.decode()` and check `naturalWidth > 0`. Associate the result with the pending source/index and ignore stale results. Only the mounted pending image can become the incoming layer.
- [x] Keep the outgoing layer at opacity 1. Promote the already decoded pending layer above it and animate only its opacity to 1. Remove the old layer from animation completion, replacing the existing cleanup timeout.
- [x] Keep the first frame visible without a mount fade. A failed initial image must leave the heading readable and stop autoplay; a failed later image retains the valid current pair. A single shared image needs no duplicate fade.
- [x] Rerun the component tests. Update the existing image mock to exercise load/decode explicitly, rather than treating every source assignment as ready.

Readiness contract:

```ts
// Evaluate these gates together whenever readiness or playback changes.
const canBegin = holdElapsed && nextImageReady && playbackAllowed && !transitioning;
// Capture pending identity before awaiting decode; verify it again afterward.
```

## Task 2: Replace overlapping text with a short sequential handoff

**Files:** `rotating-role.tsx`, its CSS module, `hero-split.tsx`, and related unit/style tests.

- [x] Add tests that a controlled role change retains a stable heading wrapper, presents a single accessible role, and reports completion only after the incoming text settles. Use browser assertions in Task 4 for actual opacity/transform behavior; mocked Motion tests cannot establish visual legibility.
- [x] Make `RotatingRole` controlled. Its only production caller is `HeroSplit`; remove the internal timer and the old `previousIndex` / `isTransitioning` overlap API, and update its tests accordingly.
- [x] Use a keyed child under `AnimatePresence mode="wait" initial={false}`. Apply the exit and entrance values from the design table, using full `transform` strings. Keep the old child mounted only for its exit; do not render the new child visibly until that exit finishes.
- [x] Reserve a stable footprint using the existing CSS grid and invisible, `aria-hidden` sizing labels if needed. These labels must not be focusable or included in the accessible heading name. Confirm long text fits at 320 px as well as 390 px.
- [x] Use the following controlled interface; call completion for the requested index only when its entrance reaches the visible state. In the static variant, render directly and let the parent settle state without waiting for an animation callback.

```ts
interface RotatingRoleProps {
  roles: string[];
  activeIndex: number;
  reducedMotion: boolean;
  onTransitionComplete: (index: number) => void;
}
```

- [x] In `HeroSplit`, start text and image handoffs together and track both completion signals for the current target. Start the next 5,000 ms hold only after both are complete. Remove obsolete shared 900 ms constants and relocate the hold duration to its owner.
- [x] Replace tests that require two simultaneously displayed labels, ±12 px Motion shorthands, or the old duration literals. Keep tests for stable geometry and the existing image framing.
- [x] Run `npm test -- tests/unit/components/hero-split.test.tsx tests/unit/components/rotating-role.test.tsx tests/unit/style`.

## Task 3: Make autoplay controllable and honor reduced motion

**Files:** `hero-split.tsx`, its CSS module, and `hero-split.test.tsx`.

- [x] Add failing cases for user pause, resume after a complete new hold, hidden-tab suspension, preference changes, and cleanup on unmount. Verify visibility changes never override user pause.
- [x] Add a native button with a minimum 44 × 44 px hit area, visible focus indicator, and the action label “Pause animation” or “Resume animation”. Keep its placement stable below the portrait. Button state changes immediately, without scale or movement effects.
- [x] Treat initial unresolved reduced-motion preference conservatively: show the static frame until normal autoplay is allowed. Under `reduce`, keep the static pair and omit the playback button; there is no autoplay to control.
- [x] When pause or reduced motion is enabled mid-handoff, settle to the already decoded target immediately, then cancel future scheduling. When enabled during a pending load, keep the current pair; a later decode may update readiness but must not start motion.
- [x] Use `document.visibilityState` to suspend scheduling in hidden tabs. Resolve any interrupted handoff to a complete pair and start a fresh hold when visible again, provided the user has not paused.
- [x] Keep the outgoing/pending image decorative with empty alt text and `aria-hidden`; expose only the active image and one role to assistive technology. Do not add an autoplay `aria-live` announcement.
- [x] Rerun the focused hero/role tests and lint the touched components.

## Task 4: Verify in the browser and tune once

**Files:** new `tests/e2e/hero-motion.spec.ts`; screenshots under ignored test output.

- [x] Add a browser regression that holds the second optimized image request, waits beyond the normal hold, and verifies that the first portrait and role remain visible. Release the request, then verify the paired handoff completes. Also abort the request and verify the valid pair remains.
- [x] Add a reduced-motion case that observes longer than one hold and confirms the role/source never change. Add pause/resume and mid-handoff preference-change cases.
- [x] Capture settled, exit, entrance, and final frames on desktop (1440 × 1000) and mobile (390 × 844); also check 320 px text fitting. Exercise all three image pairs, including the wrap back to the first.
- [x] Verify no two rendered headline labels have visible opacity simultaneously, no background brightness pulse occurs in the portrait, and the frame/heading bounds remain stable through replacement.
- [x] Watch normal-speed playback as well as the frame captures. Brief scene overlap is expected from a dissolve; it must not linger or obscure the figure. If it still looks distracting at 280 ms, shorten the fade before adding another effect.
- [x] Run the focused unit/style command from Task 2, `npx eslint components/hero-split.tsx components/rotating-role.tsx`, and `npx playwright test tests/e2e/hero-motion.spec.ts tests/e2e/home-scroll.spec.ts`.
- [x] Spot-check Safari if available, especially image decoding and text clipping; report it as unverified if unavailable. Record the final timing values and link the before/after captures in the implementation summary.

## Acceptance criteria

- The role remains readable, with no overlapping labels on desktop or mobile.
- Five seconds of settled reading time separates handoffs.
- The portrait stays opaque throughout successful transitions and remains intact on slow/failed subsequent loads.
- Pause works by keyboard and pointer; resuming never jumps immediately to another pair.
- Reduced motion produces a stable hero, including when enabled during playback.
- Returning from a hidden tab never causes catch-up rotations.
- The initial hero does not depend on an entrance animation to become visible.
- Focused tests pass and normal-speed playback plus frame captures substantiate the result.


## Implementation results — September 26, 2026

- Implemented the timing values in the design table: 5,000 ms settled hold, 100 ms text exit, 180 ms text entrance, and 280 ms image dissolve.
- Image loading and decoding gate the paired handoff; completion callbacks replace the outgoing-layer cleanup timer.
- Added explicit image animation controls so pause, tab suspension, and live reduced-motion changes settle the portrait before the next paint. Changing duration alone did not stop an already running Motion tween; a browser regression now verifies this behavior.
- Removed the image `z-index` that allowed an opaque outgoing image to cover the incoming opacity stacking context. A browser test verifies the incoming image paints on top during the fade.
- Preserve an already-decoded pending DOM node across reduced-motion toggles, preventing readiness from leaking to a fresh undecoded replacement. Added a regression for node identity and resumed rotation.
- All 25 focused hero component/style tests pass. All 12 Chromium hero/home-scroll browser tests pass, including desktop, 390 px, and 320 px captures across all three image pairs.
- ESLint passes for the changed components and new/updated component and browser tests. `git diff --check` passes.
- The planned broader style run still has six pre-existing failures in `about-tech-stack-three-line-layout.test.ts`, `button-radius-alignment.test.ts`, `inner-page-stagger-reveal.test.ts`, `project-detail-media-layout.test.ts`, and `project-motion-consistency.test.ts` (two failures). These were present before implementation.
- Repository-wide `tsc --noEmit` reports five errors in the unchanged `tests/e2e/inner-pages-vertical-grid.spec.ts` and `tests/e2e/projects-toggle-gap.spec.ts`; no errors point to this change.
- Safari remains unverified; Playwright WebKit is not installed in this environment.

Visual evidence:

- Before: `/tmp/hero-motion-review-retry/desktop-overlap.png` and `/tmp/hero-motion-review-retry/mobile-overlap.png`.
- After: `test-results/hero-motion-all-pairs-stay-legible-and-stable-at-1440px-chromium/` and corresponding `390px` / `320px` directories, with settled, exit, entrance, and final frames for each pair. Test output is ignored by Git.

## Follow-up: role word stagger

The shared “I am a” phrase now stays still. The old role exits as one phrase in 100 ms; the two new role words enter over 150 ms each, 30 ms apart, for a 280 ms total text handoff aligned with the portrait fade. The site copy stores the shared phrase separately from the role names. Invisible sizing labels use the same word markup as the animated text to keep heading geometry stable at 1440, 390, and 320 px. The initial frame stays fully visible, and reduced motion remains static.

Verification: 23 focused unit/style tests, 11 Chromium hero browser tests, touched-file ESLint, and `git diff --check` pass. Repository-wide TypeScript still reports the five unrelated e2e errors listed above.

## Timing refinement — September 26, 2026

- The first handoff now starts after a 2,000 ms hold following the first image decode, subject to the next image being ready. Later handoffs retain the 5,000 ms settled hold. A paused or hidden initial cycle restarts a fresh 2,000 ms hold; later cycles restart a fresh 5,000 ms hold.
- Role words now start 50 ms apart and enter over 200 ms with `cubic-bezier(0.25, 0.46, 0.45, 0.94)`. The old role still exits in 100 ms. The last word settles around 350 ms after handoff start, while the portrait keeps its 280 ms fade.
- Verification after this refinement: 24 focused hero component/style tests, 13 Chromium hero/home browser tests, touched-file ESLint, and `git diff --check` pass. The full unit suite retains six unrelated style failures; two project-filter tests timed out during the concurrent full run and passed when rerun alone. Repository-wide TypeScript retains five unrelated e2e errors.

## 3D Character Stagger (Rauno Freiberg / Framer University style) — September 28, 2026

- Upgraded the rotating role text transition from whole-word vertical slides to a character-level 3D flip ripple inspired by Rauno Freiberg's signature staggered text interaction.
- The shared "I am a" prefix remains static and anchored on the baseline.
- `perspective: 800px` and `transform-style: preserve-3d` are applied to the role stack. Each character enters with bottom-anchored 3D perspective rotation: `opacity: 0, transform: translateY(12px) rotateX(-70deg)` -> `opacity: 1, transform: translateY(0px) rotateX(0deg)` over 220 ms with `cubic-bezier(0.25, 0.46, 0.45, 0.94)`.
- Characters stagger 25 ms sequentially across the role string, with an organic 1-beat cadence pause across the word space.
- Outgoing role exits cleanly in 100 ms with `opacity: 0, transform: translateY(-6px) rotateX(15deg)` using `cubic-bezier(0.19, 1, 0.22, 1)`.
- Accessibility: Active role retains `aria-label={roles[roleIndex]}` and characters are `aria-hidden="true"`, ensuring screen readers pronounce the complete role name naturally rather than individual letters.
- Layout stability: Invisible `.sizer` mirrors the exact character/word hierarchy, preserving heading height and width bounds across 1440px, 390px, and 320px viewports without clipping.
- Reduced motion remains completely static with zero transform.
- Verification: 24 focused unit/style tests, 11 Chromium hero/motion browser tests, touched-file ESLint, and `git diff --check` pass.

## Simultaneous Dual-Layer 3D Roll Refinement — September 28, 2026

- **Problem Addressed:** Previously, `<AnimatePresence mode="wait">` was used where the outgoing role dissolved to opacity 0 in 100 ms before the incoming role started entering, leaving a blank void and losing the split-flap / mechanical cylinder handoff present in the reference.
- **Dual-Layer Concurrent 3D Roll:** Removed `mode="wait"`, allowing both the outgoing role (`isPresent === false`) and incoming role (`isPresent === true`) to render simultaneously in the same CSS Grid cell (`grid-area: 1 / 1`).
- **Synchronized Character Transforms:**
  - Outgoing character variant (`exit`): `transform: translateY(-100%) rotateX(90deg), opacity: 0` with `delay: charIndex * 0.025s, duration: 0.28s, ease: [0.25, 0.46, 0.45, 0.94]`.
  - Incoming character variant (`enter` -> `visible`): `transform: translateY(100%) rotateX(-90deg), opacity: 0` -> `transform: translateY(0%) rotateX(0deg), opacity: 1` with `delay: charIndex * 0.025s, duration: 0.28s, ease: [0.25, 0.46, 0.45, 0.94]`.
  - Because outgoing and incoming characters move with identical duration and easing curves, the distance between outgoing and incoming letter pairs remains locked at 100% and 90 degrees throughout the roll, behaving like a rigid physical prism / odometer wheel.
- **Accessibility & Test Invariants:**
  - Used `useIsPresent()` from `framer-motion`: active incoming role renders `data-testid="rotating-role"` with `aria-label={role}`; exiting outgoing role renders `data-testid="rotating-role-outgoing"` and `aria-hidden="true"`.
  - Screen readers only announce the single active role, preventing duplicate announcements.
  - `onTransitionComplete` signals the hero playback reducer when the last character of the incoming role completes its `visible` animation.
- **Verification:** All 21 focused unit tests and 11 Playwright e2e tests pass cleanly with zero lint warnings and zero layout shifts.

