# 039 — Smooth stack collection after reading

- **Commit:** 5a4d6d2 plus the current uncommitted workspace, including the About AI handoff
- **Status:** Done; reviewed and verified in Chromium
- **Severity:** MEDIUM
- **Category:** Easing and duration; cohesion and spatial consistency
- **Estimated scope:** AboutHistory, its stylesheet, use-about-reading timing, focused tests; remove orphan TechStackTool files

## Problem

The existing collection starts exactly when the last word's fade ends. The 560ms chip flight uses the steep sheet curve cubic-bezier(.32,.72,0,1), so long source-to-stack travel front-loads its movement. A fixed 700ms post-collection window can become shorter than slower staggered flights. AI tools currently overlay the blurred old stack and include icons/buttons; the user requests a separate plain-text row below.

## Where

| File | Lines at inspection | Responsibility |
| --- | --- | --- |
| components/use-about-reading.ts | 8–17, 43–70 | Shared reading/collection/advance clock |
| components/about-history.tsx | 14–20, 61–112, 115–118, 249–258 | Timings, WAAPI copies, AI phase, stack lists |
| components/about-history.module.css | 41–44, 117–129 | Stack geometry, blur, current overlaid AI entrance |
| tests/unit/pages/about-page-tech-stack.test.tsx | 20–70 | Collection, final AI handoff, navigation/replay |
| tests/e2e/about-playback.spec.ts | Whole file | Motion, geometry, normal/reduced responsive behavior |

### Current code

```ts
const collectAt = Math.max(0, wordCount - 1) * ABOUT_READING_WORD_MS + ABOUT_READING_FADE_MS;
return { collectAt, advanceAt: collectAt + 700 };
// AboutHistory:
{ duration: 560, delay: ordinal++ * 60, easing: "cubic-bezier(.32,.72,0,1)", fill: "forwards" }
```

```css
.skillList { grid-area: 1 / 1; /* ... */ }
.aiStack { grid-area: 1 / 1; /* ... */ }
```

## Target

1. Keep the 300ms word cadence and 420ms opacity fade unchanged. Keep original 14 collected skills and copy text unchanged.
2. With skill copies, wait **180ms after the last word fully resolves**, then depart. Fly for **720ms**, retain **60ms** stagger and the current sampled shallow arc, origin, font-size scaling and landing geometry. Use **cubic-bezier(0.645,0.045,0.355,1)** for the on-screen travel; no bounce or added landing effect. The longer duration is deliberate for rare marketing-story travel across a large part of the text column.
3. Keep one elapsed-time clock. Extend getAboutReadingTiming(wordCount, stackCount = 0). For zero stacks preserve the present collectAt = read-end and advanceAt = read-end + 700. For stacks, collectAt = read-end + 180 and advanceAt = collectAt + 720 + (stackCount - 1) * 60 + 80. Share flight duration/stagger constants from this timing owner with AboutHistory. Precompute per-beat timings once in AboutHistory using unique skill-label count per beat (conservative budget on revisits); the final AI sentence counts as four arrivals. Pass these timings to useAboutReading rather than maintaining a second timer or per-frame state. Derive the displayed reading estimate from those same timings.
4. Blur the earlier stack by 2px and dim to .24 opacity when final-sentence reading begins, preserving the existing 360ms blur/opacity handoff. Keep those chips in place and visible above the AI row.
5. AI row stays hidden until final-sentence collectAt (read-end + 180ms). In that existing callback mark AI arrivals ready. No AI transfer from unrelated words: four plain text chips appear below in order Codex, Claude Code, Superpowers, AnimationDev. Use an independent reserved second grid row, gap 8px, compact existing .chip styling. No buttons, icons, hover games, or interactive hit areas. Remove TechStackTool import and its two files if rg confirms no other consumers.
6. Reveal only AI children (no simultaneous parent entrance): 360ms opacity + translateY(4px) to resting position with cubic-bezier(.19,1,.22,1), delays 0/60/120/180ms. Gate to no-preference and non-keyboard playback; pause with existing data-running, fill both. The parent controls visibility/ARIA only. Keep row space reserved from initial render so story/photo/footer geometry is stable. If a basic fade is clearer, keep the exact 360ms/60ms timings with no added displacement.
7. Manual reduced-motion selection shows final AI row immediately, no travel, no blur or translation, retaining opacity semantics. No keyboard-navigation animation. Navigation to an earlier chapter hides AI row and clears its pending readiness; revisiting final chapter waits for its last sentence again. Replay clears both earlier collection and AI readiness. Skip overdue callbacks cleanly into final state; all existing flight lifecycle guards remain.

## Conventions to follow

- components/about-history.tsx owns native WAAPI with batched geometry reads and browser-owned transforms/opacity. Keep its last nonempty source fragment, identity guarded cleanup, pause/resume, resize/scroll/font/unmount cleanup.
- components/use-about-reading.ts owns all timing. Extend that helper/hook coherently; no second timer, configuration layer, or dependency.
- components/about-history.module.css owns compact text chips and reduced-motion branches.
- Prior About plans are historical evidence. This explicit user request supersedes earlier icon/overlay/timing targets only.

## Steps

1. Read current code and all focused tests before changing it. Preserve unrelated dirty edits. Work in the existing shared workspace; this execution is a handoff to an executor for the user's explicitly requested source changes, not a new branch/PR task.
2. Update focused behavior checks for post-word delay, sufficient flight budget, AI waiting for its sentence, plain labels below older chips, and replay/reduced behavior.
3. Implement shared timings, smoother native travel and the separate AI collection phase.
4. Change AI layout to a reserved second row, remove icons and orphan component files.
5. Run targeted proof; inspect/scrub normal and reduced results at desktop and narrow mobile. Report any untested physical-device limitations.

## Out of scope

- Biography wording, photo motion/controls, other pages, first-visit navigation rewrite test (known separate failure).
- New packages, global motion tokens, generalized animation services, commits, stashing or reverting existing dirty work.

## Verification

- npm test -- tests/unit/pages/about-history.test.tsx tests/unit/pages/about-page-tech-stack.test.tsx tests/unit/pages/about-page-copy.test.tsx
- npx tsc --noEmit
- Targeted ESLint on changed TS/TSX/tests; git diff --check
- Existing server http://127.0.0.1:3000: PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/about-playback.spec.ts --workers=2
- Adjust intentional literal timing assertions; do not weaken pause, source/target geometry, reading completion, responsive overflow or cleanup coverage. Prefer behavioral boundaries over CSS source-string assertions.
- Verify no chip departs before last word opacity reaches 1 plus 180ms, last staggered arrival finishes at least 80ms before next beat.
- Verify old layer remains blurred above AI row, no overlap, no SVG/button in AI list, no layout shift, all labels accessible.
- Record/scrub source, midpoint and landing for desktop/mobile; compare the old front-loaded flight with the new accelerate/decelerate curve. Reduced-motion stays static except brief opacity changes. Physical touch device is optional; report emulation honestly.

## Audit coverage

Focused scope only: story word reveal, chip transfers, AI handoff, pause/replay/navigation. Purpose/frequency are appropriate for a rare explanatory portfolio story. Physical source/landing geometry and lifecycle cleanup already fit and must be retained. WAAPI transform/opacity travel, reduced-motion skips and keyboard navigation remain fitting. The user-requested 2px blur is small and should stay bounded; do not add GPU layers absent observed jank. No additive animation opportunities are proposed.

## Implementation and verification — 2026-11-11

Implemented in the current shared workspace without staging, commits, package changes or unrelated source edits. The reading clock now owns the post-reading hold and complete staggered-flight budget; native copies use the gentler 720ms curve. The AI row is reserved below the retained old stack, has only four plain text labels, and starts after its own sentence's final word plus 180ms. The old stack still blurs when that sentence begins. Its last child settles the entrance on animation end; reduced-motion or keyboard interruption settles an already-started entrance so re-enabling movement cannot restart at opacity 0. Pointer pause/resume remains supported.

A constrained desktop rule (`min-width:48.001rem`, `max-height:760px`) uses 15px/24px prose and 10px paragraph gaps. This resolves the measured 1280x720 footer overlap from the added row while preserving the reserved geometry and both stacks. The final measured stack bottom is 647px, above the footer at 672px, with a 720px document.

### Automated proof

- **15/15 focused unit tests passed:** `npm test -- tests/unit/pages/about-history.test.tsx tests/unit/pages/about-page-tech-stack.test.tsx tests/unit/pages/about-page-copy.test.tsx --maxWorkers=1 --testTimeout=30000`.
- **14/14 Chromium playback cases passed:** `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/about-playback.spec.ts --workers=2` (50.9s final run).
- TypeScript, targeted ESLint and `git diff --check` passed.
- The ordinary HCI collection check confirms unearned at final-word completion and 179ms later, earned at 180ms, then no next beat until its 720ms flight plus 60ms stagger plus 80ms settling window. The final AI test confirms its row waits for its 15-word sentence plus 180ms, retains four accessible plain labels, and resets on replay/navigation. Preference disable/re-enable after arrival does not restart the entrance.
- The first concurrent unit run hit two default 5s host-load timeouts without assertion failures. A single-worker rerun passed, followed by a fresh final 15-case run. The first browser run exposed the1280 footer overlap; the layout adjustment and final full 14-case rerun resolved it without weakening geometry checks.

### Independent motion review

Parent review approved the final source and observed desktop/mobile presentation. Native flight samples at 0/180/360/540/719ms confirm 720ms custom ease-in-out travel, opacity 1, correct source center, and exact landing. See `plans/039-stack-flight-*.png`. The old stack remains at 2px blur and the text-only AI row begins 8px below it; desktop and reduced-mobile evidence is `plans/039-ai-stack-desktop.png` and `plans/039-ai-stack-mobile-reduced.png`.

At rest all four AI labels have opacity 1, no SVG/button and no active animation. A reduced-motion→normal cycle keeps all four visible with transforms none and no restarted entrance. Selecting the earlier chapter with Home hides the AI row, restores filter none and leaves no active AI animation. The browser task was finished after verification.

Chromium and touch emulation were used. Physical touch hardware, other browser engines, a production build and unrelated full-repository tests were not run. The separate known first-visit navigation rewrite test remains outside this task.

### Final review verdict

| Before | After | Why |
| --- | --- | --- |
| Collection coincides with final-word resolution; 560ms steep travel | 180ms reading hold; 720ms `cubic-bezier(.645,.045,.355,1)` travel (`components/use-about-reading.ts:14`, `components/about-history.tsx:109`) | Separates reading from collection and gives long on-screen movement a gradual acceleration and settle |
| Four interactive icons overlay earlier chips | Four plain labels in reserved row 8px below (`components/about-history.tsx:266`, `components/about-history.module.css:44`) | Retains the blurred experience stack and gives the final workflow its own place without shifting the page |
| A recreated CSS entrance can restart after preference/focus changes | Explicit settled phase on completion/interruption (`components/about-history.tsx:45`, `components/about-history.tsx:268`) | Finished content stays visible; ordinary pointer pause still resumes the current animation |

**Approve.** No remaining feel-breaking findings in the focused change. Source/landing geometry, pause/reset cleanup, reduced-motion behavior, and compact viewport layout were verified. The requested small blur remains intentionally bounded at 2px.
