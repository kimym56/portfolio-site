# 041 — Collect each term while reading continues

- Commit: 5a4d6d2 plus current dirty workspace
- Status: Done; independently reviewed and verified in Chromium
- Severity: HIGH
- Category: Cohesion, hierarchy and sequencing
- Scope: AboutHistory, use-about-reading, focused About tests only

## Problem and current ownership

The user clarified that a stack should depart as soon as its highlighted term finishes revealing, while subsequent prose keeps revealing. Plan040's whole-beat collection barrier implemented the wrong boundary. Its real native completion mechanism and soft departure remain correct and must be reused at the smaller boundary.

`components/about-history.tsx:65–71` currently collects every skill in a beat together:

```ts
const collect = useCallback((index: number, overdue: boolean) => {
  // final beat handles AI arrival
  const newLabels = beats[index].parts.flatMap(part => part.skills ?? [])
```

`components/about-history.tsx:135–160` waits for every word animation in the beat; `components/use-about-reading.ts:16–19` then budgets hold plus flights before the next beat. `components/about-history.tsx:162` starts the old-stack blur at final-beat entry, long before AI arrival.

The current first skills are separate parts: `UX research` and `interaction design`, followed by `through a UX club,`. The UX research copy must depart after research completes, the interaction-design copy after design completes, without waiting for club. A source such as interfaces maps to three chips; those three retain their60ms stagger after the same source completion.

## Target invariants

1. Collect each skill-bearing part when **all actual real-word reveals inside that part** finish. Do not await unrelated later words or the complete beat for this collection. Native animation.finished and CSS animation-event fallback remain authoritative; no estimate/polling and no timer per word. Real lexical words only; punctuation/empty spans cannot deadlock or prematurely complete a boundary. Zero extra hold at the source boundary: departure begins at the matching term completion, keeping the current120ms soft copy emergence.
2. Whole-beat native completion continues to govern progression. It must not govern individual term collection. Reading CSS continues uninterrupted during each flight; no reading pause to wait for stacking. Use the existing700ms inter-beat prose hold for ordinary beats irrespective of skill count, rather than hold+flight+stagger. Keep final AI whole-sentence completion and180ms hold; its four arrivals may retain existing completion budget. No repeated collection at beat end and no lost final-term flight on advancing.
3. Collection geometry and effects remain owned by AboutHistory. Extend its collect function to accept only a source's skills instead of duplicating flight code. Reuse the native completion listener pattern for both source and whole beat. Group synchronized transform/text/surface effects, duration720ms, cubic-bezier(.645,.045,.355,1), source typography scale, shallow arc, target geometry, original steady source highlight remain unchanged.
4. Pausing, visibility/image waiting, replay, selection and reduced-motion changes must not let queued/stale completions collect or advance. Completion readiness may be recorded while paused, but departure waits until running. Clean up all native promises/listeners with alive and revision/beat guards. Retain grouped pause/resume/cancel cleanup and earned de-duplication. Avoid a parallel timeline abstraction, per-frame state, new dependency or detached timeout per part.
5. Old-stack dim/blur begins in the **same render** that enables the AI entrance. Derive data-ai-era from the actual AI arrival visibility state, not final-sentence entry. Before AI arrival old skills stay sharp, including throughout final reading/hold; as AI begins, old stack fades to.24 and blur2px over the existing360ms while the AI row enters. Preserve four plain chips below,8px gap, no icons, settled interruption and reduced-motion behavior.
6. Preserve biography, photo motion, layout and all unrelated dirty files. Do not commit/stage/install/build. Plans039/040 historical evidence stays intact; this request supersedes only their whole-beat departure boundary and early blur.

## Execution and proof

1. Add/update focused tests first: finish only research's source animations while later words stay pending; UX research departs, interaction design does not, readComplete stays false, reading remains running. Finish design source later; second copy departs while club remains pending. Hold research itself pending while final beat word finishes: no UX departure until its own source group completes. Later unrelated held words must not block completed source collection, but still block beat advance. Update old040 regression to the newly requested boundary rather than deleting real completion coverage.
2. Verify stale source events after selection/replay, pause/hidden/image wait with completion ready, multi-chip source stagger, no duplicate collection, final-term flight lifecycle, fallback events and reduced motion.
3. Assert final sentence entry and actual read completion/179ms hold retain sharp old stack and hidden AI row; at180ms AI arrival and blur toggle together. Test preference interruption and keyboard handling remain stable.
4. Run About focused units, full Chromium about-playback spec, TypeScript, targeted ESLint and diff whitespace checks. Report exact counts. Parent owns Ego space22; executor must leave it alone.
5. Send parent implementation ready for review. Record source-completion vs departure and subsequent word progress in Chromium; inspect actual motion at full speed. Physical devices/other engines optional and reported honestly.

## Focused eight-category audit

Purpose/frequency: rare explanatory portfolio motion remains appropriate. Easing/duration: existing long-distance720ms in-out travel retained. Physicality: soft text departure/later chip surface retained. Interruptibility: source callback cleanup and grouped flight lifecycle mandatory. Performance: native transform/opacity and bounded2px blur retained, no rAF state. Accessibility: preserve reduced-motion, paused selection and keyboard semantics. Cohesion: individual source boundaries and simultaneous AI/blur are the two selected corrections. Missed opportunities: none; add no decorative effects.

The executor may work in the current workspace to preserve the pre-existing uncommitted implementation. All unrelated changes are out of scope. This plan explicitly authorizes delegation under the improve-animations advisor/executor workflow.

## Independent runtime review — 2026-11-11

Parent reviewed the rendered implementation in Chromium (Ego space22, finished). The natural first UX research departure now sees UX/research opacity1, and opacity.436658, interaction/design/through/club opacity.15, readCompletefalse and runningtrue. Interaction design departs915.3ms later with design opacity1, through opacity.468837 and later words still.15. Both copies start with text/surface opacity0. Evidence: `041-corrected-term-boundaries.json`, `041-reading-and-collection.png`. This directly corrects the whole-clause baseline in `041-baseline-source-boundary.json`.

Forcing the source's native completion while paused leaves earnedfalse and no flights; resuming immediately collects/flies that source. Evidence: `041-paused-source-boundary.json`.

At final sentence entry, old-stack era=false, stacked=false, filter=none and readComplete=false. After native final-word-group completion plus196.5ms active wall time, era and stacked become true in the same mutation callback. The same rendering creates the old opacity/filter360ms transitions and first AI360ms entrance. Old blur reaches2px; all four labels remain plain text with no buttons/icons. Evidence: `041-ai-simultaneous-boundary.json`.

The review found a real completion edge case: the JS story completion budget could stop AI CSS animations while they were only83ms into their native timeline, leaving two labels invisible. The executor extended the existing AI settled-phase guard to reading.complete. A fresh challenge slowed every AI animation to playbackRate.01; on story completion all four labels have opacity1 and no native animations, with old blur2px. Evidence: `041-ai-final-settled.json` and `.png`. This extends the existing settled-state invariant without introducing another timer/controller.

| Before | After | Why |
| --- | --- | --- |
| All skills in a clause collect after club finishes | Each lexical source group collects at its own native completion | Reading and collection overlap without unrelated-word blocking |
| Beat progression budgets a separate flight pause | Ordinary beat advances after the existing700ms prose hold | Flight timing no longer determines reading pacing |
| Old stack blurs as final sentence begins | Blur and AI entrance share actual AI visibility state | Both requested changes begin in one render |
| Final CSS entrance can freeze while partially visible | Completed story uses the existing settled AI phase | All four AI labels remain readable despite native/wall-clock drift |

Motion source review and live runtime review: **Approve**. Existing geometry,720ms in-out travel,120ms soft departure/later chip surface,60ms same-source stagger, reduced-motion and cleanup design remain fitting. No new library, per-frame state or predictive source gate was introduced. Physical devices/other engines and unrelated repository checks were not reviewed.

## Final automated verification

Read and confirmed the complete command output and exit codes in `041-verification.log`:

- Focused About unit tests:17/17 passed across3 files.
- Full Chromium About playback suite:17/17 passed in1.0m, including desktop/mobile geometry, reduced motion, playback/replay, grouped flight cleanup, source completion challenge, natural ongoing prose and final-term flight across beat advance.
- TypeScript, targeted ESLint and whitespace check: exit0.

No production build, physical device, other browser engine or unrelated full-repository suite was run. No commits, staging, dependency installs or unrelated source edits were made. Browser review space22 was finished.
