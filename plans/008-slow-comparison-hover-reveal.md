# 008 — Slow the comparison hover reveal

- **Commit:** `c0f5058`, plus current uncommitted work including plan 007 and the decorative divider.
- **Severity:** MEDIUM
- **Category:** Easing & duration; cohesion
- **Scope:** Three existing source/test files, this plan and the plan index.
- **Status:** Done; motion review approved, manual Chromium inspection completed (2026-10-05).

## Problem

The user reports that the comparison boundary moves too fast on hover. The current 220ms transition moves from the center to an edge, or across the full frame when switching sources, with a strong acceleration through the middle. The divider fades over the same short interval.

Duration should account for travel distance. This is a deliberate reveal on a portfolio, rather than a small button hover. Use 300ms as the approved tuning point and inspect its feel; the code alone cannot establish that this duration feels right.

## Where

| File | Current lines | Responsibility |
| --- | --- | --- |
| `components/project-detail.module.css` | 521–529 | Gated divider transform/fade and Original clip transitions |
| `tests/unit/style/project-detail-media-layout.test.ts` | 55 | Exact clip transition declaration expectation |
| `tests/e2e/project-comparison-clip.spec.ts` | 121, 185 | Exact computed normal-motion duration expectations |

### Current code

```css
@media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
  .mediaComparisonFrame::after {
    transition:
      transform 220ms cubic-bezier(0.645, 0.045, 0.355, 1),
      opacity 220ms ease;
  }

  .mediaComparisonPane[data-media-role="original"] .mediaComparisonVisual {
    transition: clip-path 220ms cubic-bezier(0.645, 0.045, 0.355, 1);
  }
}
```

## Target

```css
@media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
  .mediaComparisonFrame::after {
    transition:
      transform 300ms cubic-bezier(0.645, 0.045, 0.355, 1),
      opacity 300ms ease;
  }

  .mediaComparisonPane[data-media-role="original"] .mediaComparisonVisual {
    transition: clip-path 300ms cubic-bezier(0.645, 0.045, 0.355, 1);
  }
}
```

**Why these values:** 300ms gives the same travel about 36% more time than 220ms. Retain `cubic-bezier(0.645, 0.045, 0.355, 1)` for movement already on screen. Divider movement and clipping remain identical in duration and curve, keeping the line attached to the reveal edge during interruptions. The decorative fade retains `ease` and shares the 300ms duration.

## Conventions to follow

Use the current comparison block in `components/project-detail.module.css` as the exemplar: explicit properties, base transitions, native CSS support guard, and normal-motion/fine-pointer/hover gates. Keep the existing standalone reduced-motion `.mediaComparisonVisual` override. No new token or abstraction is needed for this local timing adjustment.

## Steps

1. Capture the current owned-file contents before editing; preserve all prior uncommitted changes.
2. Change only the three comparison transition durations from `220ms` to `300ms`.
3. Update the existing unit declaration expectation to `clip-path 300ms cubic-bezier(0.645, 0.045, 0.355, 1)`.
4. Update both existing browser computed-duration expectations from `0.22s` to `0.3s`. Keep the deterministic 90ms intermediate sample; it remains inside the transition. Add no new tests.
5. Inspect a manual browser recording/preview of split → Original → My Mimesis → split, including an interrupted change. Reuse the existing development server on port 3000; do not stop it.
6. Review the incremental diff, inspect pointer/reduced-motion gates, and update this plan/index with actual evidence.

## Out of scope

Drag interaction, new controls, hover selection policy, divider styling, media sizing/crop, labels, playback, row reveals, lightbox/Back/Close, other motion timings, dependencies, staging and commits. Plan 007 remains the historical implementation record; this plan supersedes only its 220ms duration requirement.

## Verification

- [x] Incremental source diff contains exactly three duration replacements; curves and gates stay intact.
- [x] Existing unit/browser expectations match the new 300ms target.
- [x] Review confirms fixed media geometry and unchanged pointer ownership by unchanged implementation.
- [x] Inspect actual normal-motion computed transition durations in a manual browser preview.
- [x] Record and scrub hover selection/return and a reversal, checking divider/mask registration.
- [x] Confirm reduced motion still selects instantly and touch retains the centered static split through existing gates; document any runtime inspection separately.
- [x] Unrelated initial files remain unchanged; whitespace checks pass.

Automated test suites are not run for this follow-up unless requested. No passing test claim is carried forward from the earlier implementation to this new source. Existing baseline unit/type failures documented in the plan index are outside this change. Browser feel checks use Chromium where installed; physical-device and WebKit checks must not be claimed without evidence.

## Execution evidence

Implemented by a `gpt-6.1-sol` subagent at medium reasoning. The incremental delta is exactly three CSS duration substitutions and three existing test expectation substitutions. No other source behavior changed.

### Motion review

| Before | After | Why |
| --- | --- | --- |
| Mask/divider movement and fade finish in 220ms | All three finish in 300ms; movement retains the existing cubic curve | More time for the large reveal distance, with the divider and mask synchronized |

**Approve:** duration is justified by reveal distance and the user's reported rushed feel. Base CSS transitions retain interruption support; pointer/motion/support gates and fixed media geometry remain intact. The adjusted feel remains a user judgment rather than a guarantee from source review.

### Manual preview evidence

- Computed normal-motion mask duration: `0.3s`; divider transform and opacity: `0.3s, 0.3s`.
- Recorded 386 samples retain one constant frame box. Calculating the mask edge and divider center from those samples gives a maximum mismatch of approximately `0.00072px`, consistent with serialization rounding.
- Native transition scrub at 90ms and reversal screenshots were inspected. The reversed mask begins from its intermediate clip.
- Reduced-motion mask/divider durations are `0s`; Original/My Mimesis still select fully.
- Chromium mobile touch emulation keeps the 50% mask before and after taps, with both labels visible and no transitions.
- The executor recorded the selection sequence and inspected a 20fps scrub sheet. Recording capture contains resize/blank artifacts around screenshots; runtime geometry samples remain constant, so those artifacts are not claimed as page motion.
- `git diff --check` passed. Hash comparisons confirm unrelated initial files remain unchanged. Work remains uncommitted; the existing port-3000 development server was left running.

No automated tests, typecheck, build or installs were run. Updated assertions were reviewed statically. WebKit and physical-device checks were not performed; touch results are emulation.

Report, incremental diff, computed observations, recording and screenshots are in the temporary executor workspace `/var/folders/qw/1w97cq257kb6qm50hvymct2c0000gn/T/comparison-hover-300ms-m8e5qruh/`. The detailed report is `report.md`; the runtime observations are `observations.json`.
