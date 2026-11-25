# 026 — Connect story words to their stack destinations

- **Commit:** `c0f5058` plus the working tree inspected on 2026-10-30
- **Status:** Implemented and reviewed on 2026-10-30
- **Severity:** MEDIUM
- **Category:** Physicality & origin; cohesion and spatial consistency
- **Estimated scope:** AboutHistory transfer code and focused browser coverage; CSS only if necessary

## Problem

The About story copies technology labels into the wrapping stack directly below its text. Each copy currently begins invisible and at approximately its final chip size, so the relationship to the source phrase can be difficult to follow. A wrapped inline phrase is measured using its union bounding box, whose center can lie between lines instead of on visible text.

These are code-based findings. Their perceptual impact must be checked in a browser before claiming improvement. Preserve the metaphor of collecting a **copy**: the original prose must remain readable, selectable, and in place. Some labels differ from their source phrase (for example, “interfaces” supplies React, Next.js, and TypeScript); do not pretend this is a literal one-to-one text morph.

## Where

| File | Lines at inspection | Responsibility |
| --- | --- | --- |
| `components/about-history.tsx` | 54–90 | Geometry, native WAAPI flight, arrival cleanup |
| `components/about-history.tsx` | 101–121 | Playback pause, resize/scroll/font cancellation |
| `components/about-history.tsx` | 180–181, 203–207 | Source refs and reserved destination slots |
| `components/about-history.module.css` | 30–33 | Wrapping chips and fixed decorative flight |
| `components/use-about-reading.ts` | Entire hook | Existing 2100ms collection / 2800ms beat clock; preserve |
| `tests/e2e/about-playback.spec.ts` | Transfer and layout cases | Existing regression coverage to extend |

### Current code

```tsx
const geometry = newLabels.map(skill => ({ skill, source: sources.current.get(`${index}:${skill}`)?.getBoundingClientRect(), target: destinations.current.get(skill)?.getBoundingClientRect() }));
// ...
const dx = source.left + source.width / 2 - target.left - target.width / 2;
const dy = source.top + source.height / 2 - target.top - target.height / 2;
const animation = node.animate([
  { transform: `translate(${dx}px, ${dy}px) scale(.96)`, opacity: 0 },
  { opacity: 1, offset: .15 },
  { transform: "translate(0px, 0px) scale(1)", opacity: 1 },
], { duration: 460, delay: ordinal++ * 40, easing: "cubic-bezier(.645,.045,.355,1)", fill: "both" });
```

```css
.skillList { display: flex; flex-wrap: wrap; gap: 4px; list-style: none; padding: 0; margin: 0; }
.flight { position: fixed; z-index: 100; pointer-events: none; }
```

## Target

A clearly visible label copy starts over actual source text at the source's approximate font size, then travels into its reserved chip slot and settles at the exact destination size. No bounce, overshoot, arc, landing flash, blur, or secondary animation.

- Origin: center of the **last nonempty inline fragment** of the source phrase, obtained from `sourceElement.getClientRects()`, filtering width/height greater than zero. This chooses the reading endpoint and never the union-box center. If no valid fragment exists, earn the label immediately without a flight.
- Read the source and destination computed font sizes during the existing read-only geometry phase. Initial uniform scale is `Math.min(1.5, Math.max(1, sourceFontSize / targetFontSize))`; if either size is nonfinite or not positive, use `1`. Typical current values are `16 / 11` on desktop and `14 / 11` on mobile. Do not stretch the chip independently in X and Y to fit a phrase of different length.
- Keep the overlay box positioned and sized at the destination, with `transform-origin: center center`. Existing `dx`/`dy` center math uses the selected fragment. A uniform scale preserves that center.
- Use two transform keyframes: `translate(dx, dy) scale(initialScale)` → `translate(0px, 0px) scale(1)`.
- Keep opacity at `1` throughout the transfer; remove the invisible start and intermediate opacity keyframe. Copies remain at their origin during the existing short stagger delay; no additional hold.
- Preserve `460ms` duration, `40ms` stagger, `fill: "both"`, and `cubic-bezier(0.645, 0.045, 0.355, 1)`. This is the audit catalog's on-screen movement curve and the existing component convention. The duration is retained for this occasional explanatory marketing-page transfer; do not shorten it merely to meet product-menu timing guidance.
- At completion, replace the overlay with the real chip at identical geometry in the same rendered frame; no gap or double exposure. Preserve the identity guard protecting cleanup of replaced/canceled flights.
- Preserve the current reduced-motion/manual behavior: earned chips appear in their reserved slots without spatial transfer. No new autoplay or fade is required.

## Conventions to follow

- `components/about-history.tsx` is the local exemplar for native WAAPI, batched measurements, composite-only animation, and lifecycle cleanup. Extend its existing `collect` implementation rather than adding Motion components, another controller, or a reusable animation service.
- `components/about-history.module.css` owns chip presentation and wrapping. Do not introduce global easing tokens for one unchanged curve.
- Keep the decorative overlays `aria-hidden="true"` and `pointer-events: none`. Keep real chip accessibility and earned-state behavior intact.

## Steps

1. Re-read the listed source and current tests; the working tree contains changes beyond the commit stamp. Preserve those changes, especially the plain photo crossfade and photo-word interactions.
2. Extend each existing geometry record with the selected last nonempty source fragment and computed initial scale. Complete all layout/style reads for all new labels before inserting any overlay or starting any animation. Do not measure inside a per-frame callback.
3. Keep immediate earning and every existing skip path (overdue, reduced/hidden environment, absent WAAPI, invalid geometry). Invalid source geometry must never leave a chip hidden forever.
4. Apply the exact two-keyframe visible-copy transfer above. Preserve the flight map, completion identity guard, pause/resume effect, and `settle` lifecycle.
5. Extend focused browser coverage to inspect a paused flight at controlled times. Add a narrow-width case where a multiword source actually wraps; assert this precondition so the case cannot silently stop exercising the defect. Test-only viewport/typography adjustments may force wrapping without changing production copy.
6. Run the checks below, record the transfer, and inspect the source-to-chip relationship before reporting completion. If same-origin labels obscure each other during stagger, report that observed limitation rather than adding an unapproved fan-out effect.

## Out of scope

- Story copy, photo motion, photo previews, word-reveal timing, pause indicator, and chapter navigation.
- Moving the stack back to the page bottom, changing flex-wrap, removing reserved slots, or hiding/moving original prose.
- A literal text morph for labels whose wording differs from the source.
- New dependencies, springs, per-frame React updates, or broader animation cleanup.

## Verification

### Automated

- [ ] `npx tsc --noEmit`
- [ ] `npx eslint components/about-history.tsx tests/e2e/about-playback.spec.ts`
- [ ] `npx vitest run tests/unit/pages/about-history.test.tsx tests/unit/pages/about-page-tech-stack.test.tsx`
- [ ] With the existing dev server available: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/about-playback.spec.ts --workers=2`
- [ ] `git diff --check`

### Behavior

- [ ] Freeze a flight at local time zero after its stagger delay: opacity is 1, its center matches the chosen source fragment within 1 CSS pixel, and initial scale matches the specified formula.
- [ ] Force a source phrase to span multiple nonempty client rects. Its origin matches the last fragment, not the union rectangle's center.
- [ ] Near the end of the flight, verify its center and bounds approach the reserved destination; after completion the overlay is gone and the real chip is visible with no geometry jump.
- [ ] Multiple labels from “interfaces” still all arrive once, in the existing order. Repeated labels are not recollected.
- [ ] Pause during travel, including during a stagger delay: current time stays fixed. Resume continues from that time.
- [ ] Resize, scroll, replay, chapter selection, font changes, unmount, and enabling reduced motion leave no orphan overlay or permanently hidden earned chip.
- [ ] With reduced motion enabled before loading, manual chapter selection still earns chips without any spatial flight.
- [ ] At widths 320, 390, 820, and 1440 CSS pixels, prose stays fixed and chips wrap inside the text column. The stack remains below text and above the photograph on mobile.

### Feel

- [ ] Record normal-speed and slowed playback; scrub source, first visible frame, halfway, and arrival. The copy must read as traveling from text into the stack rather than appearing midway.
- [ ] Inspect desktop and narrow mobile, including a wrapped phrase and a source supplying several labels. Check that the larger initial copy does not make the prose difficult to read.
- [ ] Test pause/resume and scrolling on a physical touch device if available; clearly report if only emulation was possible.
- [ ] Compare the recording with the current implementation before calling it an improvement. No source change was made or visual result verified during this planning pass.

## Implementation review — 2026-10-30

Implemented in `components/about-history.tsx`, with two new focused cases in `tests/e2e/about-playback.spec.ts`. The native WAAPI transfer now starts fully visible, uses the specified font-size scale and last nonempty inline fragment, and preserves the original timing and lifecycle. Skip paths earn immediately before taking geometry/style measurements.

Review verdict: **Approve for the current layout.** Motion remains transform/opacity only; existing cancellation, pause/resume, and reduced-motion/manual behavior are preserved. Controlled start/middle/end screenshots and natural mobile starts were inspected. Natural 320/390 transfers, including labels sharing an origin, fit the viewport. Same-origin copies briefly overlap during the existing stagger, as anticipated; no extra fan-out was added.

Verification: TypeScript, targeted ESLint, and whitespace checks passed. All 12 focused unit tests passed on a single-worker rerun (`--testTimeout=30000`; actual tests completed under 3 seconds each). The two new geometry cases passed repeatedly. The full playback suite initially passed 13/14 under host load; the existing short-flight freeze case then passed in isolation, verifying pause/resume and resize/selection cleanup. No physical-device check was performed.

Known boundary: the deliberately narrowed wrapping fixture can put part of a full-width copy beyond the viewport when the final text fragment is near the left edge. Exact source-center anchoring is retained as specified; natural 320/390 content stays in bounds. Wider typography/zoom combinations have not been exhaustively checked. Screenshots: `/tmp/about-transfer-{1440,390}-{start,middle,end}.png`, `/tmp/about-transfer-{320,390}-natural.png`, and `/tmp/about-transfer-{320,390}-interfaces.png`.
