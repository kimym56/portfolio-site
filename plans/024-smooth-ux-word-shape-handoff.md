# 024 — Smooth the UX word-to-shape handoff

**Latest user refinement:** The user found the implemented handoff too fast and requested more visible, smooth motion. The historical target below is superseded by the current CSS:8px vertical travel,200ms outgoing text fade,300ms incoming SVG fade,360/420ms entry movement,260/220ms return fades and320ms return movement. These use the gentler `cubic-bezier(.25,.46,.45,.94)`. Arrows now travel7px over300ms, with acknowledgement at180ms and returning feedback at280ms (full scene settles at580ms). This deliberately slower explanatory hover is user requested. No handoff delay, new state, layout animation or reduced-motion movement is introduced.

Refinement verification:8/8 existing intro Chromium tests and targeted ESLint passed. Scrubbed0/80/160/300/580ms frames show visible travel continuing beyond300ms; button bounds remain fixed. Pointer reversal settles correctly, and live reduced motion cancels all movement (`transform:none`, zero animations). Inspected80/160/300ms screenshots in `/tmp/ux-hci-slower-*.png`. No TypeScript changes were made.

- **Commit:** `c0f5058` plus the current dirty workspace (the two interactive-word files are untracked).
- **Severity:** MEDIUM
- **Category:** Cohesion, hierarchy & spatial consistency
- **Estimated scope:** One production stylesheet; approximately 15 lines.
- **Authorization:** User requests improvement of the current Home “UX and HCI” word-to-hover-shapes transition. Execute this bounded follow-up without another approval round.

## Problem

The research word and its SVG share a simultaneous 150ms opacity transition. Their unrelated contours overlap during the handoff, without a spatial cue connecting the states. The return uses the same timing as the entrance. Improve the exchange between the existing states; preserve the human/input/interface/feedback illustration and its meaning.

## Where

| File | Lines | What's there |
| --- | --- | --- |
| `components/interactive-word.module.css` | 28–41 | SVG, source opacity swap, common transition and arrow choreography |
| `components/interactive-word.tsx` | 24–47 | Shared native button state, source text and inline SVG |
| `components/hero-intro.tsx` | 19 | Home's research-word caller |

### Current code

```css
.word[data-word-kind="research"][data-word-active="true"] .source { opacity: 0; }
.word[data-word-active="true"] :is(.exchange, .input, .feedback, .confirmation) { opacity: 1; }
@media (prefers-reduced-motion: no-preference) {
  .word:not([data-instant="true"]) :is(.source, .code, .selection, .cursor, .exchange) { transition: opacity 150ms ease; }
  /* Other cursor / arrow rules follow. */
}
```

## Target

Use only interruptible CSS transitions, scoped specifically to the research word. Do not change JSX or introduce animation state. Inside the existing no-preference media query, after its existing declarations, apply these overrides:

```css
.word[data-word-kind="research"]:not([data-instant="true"]) .source {
  transform: translateY(0);
  transition: opacity 150ms cubic-bezier(0.19, 1, 0.22, 1), transform 150ms cubic-bezier(0.19, 1, 0.22, 1);
}
.word[data-word-kind="research"]:not([data-instant="true"]) .exchange {
  transform: translateY(2px);
  transition: opacity 100ms cubic-bezier(0.19, 1, 0.22, 1), transform 150ms cubic-bezier(0.19, 1, 0.22, 1);
}
.word[data-word-kind="research"]:not([data-instant="true"])[data-word-active="true"] .source {
  transform: translateY(-2px);
  transition-duration: 80ms, 150ms;
}
.word[data-word-kind="research"]:not([data-instant="true"])[data-word-active="true"] .exchange {
  transform: translateY(0);
  transition-duration: 150ms, 180ms;
}
```

**Why these values:**

- `cubic-bezier(0.19, 1, 0.22, 1)` is the existing cursor's strong ease-out and the audit's reveal curve; most change happens promptly with a gentle settle.
- `80ms` text exit and `150ms` SVG entrance separate visual dominance quickly without adding a delay. An initial 40ms-delay candidate was rejected after actual frame inspection: source/SVG opacity was `.022/0` at40ms, creating a nearly empty slot.
- `150ms` opacity and `180ms` geometry keep the handoff below 250ms and follow the existing local motion scale.
- `2px` opposing positions establish continuity without moving the button, paragraph or reserved footprint; there is no scale, blur or glyph distortion.
- `100ms` SVG exit is shorter than entrance. Returning text begins immediately and resolves over `150ms`.
- All spatial overrides remain within `no-preference` and exclude `data-instant="true"`; keyboard and reduced-motion states remain immediate and static, as already deliberately implemented.

Retain input/check/return-arrow choreography unchanged. Retain the existing SVG, labels, active state, native semantics, pointer/touch toggling and focus behavior. Do not animate underline geometry. If intermediate-frame inspection shows visible double contours, reduce outgoing overlap rather than adding blur or a library.

## Conventions to follow

- `components/interactive-word.module.css`'s `.cursor` transition is the exemplar for easing and explicit transform/opacity ownership.
- `components/hero-intro.module.css` also uses `cubic-bezier(0.19,1,0.22,1)` for its small entrance.
- Keep `data-word-active` and `data-instant` as the existing state owners. No new helpers, dependencies, keyframes or timers.
- The workspace contains extensive unrelated uncommitted changes. Preserve them exactly and do not stage or commit.

## Steps

1. Re-read the current two interactive-word source files and snapshot the stylesheet before editing; preserve any new edits discovered since this plan.
2. Add the research-only CSS transition overrides inside the existing motion media query. Other words retain their current timing.
3. Inspect normal-motion entrance at 0/20/40/60/80/120/220ms and exit at 0/20/40/100/190ms. Use the actual CSS transition timelines, paused and scrubbed, rather than wall-clock waits alone. Do not add handoff delays; intermediate frames proved these create an empty interval with the strong curve.
4. Exercise pointer reversal during entry and exit. Confirm continuous retargeting, stationary button/paragraph bounds, and no stale delays after the direction changes.
5. Verify desktop/light and narrow/dark views, keyboard focus/Escape, touch toggles and reduced-motion/live-preference change. Run the existing intro tests and targeted checks.
6. Return the exact changed-file diff, test results, captures and limitations to the coordinator for motion review. No separate approval prompt is required for this reversible scoped change.

## Out of scope

- Do not alter SVG geometry, arrow timing, text, colors, hit areas, focus behavior, other words, About, hero role rotation or portrait animation.
- Do not add dependencies, run installs, build, stage or commit.
- Do not add tests mirroring CSS values; existing browser cases plus direct intermediate-state checks provide sufficient proof for this cosmetic change.

## Verification

**Checks**
- `PLAYWRIGHT_BASE_URL=http://localhost:3000 npx playwright test tests/e2e/hero-intro.spec.ts --project=chromium --workers=1` (reuse the running server).
- `npx eslint components/interactive-word.tsx`.
- `npx tsc --noEmit --incremental false`.
- Whitespace check for the owned stylesheet. Note that it is currently untracked, so ordinary `git diff` will omit it; inspect a before/after copy.

**Behavior**
- No paragraph or button bounds change between text and shapes at 1440/390/320px; no overflow.
- Entry and exit reverse from their current values when interrupted, with no snapping or long dead gap. No keyframes or mounting changes.
- Keyboard focus/Escape are immediate. Under reduced motion, all new transforms and transitions disappear, including when the preference changes while active.
- Touch toggles remain functional; the resting word and final SVG are unchanged.

**Feel**
- Capture/scrub the actual transitions frame by frame. Text should yield to the shapes as one handoff, with no obvious superimposed text/diagram or empty interval.
- Record a hover-in/out cycle and rapid reversal. Inspect again after the automated checks, including narrow/dark rendering.
- No gestures are being added. Physical touch hardware and other browser engines may remain unverified; state those limits.

## Audit coverage

Focused scope: only the research text-to-SVG swap. Stack is Next.js/React with CSS transitions; Framer Motion exists for a separate elastic word. Personality is a restrained portfolio with small exploratory interactions. Frequency is occasional discovery, not a high-frequency product control.

| Category | Result |
| --- | --- |
| Purpose & frequency | Existing explanatory scene is appropriate; preserve it. |
| Easing & duration | Improve the shared symmetric fade with the existing strong curve and faster exit. |
| Physicality & origin | Add a 2px directional cue on children only; stationary target. |
| Interruptibility & springs | CSS transitions already own the interaction; retain them. No spring needed. |
| Performance | Transform and opacity only. No observed reason to add compositor hints. |
| Accessibility | Existing keyboard/reduced/touch paths are retained and verified. |
| Cohesion & continuity | Primary defect: simultaneous text/SVG overlap; coordinate their handoff. |
| Missed opportunities | None added; user selected this transition only. |

## Status

Done; implemented by the scoped executor and motion review approved. Production delta is16 added lines in `components/interactive-word.module.css`; source markup, other word timings and existing arrow/check choreography are unchanged.

The first40ms-delay candidate was rejected after intermediate-frame inspection and the final implementation uses zero handoff delay. Scrubbed final source/SVG opacity:20ms `.156/.600`,40ms `.022/.863`,60ms `.0017/.951`; exit40ms `.863/.049`. Actual interruption retains identical opacity/transform start values and retargets continuously. Coordinator inspected entry20/40ms and exit40ms captures: a brief handoff without an empty slot, with the text almost absent by40ms.

Verification: final existing intro Chromium suite8/8 passed; targeted ESLint and TypeScript passed. Paused real CSS timelines, stationary bounds,320/390px touch toggles, keyboard/Escape, reduced motion and a live preference change passed. Owned CSS whitespace is clean. Captures and machine-readable measurements live in `plans/previews/024-*.png` and `024-proof.json`. Physical touch hardware and non-Chromium browsers were not tested; no builds, installs, staging or commits were performed.
