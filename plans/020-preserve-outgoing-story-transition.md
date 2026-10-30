# 020 — Preserve outgoing story continuity

- **Commit:** c0f5058 (plus current working tree)
- **Severity:** MEDIUM
- **Category:** Cohesion, hierarchy and spatial consistency
- **Estimated scope:** 2 source files and 1 browser test, approximately 70 changed lines
- **Dependency:** 019.

## Problem

Outgoing text becomes invisible immediately, although an opacity transition is declared. Its exit cannot be seen, while the photo continues to crossfade. This breaks the continuity of one chapter handoff.

## Where and current code

`components/about-history.module.css:35–36,72`:

```css
.panel { grid-area: 1 / 1; visibility: hidden; opacity: 0; transform: translateY(.5rem); pointer-events: none; }
.panel[data-active="true"] { visibility: visible; opacity: 1; transform: none; pointer-events: auto; }
.history[data-keyboard="false"] .panel { transition: opacity 280ms cubic-bezier(.25, 1, .5, 1), transform 280ms cubic-bezier(.25, 1, .5, 1); }
```

`components/about-history.tsx:105–108` immediately sets `aria-hidden` and `inert` from the selected chapter. Preserve that immediate accessibility behavior.

## Target

Keep outgoing pixels visible for a `120ms` opacity exit, then hide them. Incoming text enters over `220ms`, using `cubic-bezier(0.19, 1, 0.22, 1)` for both. Outgoing content becomes inert, unfocusable, and aria-hidden immediately. The photo retains its existing `280ms cubic-bezier(.25, 1, .5, 1)` crossfade, beginning at the same chapter change. Shorter text exit avoids two readable paragraphs competing.

Use CSS transitions with a delayed discrete visibility change for exits, zero visibility delay for active panels. Do not unmount content before its exit ends. Interrupted exits must be cancellable: selecting a fading panel should retarget its current opacity, not restart from zero. Keyboard changes clear transitions and settle all layers immediately. Reduced motion uses opacity only (`120ms`), with autoplay off; no translation.

## Conventions to follow

`components/rotating-portrait.tsx:15–30` demonstrates stopping in-flight animation and setting a settled value when animation is disabled. Follow that behavior without importing its independent rotation controller. Extend the existing About CSS module; no global easing system is needed.

## Steps

1. Add a browser assertion: immediately after pointer chapter selection, previous panel is aria-hidden/inert but still visually exiting; after 120ms it is hidden.
2. Separate visual visibility timing from semantic selection. Use a delayed `visibility` transition; keep all existing ARIA/inert updates immediate.
3. Set the entry/exit durations and curve exactly as above; preserve stable panel geometry and immediate click response.
4. Test interrupted sequences 0→1→0 and 0→4→2 within 80ms intervals. No stale visible paragraph may remain after settling.
5. Test keyboard interruption during a pointer transition, including focus on the selected tab and one accessible tabpanel.

## Out of scope

No content rewrites, timeline redesign beyond 019, new playback clocks, or extra per-line text stagger. Direction is handled by 021.

## Context and boundaries

Repository: `/Users/yongminkim/Development/Career/Portfolio/site`. Baseline commit `c0f5058` plus the existing dirty working tree; the About implementation is currently untracked. Preserve unrelated edits. Next.js 16 / React 19, CSS modules, and installed framer-motion 12.37.0. The page is a low-frequency editorial portfolio experience. Keep stories left, photos right, automatic eight-second milestones, manual navigation, pause/resume/replay, and cumulative skills. Do not change Home, header, footer, project pages, historical facts, or assets; do not install dependencies. Preserve image-load/error handling, keyboard tab semantics, hidden-tab suspension, and reduced-motion disabling of autoplay.

## Verification

- Run `npx tsc --noEmit` and targeted ESLint on changed TypeScript files.
- Run `npm test -- tests/unit/pages/about-history.test.tsx tests/unit/pages/about-page-tech-stack.test.tsx tests/unit/pages/about-page-copy.test.tsx tests/unit/pages/inner-page-stagger.test.tsx tests/unit/pages/character-page-swap.test.tsx`.
- With the existing server, run `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/about-playback.spec.ts tests/e2e/rotating-portrait.spec.ts --workers=2`. Update assertions only for intentionally changed behavior; retain photo/story synchronization, errors, pause, hidden-tab, replay, and keyboard coverage.
- Inspect every chapter with the full accumulated stack at 1440×900, 1280×720, 820×1000, 390×844, and 320×740. No vertical scrolling, overlapping text/controls, or horizontal overflow at those sizes. Retain readable scrolling for unusually short viewports and browser zoom; never hide overflow to make tests pass.
- Inspect light/dark and reduced-motion variants. Keyboard chapter changes must settle immediately; inactive panels must be inert and excluded from accessibility immediately.
- Record automatic progression, rapid forward/back actions, pause/resume, and keyboard-to-pointer changes. Scrub frame by frame: no flashes, stale text/photo pairings, or repeated entrances of old skills. Review again with fresh eyes. Test touch controls on a real device if available; otherwise report that limitation.

## Notes

This is a plan, not an implementation or a new test result. Existing unrelated page-entry-wrapper and Projects grid test failures were previously observed; do not expand this task to repair them. Visual quality requires runtime review, not just passing tests.
