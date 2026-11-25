# 028 — Preserve paper geometry while overlapping

- **Commit:** f1d907a
- **Severity:** HIGH
- **Category:** Physicality; cohesion and spatial consistency
- **Estimated scope:** Three production files plus existing browser geometry checks
- **Status:** Ready; source unchanged by this audit
- **Execute before:** 029

## Problem

The papers change size before they move. The current position-only layout projection compensates for position but deliberately does not interpolate dimensions. The enclosing article simultaneously narrows from its full width to 40rem, and the paper padding/minimum height also change. This produces a visible edge pop and immediate paragraph reflow, followed by a smooth slide of the already-resized sheet.

At 1440px on Sellpath, the first sampled frame at 7.6ms changed each sheet from 584×2121px to 632×2216.72px. The original's x position had moved only 0.31px. The reverse direction shrank it in the first 0.6ms. See [baseline measurements and recordings](028-paper-transition-evidence/README.md). This is measured geometry discontinuity; no dropped-frame diagnosis is asserted.

## Recon and audit coverage

Next.js 16, React 19, Framer Motion 12 and CSS. The focus is the Split/Layered interaction and the associated header/disclosure; other pages are not part of this audit. Occasional pointer toggles explain spatial relationships; keyboard input is immediate. Personality is restrained editorial paper.

The user deliberately chose 600ms `cubic-bezier(0.645, 0.045, 0.355, 1)`, equal paper heights, no text scaling, a centered single-sheet composition and a top-right toggle. Preserve these choices. Plan 027's coating fade is already implemented and is not reported as a missing feature.

| Audit category | Result |
| --- | --- |
| Purpose/frequency | Useful on occasional pointer input; keyboard gating exists. |
| Easing/duration | Preserve the explicitly selected 600ms curve. |
| Physicality/origin | HIGH: measured dimension snap before movement. |
| Interruptibility | Use native CSS transitions from current values; pair the existing coating fade with the same owner/curve. |
| Performance | No frame-rate claim; animate only transform/opacity, never dimensions or blur. |
| Accessibility | Preserve native controls, inert covered overview, focus retention and runtime reduced-motion checks. |
| Cohesion/spatial consistency | Size and position currently change on different timelines; mobile flight is plan 029. |
| Missed opportunities | None recommended; extra lift, rotation or bounce would distract from the correction. |

## Where and current code

Re-read locations:

- `components/project-detail.module.css:8–14`: full-width article becomes `max-width: 40rem` in Layered View.
- `components/project-behind-story.tsx:47–58`: both papers use `layout="position"` with 0.6-second transitions.
- `components/project-behind-story.module.css:32–41,93–104`: mode-dependent columns, margins, padding and minimum height.

```css
.panel[data-paper-layout="layered"] { max-width: 40rem; }
.note[data-story-layout="split"] .overview,
.note[data-story-layout="split"] .story { grid-area: auto; margin: 0; }
```

```tsx
<motion.div layout="position"
  transition={{ duration: animateLayout && !shouldReduceMotion ? 0.6 : 0,
    ease: [0.645, 0.045, 0.355, 1] }}>
```

## Target

Keep the desktop layout's two equal columns, sheet widths, heights and print margins identical in both modes. Overlap by translating the real sheets into the center. The article remains the stable available-width frame; the visible papers and header form the compact centered composition. This avoids observers, frozen content clones, scaling text or interpolating layout dimensions.

1. Give `.panel[data-paper-layout]` `max-width: 82rem`, retain width 100% and auto inline margins. Remove the layered article's 40rem maximum.
2. Keep the header full width in Split View. At widths ≥1000px, Layered View gives only the header `width: calc((100% - 2rem) / 2 + 0.5rem)` and auto inline margins. Its title/domain/toggle and summary remain the existing elements with their current position transition. At ≤999px keep header width 100%.
3. At widths ≥1000px, use two equal columns with a 2rem gap for **both** modes. Explicitly put overview at grid row 1 / column 1 and story at row 1 / column 2. Set both margins to 0, min-height to 68cqi and padding to `clamp(1.5rem, 2.75cqi, 3rem)` in both modes. Align items stretch. Replace the mode-dependent desktop rules instead of accumulating competing overrides; `.note[data-story-layout]` selectors can match the current state-selector specificity.
4. Split transform: `translateX(0)` on both sheets. Layered transforms:

```css
/* Desktop only; never apply these two-column translations below 1000px. */
.note[data-story-layout="layered"] .overview {
  transform: translateX(calc(50% + 0.75rem));
}
.note[data-story-layout="layered"] .story {
  transform: translateX(calc(-50% - 0.75rem));
}
```

Half a paper plus 0.75rem equals half the gap minus half the existing 8px registration offset. The two papers overlap with their visual union centered. At a 1200px frame, each stays 584px wide and moves by ±304px. At an 82rem frame, each is at most 40rem wide.

5. Replace only the two paper `motion` elements in `project-behind-story.tsx` with ordinary div/section elements and remove its now-unused Motion import. Preserve their children, region name, inert state, test IDs, persistent disclosure button and focus ref. Keep `animateLayout` because it still owns `data-layout-animate`.
6. Under both `(min-width: 1000px)` and `(prefers-reduced-motion: no-preference)`, transition sheet `transform` for 600ms with `cubic-bezier(0.645, 0.045, 0.355, 1)` only when `data-layout-animate="true"`. Otherwise use no transform transition. The coating's existing opacity transition already has the same duration and curve. Let the browser handle reversal shortening for both together.

**Conventions:** extend the existing `data-layout-animate` gates in `project-behind-story.module.css`; retain its MOSU palette, grain and opacity coating from plan 027. Keep header Motion ownership in `project-detail.tsx`; do not build a parallel layout controller.

## Steps

1. Capture baseline geometry and read the existing story tests.
2. Make the desktop frame/columns mode-invariant, then change only the header's compact width rule.
3. Remove paper layout projection and apply the two CSS translations.
4. Reuse the existing pointer/reduced-motion flags and material fade.
5. Update geometry assertions to the actual visible paper union rather than the article's DOM width. Preserve the centered, equal-height and stable-top requirements.
6. Implement 029 for the narrow-screen branch before reporting the whole interaction complete.

## Out of scope

No new dependencies, width/height animation, paper copies, content remount, bounce, rotation, tilt or additional blur. Do not change disclosure timing, title links, header toggle placement, media comparison or lightbox behavior. Keep unrelated About work untouched.

## Verification

- [ ] At 1440px and 1024px, before/first/150ms/300ms/after sheet widths and heights differ by less than 1px; paragraph wrapping stays unchanged.
- [ ] Both sheets retain equal height and identical document top throughout. Transform matrices keep scale x/y at 1 and translation y at 0.
- [ ] Layered visible union width is one paper plus 8px and its center is within 1px of the available frame's center. Header width follows that union.
- [ ] Do not keep assertions that require the article itself to shrink or the layered CSS transform to be `none`; assert visible geometry and matrix scale instead.
- [ ] Reverse halfway through: paper and coating retarget continuously and finish together.
- [ ] Keyboard and initial/runtime reduced-motion cases are immediate, preserve focus and retain correct final placement.
- [ ] Focused unit/story/control tests, TypeScript and targeted lint pass.
- [ ] Record both directions and scrub frame by frame. Read the first paragraph during movement: its line breaks must not change. Inspect both themes and all four projects.
- [ ] Check once on physical hardware if available; otherwise explicitly leave that feel check unclaimed.
