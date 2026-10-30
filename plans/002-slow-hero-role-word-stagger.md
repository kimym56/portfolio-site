# 002 — Give the hero role words time to arrive

- **Commit:** `c0f5058` (plan written against this commit plus the current uncommitted hero-motion changes)
- **Severity:** MEDIUM
- **Category:** Easing & duration
- **Estimated scope:** 3 files, about 20–35 lines including tests

## Problem

The two changing role words start only 30 ms apart and each completes a 150 ms entrance on the steep `cubic-bezier(0.19, 1, 0.22, 1)` curve. At normal speed they appear almost together, so the requested stagger is difficult to perceive. Give the word sequence a little more separation and a less front-loaded entrance while keeping the fixed “I am a” phrase and sequential old-role exit.

## Where

| File | Lines | What's there |
| --- | --- | --- |
| `components/rotating-role.tsx` | 38–75 | `AnimatePresence mode="wait"`, a 100 ms whole-role exit, 30 ms child stagger, and 150 ms word entrance. The last word calls `onTransitionComplete`. |
| `components/hero-split.tsx` | 77–104, 157–163 | A 280 ms portrait fade begins with the text handoff; the reducer waits for both completion callbacks. |
| `tests/e2e/hero-motion.spec.ts` | 105–123, 124–169 | Browser stagger, legibility and geometry checks at desktop and mobile widths. |

### Current code

```tsx
// components/rotating-role.tsx:46–68
visible: { opacity: 1, transition: { staggerChildren: 0.03 } },
exit: {
  opacity: 0, transform: "translateY(-6px)",
  transition: { duration: 0.1, ease: [0.19, 1, 0.22, 1] },
},

enter: { opacity: 0, transform: "translateY(6px)" },
visible: {
  opacity: 1, transform: "translateY(0px)",
  transition: { duration: 0.15, ease: [0.19, 1, 0.22, 1] },
},
```

## Target

```tsx
// Parent visible variant — leave the 100 ms exit unchanged.
visible: { opacity: 1, transition: { staggerChildren: 0.05 } },

// Each word's visible variant.
visible: {
  opacity: 1,
  transform: "translateY(0px)",
  transition: { duration: 0.2, ease: [0.25, 0.46, 0.45, 0.94] },
},
```

The two words now start **50 ms apart** and each enters over **200 ms** with `cubic-bezier(0.25, 0.46, 0.45, 0.94)` (`ease-out-quad`). Including the unchanged 100 ms exit, the last word settles around **350 ms** after handoff start. The portrait retains its documented **280 ms** dissolve, so it finishes about 70 ms before the final word; the existing completion gate begins the next hold only when both are done.

**Why these values:** 50 ms sits in the course's 30–80 ms group-stagger range and is easier to distinguish than 30 ms. 200 ms remains responsive while giving the second word time to be read. The quad curve is less front-loaded than the current expo curve, which is the main perceptual reason the current 150 ms entrance looks almost instant. The 6 px movement remains restrained.

## Conventions to follow

- Keep using the installed `framer-motion` package and the existing `LazyMotion` / `AnimatePresence mode="wait"` pattern in `components/rotating-role.tsx`.
- Keep `transform` as a full string and animate only it and opacity. Keep the invisible word-for-word sizing labels in `components/rotating-role.tsx` and `.word { display: inline-block; }` in `components/rotating-role.module.css`; they preserve stable heading width.
- Keep the existing `onAnimationComplete` on the last word. `components/hero-split.tsx` already waits for the text and portrait completion callbacks; no new timer belongs in the role component.

## Steps

1. Capture normal-speed playback and frame-by-frame samples of the current first handoff on desktop and 390 px mobile. Confirm that the second word currently begins about 30 ms after the first; record the source and target role frames.
2. Add a browser regression in `tests/e2e/hero-motion.spec.ts` that samples computed opacity/transform during the first incoming role: the second word must begin after the first, the heading stays within its initial bounds, and the pair eventually settles. Use a frame sampling loop rather than a single fixed timeout.
3. Change only the parent stagger to `0.05` seconds and word entrance to `0.2` seconds with `[0.25, 0.46, 0.45, 0.94]`. Leave the 100 ms exit and 6 px travel untouched.
4. Verify the first frame, reduced-motion static variant, accessible full heading, pause/interruption settlement, all three role pairs, and 1440/390/320 px geometry. The old and new readable role labels must not overlap.
5. Record and scrub the updated handoff. Watch it at normal speed on desktop and mobile. If the 70 ms text tail feels detached from the portrait, report that finding rather than silently changing the documented 280 ms image fade; a separate decision can retune the pair.

## Out of scope

- Do not change the 280 ms portrait fade or five-second later hold.
- Do not animate the shared “I am a” phrase or add character-level splitting, blur, bounce or new dependencies.
- Do not change motion elsewhere in the site.

## Verification

**Checks**

- [ ] `npm test -- tests/unit/components/rotating-role.test.tsx tests/unit/components/hero-split.test.tsx`
- [ ] `npx eslint components/rotating-role.tsx tests/e2e/hero-motion.spec.ts`
- [ ] `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/hero-motion.spec.ts --project=chromium` if the site dev server already runs on port 3000; otherwise run without `PLAYWRIGHT_BASE_URL` using Playwright's configured web server.
- [ ] `git diff --check`.

**Behavior and feel**

- [ ] The prefix remains stationary and the two role words begin about 50 ms apart; the old role fully exits first.
- [ ] The final word settles around 350 ms after handoff start, with no heading reflow or text clipping at 320 px.
- [ ] Reduced motion has no auto-rotation or traveling text; pause and hidden tabs remain safe.
- [ ] Review at normal speed and scrub frame by frame on desktop and mobile. The stagger should be legible but should not read as a typewriter or make the portrait feel late.

## Notes

The current code and previous hero plan deliberately aligned both text and portrait completion near 280 ms. This proposal lets text finish about 70 ms later while preserving the image duration; the feel-check decides whether that small offset works in the actual composition.
