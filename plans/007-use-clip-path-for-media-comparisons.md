# Comparison Clip-Path Reveal Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans, or superpowers:subagent-driven-development when delegation is requested, to execute this task. Track steps with the checkboxes below.

**Goal:** Reveal either comparison source on hover by moving a clipping boundary while keeping the media's size, position, and crop constant.

**Architecture:** Keep the existing comparison frame and its two fixed 50% panes as stationary pointer targets. Give each pane one visual wrapper spanning the entire frame; place Original above My Mimesis and animate only Original's `clip-path`. This uses native CSS and the current rendering boundary, with no React hover state or duplicated media elements.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS Modules, native CSS `clip-path`/`:has()`, Vitest, Playwright.

**Spec:** The user's requested clip-path replacement and the design contract below supersede the flex-expansion mechanism in [the previous comparison design](../docs/superpowers/specs/2026-04-08-mimesis-autoplay-case-study-layout-design.md). Preserve its hover-to-full-source behavior, default Original-left/My-Mimesis-right ordering, and fixed outer frame.

- **Base commit:** `c0f5058`, plus the current uncommitted working tree inspected on 2026-10-05, including completed plans 003–006.
- **Status:** Done; task and final integration reviews approved (2026-10-05).
- **Scope:** Two existing source files, two existing test files, one new browser-test file, and the plan index.

## Design contract

This is a focused change to the existing comparison interaction. Use the same selection behavior: a settled 50/50 view at rest, Original fully revealed when hovering the left half, My Mimesis fully revealed when hovering the right half, and a return to 50/50 when leaving the frame.

Both sources occupy the same full-frame canvas throughout. In the default split, the left half of Original and the right half of My Mimesis are visible in that shared coordinate system. This changes the resting crop from two independently centered half-width panes to matching positions in two full-width visuals. That alignment is intentional and prevents the current crop/scale change during expansion.

The two hover targets stay 50% wide even when one source is fully revealed. Crossing the midpoint must select the other source immediately; an expanded visual must never intercept that pointer or make the other half unreachable. Labels identify the selected destination, with Original anchored left and My Mimesis anchored right. Both labels appear in the split state; only the selected label appears in a full-source state.

## Global constraints

- Keep the outer frame's current dimensions: 18rem default height, 24rem desktop height at `min-width: 860px`, and existing portrait height/width rules and inline aspect ratio.
- Keep `object-fit: cover`, `object-position: 50% 50%`, and both media boxes constant during hover. Animate no `width`, `height`, `flex-basis`, `flex-grow`, or `transform`.
- Keep the existing 220ms duration. Use `cubic-bezier(0.645, 0.045, 0.355, 1)` for the on-screen boundary movement; declare the transition in the base enhanced state so reversals retarget from the current clip.
- Hover selection requires `(hover: hover) and (pointer: fine)`. Under `prefers-reduced-motion: reduce`, selection changes instantly with no clip tween. Touch retains the static 50/50 presentation.
- Preserve media sources, accessible labels, captions, video nodes and playback/preload policy, figure observer targets, row reveal logic, and lightbox controls from plans 003–006.
- Keep the current passive panes and static accessible media descriptions. This task introduces no new focus targets or keyboard/touch controls. Full-source keyboard/touch selection would be a separate interaction design.
- Unsupported clip-path or `:has()` browsers keep the readable static side-by-side layout, with no old flex expansion.
- Add no dependency, custom animation hook, pointer-position state, `requestAnimationFrame` production loop, or unconditional `will-change`.

## Current behavior and cause

Re-read source locations before execution because other working-tree changes may move these lines:

| File | Current lines | Responsibility |
| --- | --- | --- |
| `components/project-detail.tsx` | 396–427 | Comparison image/video rendering |
| `components/project-detail.tsx` | 452–482 | Two panes, media, and labels inside the frame |
| `components/project-detail.module.css` | 195–235 | Frame, flex panes, media sizing, labels |
| `components/project-detail.module.css` | 430–444 | Hover flex expansion |
| `components/project-detail.module.css` | 476–478 | Reduced-motion transition suppression |
| `tests/unit/style/project-detail-media-layout.test.ts` | 44–68 | Assertions that currently require flex expansion |
| `tests/unit/components/project-detail.test.tsx` | 555–635 | Existing paired-video labels, nodes, and playback ownership |

Current CSS:

```css
.mediaComparisonPane {
  flex: 1 1 50%;
  min-width: 0;
  overflow: hidden;
  position: relative;
}

@media (hover: hover) and (pointer: fine) {
  .mediaComparisonPane {
    transition: flex-basis 220ms ease, flex-grow 220ms ease;
  }
  .mediaComparisonFrame:hover .mediaComparisonPane {
    flex-basis: 0%;
    flex-grow: 0;
  }
  .mediaComparisonFrame .mediaComparisonPane:hover {
    flex-basis: 100%;
    flex-grow: 1;
  }
}
```

Changing pane width changes the media element's box. `object-fit: cover` then recalculates its crop and can change its scale, producing the apparent zoom. `clip-path` should operate on fixed-size visuals; applying it to the current resizing panes would leave the cause intact.

## Task 1: Replace flex expansion with a fixed-canvas mask

**Files:**

- Modify: `components/project-detail.tsx`, only comparison wrappers and comparison image `sizes`.
- Modify: `components/project-detail.module.css`, only comparison pane/visual/label/hover rules.
- Modify: `tests/unit/style/project-detail-media-layout.test.ts`, comparison-specific expectations.
- Modify: `tests/unit/components/project-detail.test.tsx`, a small wrapper/media-node regression in the existing comparison test.
- Create: `tests/e2e/project-comparison-clip.spec.ts`.
- Update after verification: `plans/README.md`, plan 007 status and evidence.

**Interfaces:** Preserve `ProjectDetailProps`, `ProjectMediaItem`, `data-media-role="original" | "mimesis"`, `data-comparison-index`, and the existing `renderComparisonMedia` signature. Add only `.mediaComparisonVisual` to the CSS Module. Its wrapper has no accessible role or hidden attribute; the existing media labels remain accessible. Existing figure mouse-enter and visibility observers still own playback.

### Step 1: Add a behavioral regression and establish RED

- [x] Create the new Playwright file with the test below. At rest and after hovering either half, both videos must have the full frame's bounding box. This fails against the current half-width media, and also catches an incomplete replacement that continues resizing the media.

```ts
import { expect, test } from "@playwright/test";

for (const width of [1440, 390]) {
  test(`comparison canvases stay fixed at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/projects");
    await page.getByRole("button", { name: "Side Projects" }).click();
    await page.getByRole("button", { name: /mimesis/i }).click();
    const figure = page.locator('figure[data-media-comparison="true"]').first();
    const frame = figure.locator(":scope > div");
    const original = frame.locator('[data-media-role="original"]');
    const mimesis = frame.locator('[data-media-role="mimesis"]');
    await frame.scrollIntoViewIfNeeded();
    await expect(page.locator(".page-reveal-body")).toHaveCSS("opacity", "1");
    await expect(page.getByLabel("Mimesis project details")).toHaveCSS("opacity", "1");
    await expect(figure).toHaveCSS("opacity", "1");
    const box = await frame.boundingBox();
    if (!box) throw new Error("Comparison frame must be visible");

    const assertGeometry = async () => {
      const current = await frame.boundingBox();
      if (!current) throw new Error("Frame disappeared");
      for (const key of ["x", "y", "width", "height"] as const) {
        expect(current[key]).toBeCloseTo(box[key], 1);
      }
      for (const pane of [original, mimesis]) {
        const target = await pane.boundingBox();
        const media = await pane.locator("video").boundingBox();
        if (!target || !media) throw new Error("Comparison target/media missing");
        expect(target.width).toBeCloseTo(box.width / 2, 1);
        for (const key of ["x", "y", "width", "height"] as const) {
          expect(media[key]).toBeCloseTo(box[key], 1);
        }
      }
    };

    await assertGeometry();
    // A desktop pointer supports the hover enhancement even at a narrow viewport.
    await original.hover();
    await expect(original.locator(":scope > div")).toHaveCSS(
      "clip-path", /^inset\(0px(?: 0px){0,3}\)$/,
    );
    await assertGeometry();
    await mimesis.hover();
    await expect(original.locator(":scope > div")).toHaveCSS(
      "clip-path", "inset(0px 100% 0px 0px)",
    );
    await assertGeometry();
    await page.mouse.move(box.x + box.width + 8, box.y + box.height / 2);
    await expect(original.locator(":scope > div")).toHaveCSS(
      "clip-path", "inset(0px 50% 0px 0px)",
    );
    await assertGeometry();
  });
}
```

- [x] Run `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/project-comparison-clip.spec.ts --project=chromium --workers=1`. Record the expected media-width failure. Reuse the existing server if it is still running; otherwise use the standard Playwright web-server configuration. Do not stop an existing development server.

### Step 2: Give each pane a constant visual canvas

- [x] Wrap only each `renderComparisonMedia(...)` call in a visual div. Keep the label as a sibling, anchored to the fixed pointer pane. Original's target markup is:

```tsx
<div
  className={styles.mediaComparisonPane}
  data-media-role="original"
  aria-label={getMediaAccessibilityLabel(item.referenceMedia, "Original preview")}
>
  <div className={styles.mediaComparisonVisual}>
    {renderComparisonMedia(item.referenceMedia, {
      preload: isActiveComparison ? "auto" : "metadata",
    })}
  </div>
  <span className={styles.mediaComparisonLabel}>{item.referenceMedia.label}</span>
</div>
```

My Mimesis's target markup is:

```tsx
<div className={styles.mediaComparisonPane} data-media-role="mimesis" aria-label="My Mimesis">
  <div className={styles.mediaComparisonVisual}>
    {renderComparisonMedia(item, {
      preload: isActiveComparison ? "auto" : "metadata",
    })}
  </div>
  <span className={styles.mediaComparisonLabel}>My Mimesis</span>
</div>
```

- [x] Update only the comparison `Image`'s `sizes` from `(max-width: 720px) 50vw, 25vw` to `(max-width: 859px) 100vw, 50vw`. Its rendered canvas now spans the whole media column. Keep `fill`, `unoptimized`, `src`, and `alt`; do not alter standalone-image sizing or video elements.

### Step 3: Replace the comparison CSS

- [x] Retain frame styling/height rules. Replace the base pane flex shorthand with `flex: 0 0 50%`, retaining `min-width: 0`, `overflow: hidden`, and `position: relative`. Add the base visual and label additions below. These are also the static fallback if enhanced clipping is unsupported.

```css
.mediaComparisonVisual {
  background: var(--surface);
  height: 100%;
  pointer-events: none;
  position: relative;
  width: 100%;
}

.mediaComparisonLabel {
  /* Retain the existing typography, background, radius, and offsets. */
  pointer-events: none;
  z-index: 2;
}

.mediaComparisonPane[data-media-role="mimesis"] .mediaComparisonLabel {
  left: auto;
  right: 0.5rem;
}
```

- [x] Remove the old flex-basis/flex-grow hover block entirely. Add this enhancement; the full visual width is twice its unchanged 50% pointer pane. The right pane's `right: 0` aligns its full canvas with the left pane's canvas. Pane ancestors must retain `z-index: auto` so they do not isolate the two visual layers from one another.

```css
@supports (clip-path: inset(0 50% 0 0)) and selector(:has(*)) {
  .mediaComparisonFrame {
    isolation: isolate;
  }

  .mediaComparisonPane {
    overflow: visible;
  }

  .mediaComparisonVisual {
    height: 100%;
    left: 0;
    position: absolute;
    top: 0;
    width: 200%;
  }

  .mediaComparisonPane[data-media-role="original"] .mediaComparisonVisual {
    clip-path: inset(0 50% 0 0);
    z-index: 1;
  }

  .mediaComparisonPane[data-media-role="mimesis"] .mediaComparisonVisual {
    left: auto;
    right: 0;
    z-index: 0;
  }

  @media (hover: hover) and (pointer: fine) {
    .mediaComparisonFrame:has(.mediaComparisonPane[data-media-role="original"]:hover)
      .mediaComparisonPane[data-media-role="original"] .mediaComparisonVisual {
      clip-path: inset(0 0 0 0);
    }

    .mediaComparisonFrame:has(.mediaComparisonPane[data-media-role="mimesis"]:hover)
      .mediaComparisonPane[data-media-role="original"] .mediaComparisonVisual {
      clip-path: inset(0 100% 0 0);
    }

    .mediaComparisonFrame:has(.mediaComparisonPane[data-media-role="original"]:hover)
      .mediaComparisonPane[data-media-role="mimesis"] .mediaComparisonLabel,
    .mediaComparisonFrame:has(.mediaComparisonPane[data-media-role="mimesis"]:hover)
      .mediaComparisonPane[data-media-role="original"] .mediaComparisonLabel {
      opacity: 0;
    }
  }

  @media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
    .mediaComparisonPane[data-media-role="original"] .mediaComparisonVisual {
      transition: clip-path 220ms cubic-bezier(0.645, 0.045, 0.355, 1);
    }
  }
}
```

Only one mask moves, so no independently animated seam can open a gap between the two sources. The background on each visual prevents transparency in Original from revealing My Mimesis underneath it. `pointer-events: none` on the media wrappers and labels leaves hit testing to the unchanged half-width panes. The existing `:has()` rules in `app/globals.css` establish the repository's native CSS convention; no JavaScript selector state is needed.

- [x] Replace the obsolete reduced-motion `.mediaComparisonPane { transition: none; }` rule with `.mediaComparisonVisual { transition: none; }` in the existing reduce block. Leave all row-reveal and other reduced-motion rules intact. Base labels use no transition, so label changes are immediate in both preference modes.

### Step 4: Verify interaction, sizing, and ownership

- [x] Update the style test named `expands hovered comparison media halves without resizing the outer frame` to describe fixed pointer halves and clip-path reveal. Require `flex: 0 0 50%`, a visual wrapper, 200% enhanced visual width, original inset mask states, the compound support guard, the three-condition transition gate, and reduced-motion visual transition suppression. Remove assertions that require flex expansion. Keep unrelated portrait/layout/lightbox/rhythm checks. Retain media fill/object-fit assertions, since those now apply inside each visual canvas.
- [x] In the existing comparison component test, assert each role pane has one direct visual div containing its existing single video and one direct label sibling; retain source, label, no-extra-tabindex, observer-count, active-pair, and preload assertions. Do not duplicate media to create the overlay.
- [x] Add browser cases that check `elementFromPoint` belongs to the left/right pane at 25%/75% of the frame, both before and after full-source selection. Move directly across the midpoint without leaving the frame. The selected mask and label must switch; the same targets and full-width video boxes remain stationary.
- [x] During a clip transition, sample frame/pane/media bounding boxes on consecutive animation frames: dimensions and coordinates must match the settled baseline. Reverse direction before 220ms completes and verify the new transition starts from the sampled intermediate clip; use CSS transition inspection or animation-frame samples, with no production timing loop or keyframes.
- [x] Add reduced-motion desktop cases: hover still selects either full source, with `transition-duration: 0s`; restoring normal motion leaves all box dimensions unchanged. Add touch-emulated cases using `hasTouch: true`, `isMobile: true`, and viewport 390×844: confirm the fine-hover query is false, synthetic hover/tap keeps Original's default 50% mask and both labels visible, and no new focusable controls appear.
- [x] Verify both image and video comparison rendering. Production Mimesis supplies videos; use the existing component-test fixture pattern to create an image-reference comparison for wrapper/src/alt checks, and inspect a temporary browser fixture if raster seam QA needs deterministic imagery. Do not add fixture projects or assets to production data.
- [x] Run `npx vitest run tests/unit/components/project-detail.test.tsx tests/unit/style/project-detail-media-layout.test.ts tests/unit/style/project-motion-consistency.test.ts`. Run the new browser file together with `tests/e2e/project-detail-reveal.spec.ts` and `tests/e2e/project-detail-controls.spec.ts` using the existing-server override and `--project=chromium --workers=2`. Run targeted ESLint on changed TS/TSX/test files and `npx tsc --noEmit`.
- [x] Compare compiler diagnostics with the documented baseline in [the plan index](README.md#final-verification--2026-10-05); introduce no new errors. The unrelated project-reopen expectation and existing type failures are outside this change. Preserve the dirty working tree and stage/commit only if requested.
- [x] Update plan 007 status and actual verification evidence in `plans/README.md` after review; do not mark checks passed without fresh results.

## Visual and performance acceptance

- [x] Record default → Original → My Mimesis → default. Scrub the recording: source objects stay at the same size/position; only the reveal edge moves. Verify the selected label and corner rounding at desktop and narrow widths.
- [x] Inspect the midpoint for a background sliver or mismatched canvas registration, including odd frame widths where 50% lands on a fractional CSS pixel. The single mask should cover the base without an exposed seam.
- [ ] Inspect Chrome and Safari/WebKit where available. Clip-path avoids layout resizing, but GPU/compositor handling of masked video varies by browser. Use a short performance recording if visible jank appears; do not claim guaranteed hardware acceleration from the CSS property alone.
- [x] Leave touch at the static split and verify existing captions, image lightbox, Back/Close, and video activation still work. Document emulation versus physical-device checks accurately.

## Out of scope

Continuous cursor-following masks, draggable divider/slider handles, synchronized seeking, new playback controls or posters, asset changes, hover state in React, general media refactoring, hero timing, and other animation plans.

## Verification status — 2026-10-05

Implemented with `gpt-6.1-sol` subagents at medium reasoning. Task and final integration reviews approved with no blocking findings. The production change is limited to comparison wrappers/image sizing and CSS. Existing playback, row reveals, lightbox and control behavior remain intact.

### Evidence

- RED before source edits: both initial geometry cases failed because videos occupied half-width panes (294px vs 588px desktop; 179px vs 358px narrow).
- Chromium: **24/24 passed** across the new comparison file and existing reveal/control files. A final comparison-only rerun passed **7/7**. Checks cover fixed full-frame boxes, stationary half targets, direct crossing, labels, actual intermediate/reversed CSS transitions, reduced motion and touch emulation.
- Focused comparison units: **4/4 passed**. The prescribed three-file unit command passed **31/32**. Its remaining intro-hiding selector assertion also failed against the captured preimplementation test: existing shared CSS appends the slides-link selector. That unrelated test and CSS were preserved.
- Targeted ESLint and `git diff --check` passed. Typecheck reports exactly the **five existing diagnostics**, identical to the captured baseline; no new diagnostics.
- Recorded and scrubbed desktop/narrow production comparison cycles; inspected screenshots and deterministic browser-only seam imagery. At the odd 359px frame, one fractional-edge antialias pixel lies between the source colors; no background gap was observed. Media crop/position remains constant while the reveal moves.
- Unrelated initial file contents match captured hashes. Changes remain uncommitted; the existing development server on port 3000 was reused and left running.

Browser command:

```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/project-comparison-clip.spec.ts tests/e2e/project-detail-reveal.spec.ts tests/e2e/project-detail-controls.spec.ts --project=chromium --workers=2
```

Unit command:

```sh
npx vitest run tests/unit/components/project-detail.test.tsx tests/unit/style/project-detail-media-layout.test.ts tests/unit/style/project-motion-consistency.test.ts
```

### Limits and review notes

Chromium was the only installed browser engine. Safari/WebKit and physical-device checks were not performed; touch used mobile emulation. The static unsupported-browser fallback was checked in the stylesheet, without a legacy browser runtime. No visible jank prompted a performance trace, and compositor acceleration is not assumed.

Browser runner output includes existing `NO_COLOR`/`FORCE_COLOR` environment warnings. The unrelated baseline unit assertion and TypeScript failures remain. Repository-wide tests and a production build were not run.

Detailed reports, test logs, screenshots and recordings remain in the ignored `.superpowers/sdd/007-use-clip-path-for-media-comparisons/` workspace because this work is uncommitted.
