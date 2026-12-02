# 040 — Anchor stack departures to actual word completion

- **Commit:** 5a4d6d2 plus current dirty workspace and completed plan039
- **Status:** Done; independently reviewed and verified in Chromium
- **Severity:** HIGH
- **Category:** Cohesion/timing; physicality/origin
- **Scope:** AboutHistory, use-about-reading, About CSS, focused tests only

## Observed defects

| # | Severity | Location | Finding | Fix |
| --- | --- | --- | --- | --- |
| 1 | HIGH | components/use-about-reading.ts:47–81; components/about-history.tsx:226–232 | JS elapsed time predicts text completion independently of the actual CSS word animations. Runtime observer at the first UX research flight recorded active-beat word animations at1472.877ms while the last word requires3120ms: interaction opacity.702251, design/through/a/UX/club opacity.15. Thus the prior180ms arithmetic hold does not ensure the words have actually finished. | Use actual completion of every active reveal to gate collection; start the180ms hold from that real event, never the estimated timer. |
| 2 | MEDIUM | components/about-history.tsx:87–109; components/about-history.module.css:46–47 | The copy is created as a target chip (solid background,1px border) at source-scaled size and jumps from inline opacity0 to keyframe opacity1. This produces a new large card over the text before it travels. | Depart as a softly revealed text copy; form its chip surface later in flight. |

## Current code

```ts
// Independent schedule in use-about-reading
const { collectAt, advanceAt } = timings[beat];
// ... collect when elapsed.current >= collectAt
// Immediate full-card overlay in AboutHistory
node.className = `${styles.chip} ${styles.flight}`;
Object.assign(node.style, { /* target geometry */ opacity: "0" });
return { transform: `translate(${x}px, ${y}px) scale(${scale})`, opacity: 1 };
```

```css
.history .beat[data-active="true"] .word { animation-name: wordReveal; animation-fill-mode: both; animation-play-state: paused; }
.history[data-running="true"] .beat[data-active="true"] .word { animation-play-state: running; }
```

## Target and implementation constraints

1. **Real completion is the invariant.** Keep existing300ms word spacing and420ms fades. Do not make the JS delay longer to conceal the drift. Use completion of every active beat word reveal as the gate (one native Promise.all over animation.finished, with stale/cancellation guards). A later word finishing first cannot bypass earlier pending effects. Then wait180ms of active playback before any skill flight or final AI arrival. Pause preserves the remaining hold/travel time; hidden document or waiting image must not run ahead. Stale events from previous beat/replay/navigation must be ignored; duplicate final-index punctuation/empty-span events must be idempotent.
2. **Keep one post-reading clock.** Refactor useAboutReading coherently: estimated word duration is for estimates, not permission to depart. A minimal phase/read-complete signal may arm its existing elapsed-time scheduling for hold, flight, stagger and80ms settling. No per-frame React state, repeated opacity polling, extra timer per word, or detached async callbacks after selection. Retain720ms travel,60ms stagger and cubic-bezier(.645,.045,.355,1) for current long explanatory movement. Next beat begins only after real read completion plus hold and all arrivals/settle; no CSS reset or beat advance while text is still revealing.
3. **No-word beats/manual reduced-motion:** keep all content available and existing chapter selection behavior. Reduced motion earns in place without waiting for absent CSS animation events. If there is no reveal animation to await in a supported fallback, settle coherently rather than deadlocking. Actual reveal animation completion must not be replaced by a predictive timeout on ordinary normal-motion playback.
4. **Natural departure.** Preserve source-end-fragment anchoring, source/target font-size ratio and shallow arc. Start the moving copy with no visible target-shaped border/background. Fade text copy from opacity0 to1 over the first120ms while it is already beginning travel (no stationary full-card pop). Keep the original prose readable and unchanged. Fade a separate chip-surface layer (background/border) from0 to1 during the latter half of the same720ms trip (suggest start at360ms, full by600ms), so the text becomes its chip on arrival.
5. Prefer a nested aria-hidden surface with opacity-only WAAPI and a transform/opacity parent. If a second native animation is required, treat both as one owned flight: same start time/delay/duration, pause/resume together, cancel/remove together on finish/replay/selection/resize/scroll/fonts/unmount. No timer for adding the surface, no animation of dimensions/background/border colors, no animation library. Preserve geometry batching before DOM writes.
6. No extra scale entrance: existing source typography scale is enough. Target chip remains hidden during flight, becomes visible at identical landing geometry. Original text does not disappear or jump. Mapped names such as interfaces→React/Next.js/TypeScript are copies, not literal text morphs; soft text emergence should acknowledge the different labels without a new solid box appearing over the paragraph.
7. Keep the old14 stack, requested2px blur when the final sentence starts, separate reserved AI row below, four plain AI labels, all existing reduced/keyboard/AI settled-phase fixes, short-height layout, and copy unchanged.

## Conventions and ownership

- AboutHistory owns geometry, DOM overlays and native animations; use-about-reading owns post-reading sequencing and lifecycle.
- Existing word CSS owns its real reveal. Bridge at actual completion of every reveal rather than maintaining two predictive clocks.
- Existing lifecycle maps/identity guards and no-preference/reduced CSS branches are the local exemplars.
- Repo is dirty and contains unrelated work, including theme-toggle changes added outside this task. Do not alter any unrelated files. No commits, dependency installs, broad refactors or first-visit navigation changes.

## Execution

1. Reproduce the recorded departure-vs-active-word mismatch before editing. A MutationObserver at the first `[data-skill-flight]` insertion can inspect all active `[data-reading-word]` animation timings/opacities. Browser task parent owns is Ego space18; executor may use existing Playwright tests instead and leave that space alone.
2. Add one regression that withholds actual final-word completion beyond the former estimated deadline and confirms no transfer/next beat occurs; deliver completion, then check+179ms no transfer,+180ms collection. Include stale event/reset and pause/resume boundaries in existing coverage.
3. Refactor sequencing with a native completion gate; update intentional unit fixtures to deliver the completion boundary. Do not use an expected-time timer as a stand-in in production.
4. Replace full-card departure with text/surface layers and coordinated opacity. Update native geometry checks to assert source geometry despite initial opacity0; assert fractional text emergence and transparent surface early, formed surface late, matched landing bounds and no leftover animations after reset.
5. Run focused proof and send parent when source is ready for real browser review. Parent audits only; executor owns source changes.

## Verification

- All focused About units, TypeScript, targeted lint, whitespace; full about-playback Chromium suite against localhost3000.
- First transfer: every active real word animation has completed before overlay insertion, not just source words. Assert last-word progress1. Then verify180ms active hold from real completion, including deliberately delayed CSS start/pause.
- Record/frame-scrub0/60/120/360/600/719ms: no solid chip at source, soft text emergence, background forms later, exact arrival without swap flash.
- Pause/replay, font/resize/scroll cleanup, overdue completion, media preference changes, keyboard selection and AI row still work; no stuck awaits or orphan surface animation.
- Normal1440/1280x720 and mobile320/390; reduced-motion remains no spatial movement. Do not weaken document/footer bounds or layout stability assertions.
- Fresh full-speed review, not just seeking frames. Physical hardware/other engines optional and must be reported honestly.

## Focused audit coverage

This is a rare explanatory portfolio animation. Purpose and frequency remain appropriate; native transform/opacity and bounded2px blur remain fitting. Geometry/origin must be preserved. The required corrections are coordination and departure continuity; no additional motion features are proposed. Prior plan039 timing arithmetic is superseded only where it incorrectly treated estimated reading time as actual animation completion.

### Departure source styling clarification

`components/about-history.module.css:21` currently changes the original word background immediately under `[data-transferring="true"]`. Remove this departure-only background flash while retaining the steady source marker; the original prose should not change appearance at the instant the ghost leaves. Retain diagnostic attributes if otherwise useful.

### Completion invariant refinement from live challenge

The first corrected natural departure observed all active words at opacity1. A stronger probe paused the final native CSS animation beyond the former collection deadline: beat1 correctly stayed put with no transfer. Forcing only that final animation to finish produced a flight197.4ms later, but the live browser still had earlier reveal effects pending (interaction opacity.397307; design/through/a/UX opacity.15). Therefore the final implementation must await **all active real-word reveal effects**, not assume the final-index event guarantees the rest. Prefer one native `Promise.all(animation.finished)` over the active reveal group with cleanup/revision guards, or an equivalent event-driven completion aggregate. Do not poll opacity or drive per-frame React state. The new guarantee is: no departure while any active word reveal remains unfinished.

## Implementation and verification — 2026-11-11

The actual completion barrier now captures every active word's native `animation.finished` promise in one `Promise.all`. It does not assume the last index finishes last. Cleanup and beat/revision checks discard stale or canceled completions. A CSS-event aggregate provides the same boundary when `getAnimations()` is unavailable; no-animation/no-word fallbacks settle coherently. The word-duration estimate is used only for the reading estimate.

`use-about-reading` starts its single post-reading clock only after that real barrier. An uncollected gate reopened by recreated CSS effects resets its hold; ordinary pause/hidden time with the same completed effects keeps its remaining hold. Existing 180ms hold, 720ms travel, 60ms stagger and 80ms settling remain. Unit fixtures now emit native completion boundaries explicitly instead of advancing a predictive reading timer.

Each moving copy owns three native effects with the same start time, duration and stagger delay: the existing shaped transform path, linear text opacity from 0→1 by 120ms, and a separate surface opacity held at 0 through 360ms then 1 by 600ms. All three pause, resume, finish and cancel as one flight. The parent has a transparent background/border, and the original source no longer receives a departure-only background flash. Source/landing geometry, original prose, old-stack blur, plain AI row, reduced motion and constrained-height layout remain intact.

### Verification

- **16/16 focused units passed:** `npm test -- tests/unit/pages/about-history.test.tsx tests/unit/pages/about-page-tech-stack.test.tsx tests/unit/pages/about-page-copy.test.tsx --maxWorkers=1 --testTimeout=30000`.
- **15/15 Chromium playback cases passed:** `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/about-playback.spec.ts --workers=2` (56.3s).
- Fresh TypeScript, targeted ESLint and `git diff --check` passed.
- The withheld-completion unit regression failed against the prior clock, then passed against the real gate. It holds reading beyond the old deadline, finishes the final word alone while earlier reveals remain pending, confirms no collection/advance, then completes all reveals and checks the 179/180ms hold boundary. Duplicate inactive-beat completion is ignored. Existing pause, visibility, image wait, reset/replay, overdue and AI preference-switch cases pass.
- The new browser regression pauses an earlier real CSS reveal before its original completion promise is captured, finishes all later effects, waits 4500ms past the former prediction, and confirms no flight or beat advance. After its true completion, departure waits at least 180ms and every active word effect is finished.
- Both source/landing cases at 1440px and 390px retain exact centers/scales/landing bounds and scrub all three native effects. Text opacity is 0 at departure, .5 at 60ms and 1 at 120ms. Surface opacity is 0 through 360ms, .5 at 480ms and 1 at 600ms. Group pause checks cover all three effects. Layout/footer assertions pass at 1280×720 and the existing desktop/mobile widths.

### Independent runtime and motion review

The parent preserved the failing live baseline in `plans/040-baseline-departure.json`; a fresh headless baseline happened to finish all words, confirming the original clock drift was timing-sensitive. The correction therefore relies on an invariant rather than a longer estimate.

A stronger live challenge paused first and final reveal effects, waited 3600ms with no copy/advance, finished only the final word and waited another 300ms with the earlier word still at opacity .15, then completed all effects. The first copy appeared 191.3ms later with every active word at opacity 1 and both copy/surface at opacity 0. Evidence: `plans/040-all-reveals-completion-proof.json`. Controlled appearance samples are `plans/040-corrected-departure.json` and `plans/040-departure-*.png`. Reduced 320px presentation retains the plain AI row below the old stack without spatial motion or overflow.

| Before | After | Why |
| --- | --- | --- |
| Predicted JS reading end can run ahead of native reveals | All native reveal completions gate the post-reading hold | No copy can depart while any active word is still revealing |
| Fully opaque, solid chip appears at the source | Text fades in first; chip surface forms later in the same trip | The copy emerges without a new card popping over the prose |
| Independent opacity offsets would inherit the movement curve | Three synchronized native effects use separate easing and shared lifecycle | Real-time 120/360/600ms appearance boundaries remain exact |
| Source switches to a stronger background at departure | Steady source highlight remains unchanged | Original prose stays readable and visually continuous |

**Approve.** Parent source review and real-browser frame review found no remaining blocking issue in the changed motion. No new library, per-frame state, polling or predictive departure timeout was introduced.

Limits: Chromium and emulated narrow/reduced-motion surfaces were checked. Physical hardware, other engines, production build and unrelated repository suites were not run. The unrelated first-visit navigation rewrite case remains outside scope. No commits, staging, installs or unrelated theme-toggle changes were made.
