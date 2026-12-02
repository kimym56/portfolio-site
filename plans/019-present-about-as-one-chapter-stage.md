# 019 — Present About as one chapter stage

- **Commit:** c0f5058 (plus current working tree)
- **Severity:** MEDIUM
- **Category:** Missed opportunities / cohesion and hierarchy
- **Estimated scope:** 3 source files and 2 browser test files, approximately 180 changed lines
- **Dependency:** None; execute before 020–022.

## Problem

The story, photo, timeline, controls, and collection read as independent sections. Repeated chapter/date labels compete with the actual history. The approved direction makes one moment the focus while preserving the single-screen layout.

## Where and current code

`components/about-history.tsx:77–157` contains the entire stage. The timeline and controls are nested inside the left story:

```tsx
<div className={styles.story}>
  <div className={styles.eyebrow}>…</div>
  <div className={styles.tabs} role="tablist" aria-label="History chapters">…</div>
  <div className={styles.panels}>…</div>
  <div className={styles.controls}>…</div>
</div>
<figure className={styles.visual}>…</figure>
<div className={styles.skills} role="group" aria-label="Tech stack">…</div>
```

`components/about-history.module.css:8–10` uses two columns and two rows. Lines 99–107 shrink mobile captions and skills to `.5625rem`. `components/about-page-content.tsx:9–10` renders the page heading/subtitle.

## Target

One stage with three rows: story/photo, shared timeline and controls, skill collection. Desktop columns `minmax(0, 1fr) minmax(0, 1fr)`, gap `clamp(1.5rem, 4vw, 3rem)`; rows `minmax(0, 1fr) auto auto`, row gap `1rem`. Center the story vertically within row one; photo fills the right cell. Put the date once above the story title. Remove the decorative eyebrow, photo chapter-number badge, and duplicate event/date caption; retain the truthful sample-image label and useful alt text.

Keep the page title but compact its desktop line-height to `2.5rem` and font-size to `2.5rem`; subtitle is `.75rem / 1.25rem`. Story title `clamp(1.75rem, 3vw, 2.5rem)`, body `.9375rem / 1.65`. At widths ≤768px preserve left/right with columns `minmax(0, 1.35fr) minmax(0, 1fr)`, gap `.75rem`, body `.8125rem / 1.5`; at ≤368px body `.75rem / 1.5`. Skills must be at least `.6875rem / 1rem`, with `.125rem .375rem` padding; make room by removing duplicate labels, not clipping text.

The timeline spans both columns. Place existing play and previous/next controls in the same full-width control area. Preserve five year/verb stops and their keyboard semantics. Keep the existing `8000ms linear` segment fill; a shared 8px active ring moves between stop centers in `220ms cubic-bezier(0.19, 1, 0.22, 1)` for pointer/automatic changes and instantly for keyboard/reduced motion. Position the ring from the five equal-width stop cells, without a frame-by-frame React loop. The fill remains the sole automatic clock: do not add a competing interval.

## Conventions to follow

Use the `--bg`, `--text`, `--text-muted`, `--border`, and existing `--history-accent` theme colors. The current `.fill` in `components/about-history.module.css:29–32` is the exemplar for compositor-only progress and pause/resume. `components/about-page-content.tsx` owns page framing; do not change global layout tokens.

## Steps

1. Add layout assertions locating the shared timeline below both story and photo, with controls above the collection.
2. Lift timeline/control markup into a sibling below the story/photo pair. Preserve IDs, roles, event handlers and DOM focus order.
3. Remove redundant metadata; implement the exact grid and typography above.
4. Add the shared active ring. Preserve the active segment's progress across pause/resume; resizing must not restart the eight-second hold.
5. Reserve collection space based on the final skill set, not current count, so later chapters cannot shrink the image. Verify at the listed viewports, including all 14 current unique skills.
6. Recheck the reduced-motion and keyboard routes; no moving playhead on either route.

## Out of scope

No new photos, speculative personal history, parallax, dragging, scroll interactions, autoplay duration change, or changes to other pages.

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
