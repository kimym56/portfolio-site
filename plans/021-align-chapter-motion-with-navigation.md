# 021 — Align chapter motion with navigation

- **Commit:** c0f5058 (plus current working tree)
- **Severity:** MEDIUM
- **Category:** Cohesion and spatial consistency
- **Estimated scope:** 2 source files and 1 browser test, approximately 70 changed lines
- **Dependency:** 020 (which preserves exit visibility).

## Problem

Previous and Next both reveal text from below. The motion supplies no spatial indication of travelling forward or backward through history. A small directional hint can communicate chronology without a large carousel slide.

## Where and current code

`components/about-history.tsx:49–59`:

```tsx
setKeyboard(false);
setActiveIndex(activeIndex + 1);
// ... manual selection:
setKeyboard(fromKeyboard);
setActiveIndex(index);
```

`components/about-history.module.css:35` uses `transform: translateY(.5rem)` for every hidden panel.

## Target

Forward: new text moves from `translateX(8px)` to `translateX(0)`; outgoing text moves toward `translateX(-8px)`. Backward reverses those signs. Entry is `220ms`, exit `120ms`, both `cubic-bezier(0.19, 1, 0.22, 1)` as specified by 020. No blur or scale. Keep photo motion an opacity-only crossfade; a large image does not need to travel with the smaller text.

Derive direction from the explicit navigation intent: Next and autoplay are forward; Previous is backward; clicking a year compares destination and current indices; Replay is forward. Keyboard navigation is immediate regardless of wrap direction. Repeated selection of the same chapter does not animate.

## Conventions to follow

Use the installed framer-motion controls only if CSS cannot correctly retarget the existing mounted layers. `components/rotating-portrait.tsx:15–30` is the exemplar for interruptible controls and immediate settlement. Animate the full `transform` string, not layout properties. Reuse 020's semantic/visual separation and exact durations.

## Steps

1. Add direction coverage for Next, Previous, distant milestone clicks, Replay and keyboard interruption.
2. Record navigation direction together with chapter selection. Do not infer direction from the final wrapped index for explicit Next/Previous actions.
3. Replace the vertical offset with signed 8px horizontal offsets. Prime only a fully hidden incoming layer; never reset a partially visible layer to its start position during interruption.
4. Preserve 020's shorter exit and immediate inert/aria-hidden handling. If animation completion callbacks are used, guard them against a newer selection so stale completions cannot hide the current panel.
5. For keyboard or reduced motion, stop in-flight transforms and set `translateX(0)` before paint. Keyboard opacity is immediate; reduced-motion pointer opacity uses 120ms.
6. Record rapid forward/back reversals and inspect initial, intermediate, and settled frames for jumps or incorrect direction.

## Out of scope

No full-width sliding photos, spring bounce, gestures, wheel interception, or new dependencies. Do not modify Home's rotating portraits.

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
