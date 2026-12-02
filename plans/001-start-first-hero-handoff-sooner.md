# 001 — Start the first hero handoff sooner

- **Commit:** `c0f5058` (plan written against this commit plus the current uncommitted hero-motion changes)
- **Severity:** MEDIUM
- **Category:** Easing & duration
- **Estimated scope:** 3 files, about 25–40 lines including tests

## Problem

The first role and portrait appear immediately, then stay still for at least five seconds. That delay makes the rotating presentation feel unresponsive on first visit. The five-second reading interval remains useful after a handoff; the user specifically wants the *first* change sooner.

## Where

| File | Lines | What's there |
| --- | --- | --- |
| `components/hero-split.tsx` | 10, 24–74, 113–141 | A single 5,000 ms hold for the first and every later cycle; the next image must decode before the handoff begins. |
| `tests/unit/components/hero-split.test.tsx` | 57–83, 96–119, 126–143, 167–209 | Fake-timer tests assume a five-second first hold. |
| `tests/e2e/hero-motion.spec.ts` | 17–39, 124–169 | Browser coverage for image readiness, rotation and the five-second interval between later handoffs. |

### Current code

```tsx
// components/hero-split.tsx:10, 127–141
const HOLD_MS = 5000;

if (!state.currentReady || transitioning) return;
const timer = window.setTimeout(() => dispatch({ type: "hold" }), HOLD_MS);

if (playbackAllowed && state.currentReady && state.holdElapsed && nextReady && !transitioning) {
  dispatch({ type: "begin", index: nextIndex, imageChanges: currentSource !== nextSource });
}
```

## Target

- Hold the **first decoded pair for 2,000 ms** before the first handoff. Keep the first text and portrait fully visible from initial render; add no mount entrance.
- Hold **every pair after the first handoff for 5,000 ms**, measured after *both* text and image transitions complete, as the current reducer does.
- Keep the existing `nextReady` gate: an undecoded or failed next image must not be shown merely because 2,000 ms elapsed. For no-image and shared-image cases, preserve the existing fallback behavior.
- Keep autoplay disabled under reduced motion, when paused, and in hidden tabs. A pause or hidden-tab interruption before the first handoff starts a fresh **2,000 ms** initial hold on resume; after the first handoff, resume starts a fresh **5,000 ms** hold. Neither case catches up missed ticks.
- Track whether a handoff has begun in the existing `Playback` reducer state, initialized `false` and set `true` by its `begin` action. Choose `FIRST_HOLD_MS` or `HOLD_MS` from that state when scheduling the timer. The flag remains true when the index wraps back to zero. Do not infer first cycle from `activeIndex === 0`.

**Why 2,000 ms:** The initial heading is only five words. Two seconds gives a first read while revealing that the hero changes much sooner than the current five seconds. The later five-second hold protects reading time and limits repeated distraction.

## Conventions to follow

- `components/hero-split.tsx` already owns the hold timer, image decoding, pause, visibility and reduced-motion policy. Keep timing ownership there; `RotatingRole` stays presentation-only.
- Preserve the existing `setTimeout` cleanup and `begin` readiness check. Do not add a second timer or a dependency.
- Use the fake-timer helpers `loaded()` and `advance()` in `tests/unit/components/hero-split.test.tsx` as the test exemplar.

## Steps

1. Add a failing unit test: decode the first and second images, advance 1,999 ms, assert the first pair remains; advance one more millisecond and assert the second handoff begins. Add a case where the next image is still decoding at 2,000 ms and the first pair remains until that decode resolves.
2. Add a test proving that after the first handoff completes, a new handoff cannot begin before 5,000 ms. Update the existing pause/resume and hidden-tab tests to use 2,000 ms before the first handoff and 5,000 ms after it. Preserve their full fresh-hold assertions.
3. Add `FIRST_HOLD_MS = 2000` and a reducer state field that records whether `begin` has occurred. Use it only to select the timer delay. Leave the image-readiness gate and completion coordination in place.
4. Update browser checks that assume the first transition starts after five seconds. In the 1440/390/320 px rotation test, keep the five-second assertion for intervals *between completed handoffs* and add a first-handoff observation after the first and next images are decoded.
5. Run the focused unit and Chromium hero tests below. Observe the first handoff at normal speed on desktop and mobile, then scrub the capture to confirm the first frame is fully visible until it changes.

## Out of scope

- Do not change the 5,000 ms later hold, image decode/failure policy, portrait dissolve, text exit or word stagger.
- Do not alter unrelated page reveals, hover behavior or copy.
- Do not add an animation library.

## Verification

**Checks**

- [ ] `npm test -- tests/unit/components/hero-split.test.tsx tests/unit/components/rotating-role.test.tsx`
- [ ] `npx eslint components/hero-split.tsx tests/unit/components/hero-split.test.tsx tests/e2e/hero-motion.spec.ts`
- [ ] `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/hero-motion.spec.ts --project=chromium` if the site dev server already runs on port 3000; otherwise run the same command without `PLAYWRIGHT_BASE_URL` using the repo's Playwright web server.
- [ ] `git diff --check`. Repository-wide `tsc --noEmit` currently has five unrelated errors in `tests/e2e/inner-pages-vertical-grid.spec.ts` and `tests/e2e/projects-toggle-gap.spec.ts`; report the actual output rather than claiming a clean type-check.

**Behavior and feel**

- [ ] First image decode starts a 2,000 ms hold; late next-image decode can extend it but never expose an undecoded image.
- [ ] Later settled pairs, including the wrap back to role zero, remain for 5,000 ms.
- [ ] Pause, resume, tab hide/show, reduced motion and image failure retain the existing safe behavior.
- [ ] Record and scrub the first handoff at 1440 px and 390 px. It should feel timely, with no first-paint flash or shortened later reading interval. Check once at normal playback speed before accepting the number.

## Notes

The existing five-second hold was a deliberate prior choice for every pair. This plan changes the first hold because the user reported its delay as too long; it preserves the established later rhythm.
