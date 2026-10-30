# 022 — Collect skills once as chapters finish

- **Commit:** c0f5058 (plus current working tree)
- **Severity:** MEDIUM
- **Category:** Interruptibility / missed opportunities
- **Estimated scope:** 2 source files and 2 test files, approximately 120 changed lines
- **Dependency:** 019–021.

## Problem

The entire skill list receives an entrance rule whenever keyboard mode changes back to pointer mode. Existing skills can re-enter even though nothing was added. The collection also grows at chapter entry, so the visual connection between finishing a moment and acquiring its skills is weak.

## Where and current code

`components/about-history.tsx:40,155`:

```tsx
const accumulatedSkills = [...new Set(chapters.slice(0, furthestIndex + 1).flatMap(chapter => chapter.tags))];
{accumulatedSkills.map(skill => <li key={skill} data-current={active.tags.includes(skill)}>{skill}</li>)}
```

`components/about-history.module.css:75–76`:

```css
.history[data-keyboard="false"] .skillList li { animation: skillArrive 280ms cubic-bezier(.25, 1, .5, 1) both; }
@keyframes skillArrive { from { opacity: 0; transform: translateY(.5rem); } to { opacity: 1; transform: none; } }
```

## Target

Show current chapter skills beside its story in a compact current-skills row. The persistent bottom dock contains skills from completed chronological chapters, each deduplicated and ordered by first acquisition. On forward change, archive the outgoing chapter's newly earned skills; the new story/photo begin immediately and new dock chips enter after `120ms`, over `220ms cubic-bezier(0.19, 1, 0.22, 1)`, moving from `translateY(8px)` to zero with opacity 0→1. Earlier dock chips remain still. This is an entrance of new DOM nodes, never a mode-dependent animation applied to all nodes.

Initial chapter: show its current skills and an empty dock with “Collected as the story unfolds.” Jumping to chapter N completes preceding chronological chapters through N−1; no future chapter tools appear. Revisiting earlier chapters never removes archived tools. Completing the final eight-second hold archives the final chapter. Replay clears completion and returns to the first chapter. Shared skills appear only once in the dock; active overlap gets the existing accent color. Current and collected groups need distinct accessible names.

Keyboard changes update current/collected content immediately with no chip motion or delayed semantic content. Reduced-motion pointer additions use opacity-only `120ms`, no delay. Record the animation mode when a chip is first added: toggling interaction modes later must never replay its entrance. Stable chip keys are the skill strings. Preserve the final dock's reserved height from 019 so collection does not resize the stage.

## Conventions to follow

Use existing chapter `tags` from `lib/site-copy.ts`; do not invent technologies or dates. Existing `.skillList` in `components/about-history.module.css:64–66` provides wrapping and theme styling. `components/rotating-portrait.tsx` supplies the principle of preserving mounted nodes across state changes. Keyframe entrance is acceptable only once per newly mounted chip; no class toggle may re-trigger it.

## Steps

1. Update skill tests to distinguish current skills from collected skills, with literal fixtures for Yonsei→HCI→Matey, forward jumps, backward visits, final completion, duplicates and Replay.
2. Replace furthest-active tracking with a completed-through index (initially −1). Derive current skills from active chapter and collected skills from completed chapters. Commit completion in navigation/final-finish handlers, not animation callbacks.
3. Add the current-skills row to the story. Remove redundant theme text if needed for fit; preserve the factual story paragraph.
4. Animate only newly mounted dock chips with the exact mode captured at insertion. Newly added nodes may animate together; no per-chip stagger is required.
5. Rapid 0→4→1 changes must never delete acquired chips or reanimate old ones. Pause/resume and keyboard→pointer must leave all existing chip animation times unchanged.
6. Update viewport tests to populate all skills through final completion before measuring the dock. Verify every specified viewport without reducing skill text below 11px or clipping content.

## Out of scope

No badges, skill levels, draggable chips, tooltip glossary, physics, local-storage persistence or changes to historical copy.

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
