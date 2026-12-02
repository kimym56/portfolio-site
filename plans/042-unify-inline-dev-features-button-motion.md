# 042 — Unify the inline dev-features button motion with the portfolio's 150ms style

- **Commit:** `5a4d6d2`
- **Severity:** MEDIUM
- **Category:** Cohesion, hierarchy & spatial consistency ( plus Easing & duration, Accessibility, Purpose & frequency )
- **Estimated scope:** 1 CSS file (`components/project-detail.module.css`), ~55 lines

## Problem

The inline `Enable dev features` control at the end of the `Website` project summary currently stacks four competing micro-animations onto a 22px inline chip: inner-face press compression (`100ms`/`150ms`), 12px `CodeXml` SVG path splitting (`150ms`), status-dot scaling (`180ms`), and an `Off`/`On` blur-scale morph (`180ms`). Across the rest of the portfolio (`components/site-header.module.css`, `components/project-detail.module.css`, `components/project-papers.module.css`), inline and header controls use a single `150ms` timing family (`150ms ease` for color/border/background and `150ms cubic-bezier(0.25, 0.46, 0.45, 0.94)` for `:active` `scale(0.97)` press). In addition, `.devFeatureBadge::before` declares a `transform` transition outside `@media (prefers-reduced-motion: no-preference)`, and translating individual SVG paths by `±1px` inside a 12px icon reads as jitter rather than deliberate layer separation.

## Where

| File | Lines | What's there |
| --- | --- | --- |
| `components/project-detail.tsx` | 652–672 | Inline `Enable dev features` button markup inside `.summary` (read-only; keep stacked `Off`/`On` spans for width stability) |
| `components/project-detail.module.css` | 314–467 | `.devFeatureFace`, `.devFeatureBadge`, `.devFeatureStateOff`/`.devFeatureStateOn`, and hover/press media gates |

### Current code

```css
/* components/project-detail.module.css:314–467 */
.devFeatureFace {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  height: 1.375rem;
  padding: 0 0.5rem;
  border: 1px solid var(--border);
  border-radius: inherit;
  corner-shape: inherit;
  background: var(--surface);
  color: inherit;
  box-shadow: 0 1px 2px rgb(0 0 0 / 4%);
  transition: color 150ms ease, background-color 150ms ease, border-color 150ms ease, box-shadow 150ms ease;
}

.devFeatureButton[aria-pressed="true"] .devFeatureFace {
  color: var(--text);
  background: var(--surface-soft);
  border-color: color-mix(in srgb, var(--text) 25%, var(--border));
}

.devFeatureButton:active .devFeatureFace {
  color: var(--text);
  background: color-mix(in srgb, var(--text) 8%, var(--surface));
  box-shadow: inset 0 1px 2px rgb(0 0 0 / 10%);
}

.devFeatureIcon {
  flex-shrink: 0;
  overflow: visible;
}

.devFeatureBadge {
  display: inline-grid;
  grid-template-columns: auto auto;
  align-items: center;
  gap: 0.25rem;
  padding-left: 0.375rem;
  border-left: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 0.6875rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  transition: color 150ms ease, border-color 150ms ease;
}

.devFeatureBadge::before {
  content: "";
  width: 0.3125rem;
  height: 0.3125rem;
  border-radius: var(--radius-full);
  background: color-mix(in srgb, var(--text-muted) 40%, transparent);
  transform: scale(0.85);
  transition: background-color 180ms ease, transform 180ms cubic-bezier(0.23, 1, 0.32, 1);
}

.devFeatureButton[aria-pressed="true"] .devFeatureBadge {
  color: var(--text);
  border-left-color: color-mix(in srgb, var(--text) 20%, var(--border));
}

.devFeatureButton[aria-pressed="true"] .devFeatureBadge::before {
  background: var(--text);
  transform: scale(1);
}

.devFeatureStateOff,
.devFeatureStateOn {
  grid-column: 2;
  grid-row: 1;
  transform-origin: center;
}

.devFeatureStateOn {
  opacity: 0;
  transform: scale(0.8);
  filter: blur(1.5px);
}

.devFeatureButton[aria-pressed="true"] .devFeatureStateOff {
  opacity: 0;
  transform: scale(0.8);
  filter: blur(1.5px);
}

.devFeatureButton[aria-pressed="true"] .devFeatureStateOn {
  opacity: 1;
  transform: scale(1);
  filter: blur(0px);
}

.devFeatureButton[data-reduced-motion="true"] :is(.devFeatureStateOff, .devFeatureStateOn),
.devFeatureButton[data-reduced-motion="true"] .devFeatureBadge::before {
  transform: none;
  filter: none;
  transition: none;
}

@media (hover: hover) and (pointer: fine) {
  .devFeatureButton:hover:not(:active):not(:focus-visible) .devFeatureFace {
    color: var(--text);
  }

  .devFeatureButton[aria-pressed="false"]:hover:not(:active):not(:focus-visible) .devFeatureFace {
    border-color: color-mix(in srgb, var(--text) 20%, var(--border));
  }
}

@media (prefers-reduced-motion: no-preference) {
  .devFeatureButton[data-reduced-motion="false"] :is(.devFeatureStateOff, .devFeatureStateOn) {
    transition: opacity 180ms cubic-bezier(0.23, 1, 0.32, 1),
      transform 180ms cubic-bezier(0.23, 1, 0.32, 1),
      filter 180ms cubic-bezier(0.23, 1, 0.32, 1);
  }

  @media (hover: hover) and (pointer: fine) {
    .devFeatureButton[data-reduced-motion="false"]:not(:focus-visible) .devFeatureFace {
      transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1),
        color 150ms ease,
        background-color 150ms ease,
        border-color 150ms ease,
        box-shadow 150ms ease;
    }

    .devFeatureButton[data-reduced-motion="false"]:active:not(:focus-visible) .devFeatureFace {
      transform: scale(0.97);
      transition-duration: 100ms, 150ms, 150ms, 150ms, 150ms;
      transition-timing-function: cubic-bezier(0.25, 0.46, 0.45, 0.94), ease, ease, ease, ease;
    }

    .devFeatureButton[data-reduced-motion="false"]:not(:focus-visible) .devFeatureIcon > path {
      transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1);
    }

    .devFeatureButton[data-reduced-motion="false"]:hover:not(:active):not(:focus-visible)
      .devFeatureIcon > path:first-of-type {
      transform: translateX(1px);
    }

    .devFeatureButton[data-reduced-motion="false"]:hover:not(:active):not(:focus-visible)
      .devFeatureIcon > path:nth-of-type(2) {
      transform: translateX(-1px);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .devFeatureStateOff,
  .devFeatureStateOn,
  .devFeatureBadge::before {
    transform: none;
    filter: none;
  }
}
```

## Target

Replace lines 341–467 in `components/project-detail.module.css` so the control uses a single unified `150ms` timing family (`150ms ease` for color/background/border/opacity and `150ms cubic-bezier(0.25, 0.46, 0.45, 0.94)` for inner-face press), with no SVG path splitting, no status-dot scaling, and no blur/scale morph on the `Off`/`On` text:

```css
.devFeatureIcon {
  flex-shrink: 0;
}

.devFeatureBadge {
  display: inline-grid;
  grid-template-columns: auto auto;
  align-items: center;
  gap: 0.25rem;
  padding-left: 0.375rem;
  border-left: 1px solid var(--border);
  color: var(--text-muted);
  font-size: 0.6875rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  transition: color 150ms ease, border-color 150ms ease;
}

.devFeatureBadge::before {
  content: "";
  width: 0.3125rem;
  height: 0.3125rem;
  border-radius: var(--radius-full);
  background: color-mix(in srgb, var(--text-muted) 40%, transparent);
  transition: background-color 150ms ease;
}

.devFeatureButton[aria-pressed="true"] .devFeatureBadge {
  color: var(--text);
  border-left-color: color-mix(in srgb, var(--text) 20%, var(--border));
}

.devFeatureButton[aria-pressed="true"] .devFeatureBadge::before {
  background: var(--text);
}

.devFeatureStateOff,
.devFeatureStateOn {
  grid-column: 2;
  grid-row: 1;
  transition: opacity 150ms ease;
}

.devFeatureStateOn {
  opacity: 0;
}

.devFeatureButton[aria-pressed="true"] .devFeatureStateOff {
  opacity: 0;
}

.devFeatureButton[aria-pressed="true"] .devFeatureStateOn {
  opacity: 1;
}

@media (hover: hover) and (pointer: fine) {
  .devFeatureButton:hover:not(:active):not(:focus-visible) .devFeatureFace {
    color: var(--text);
  }

  .devFeatureButton[aria-pressed="false"]:hover:not(:active):not(:focus-visible) .devFeatureFace {
    border-color: color-mix(in srgb, var(--text) 20%, var(--border));
  }
}

@media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
  .devFeatureButton[data-reduced-motion="false"]:not(:focus-visible) .devFeatureFace {
    transition: transform 150ms cubic-bezier(0.25, 0.46, 0.45, 0.94),
      color 150ms ease,
      background-color 150ms ease,
      border-color 150ms ease,
      box-shadow 150ms ease;
  }

  .devFeatureButton[data-reduced-motion="false"]:active:not(:focus-visible) .devFeatureFace {
    transform: scale(0.97);
  }
}
```

**Why these values:**
- `150ms ease` for `color`, `background-color`, `border-color`, `box-shadow`, and `opacity` matches `.backButton` (`components/project-detail.module.css:76`), `.visitLink` (`components/project-detail.module.css:229`), and `.paperTab` (`components/project-papers.module.css:338`), unifying every sub-part of the control into a single 150ms perception window.
- `150ms cubic-bezier(0.25, 0.46, 0.45, 0.94)` (`--ease-out-quad`) with `transform: scale(0.97)` on `:active` matches `.navLabel` in `components/site-header.module.css:122–131` and the `AUDIT.md` button-press recipe.
- Keeping `.devFeatureStateOff` and `.devFeatureStateOn` stacked in `grid-column: 2; grid-row: 1` with `opacity` only preserves zero width shift between `"Off"` and `"On"` while removing the competing `scale(0.8)` and `blur(1.5px)` morphs.

## Conventions to follow

- `components/site-header.module.css:122–131` (`.navLabel`) is the exemplar for a single `150ms cubic-bezier(0.25, 0.46, 0.45, 0.94)` `scale(0.97)` press on an inner child.
- `components/project-papers.module.css:336–343` (Plan 036) is the exemplar for steady-background hover feedback (`color` + unselected `border-color` over `150ms ease`).
- Keep the outer `.devFeatureButton::before` 44×44px hit area and `components/project-detail.tsx` markup unchanged.

## Steps

1. In `components/project-detail.module.css`, replace lines 341–467 with the target CSS block above.
2. Run `npx eslint components/project-detail.tsx tests/unit/components/project-detail.test.tsx` and `npx vitest run tests/unit/components/project-detail.test.tsx tests/unit/components/project-papers.test.tsx tests/unit/lib/projects.test.ts`.
3. Verify `git diff --check -- components/project-detail.module.css`.

## Out of scope

- Do not modify `components/project-detail.tsx`, `components/project-papers.tsx`, or `components/project-papers.module.css`.
- Do not change the button's inline position at the end of `.summary`, its squircle border radius, or its 44×44px `::before` hit area.
- Do not introduce any new animation library or CSS custom properties.

## Verification

**Build**
- [ ] `npx eslint components/project-detail.tsx tests/unit/components/project-detail.test.tsx` passes.
- [ ] `npx vitest run tests/unit/components/project-detail.test.tsx tests/unit/components/project-papers.test.tsx tests/unit/lib/projects.test.ts` passes.

**Behavior**
- [ ] Hovering `.devFeatureButton` on a fine pointer transitions only `color` and `border-color` over `150ms ease`; the 12px `CodeXml` paths and status dot never translate or scale.
- [ ] Pressing `.devFeatureButton` compresses `.devFeatureFace` to `scale(0.97)` over `150ms cubic-bezier(0.25, 0.46, 0.45, 0.94)` without moving the outer 44×44px hit target.
- [ ] Toggling `Off` ↔ `On` crossfades the label opacity and dot color over `150ms ease` with zero horizontal width change.
- [ ] With `prefers-reduced-motion: reduce` or `data-reduced-motion="true"`, no `transform` transition exists on any element in the control; color and opacity transitions remain intact.

**Feel**
- [ ] Scrub hover, press, and toggle in light and dark mode: all sub-parts of the chip start and finish together within 150ms as one quiet surface, matching `.visitLink` and `.navLink`.

## Notes

Keeping `Off` and `On` stacked in `grid-column: 2; grid-row: 1` is a layout-stability choice (so `"Off"` and `"On"` never change the chip's width at the end of the text line), not a decorative morph.
