# 023 — Read About as a continuous story

**Status:** Implemented and integrated into the primary workspace; reviewed and verified. Changes remain uncommitted.
**Commit:** `c0f5058` plus the existing uncommitted About implementation, inspected 2026-10-24.
**Category:** Purpose, hierarchy and spatial continuity. This is an approved design replacement, not a claim that every existing animation is defective.
**Scope:** About component, its stylesheet, copy/types and focused tests. No new dependencies.

> Implementation workflow: use `superpowers:executing-plans` task by task. Preserve unrelated working-tree edits. This plan supersedes 019–022; do not implement those first.

**Goal:** Show the complete concise history on the left and a matching photo on the right, using phrase emphasis to guide reading and technology labels traveling from related prose into a stable bottom collection.

**Architecture:** Keep `AboutHistory` as the owner of selection, playback, image readiness and collection. Replace hidden chapter panels and the milestone timeline with five permanently visible paragraphs. Use one boundary-based playback clock, CSS opacity transitions for emphasis/photos, and native Web Animations for temporary skill transfers; no frame-by-frame React state.

**Tech stack:** Next.js 16, React 19, TypeScript, CSS modules, native Web Animations API. Framer Motion is installed but unnecessary here.
**Spec:** The approved design and complete behavior contract are embedded below. No conversation context is required.

## Comparison and decision

| Aspect | Current About | Earlier plans 019–022 | Selected design |
| --- | --- | --- | --- |
| Story | One hidden/visible chapter at a time | One coordinated chapter stage | Five short paragraphs visible throughout |
| Progress | Year tabs and a filling line | Shared milestone line below stage | Phrase emphasis moving through the story |
| Photo | Active chapter photo | Direction-aware chapter handoff | Crossfade only at paragraph boundaries |
| Skills | Appear on chapter selection | Archive when chapter finishes | Copy travels from related words into its reserved slot |
| Reading control | Wait, select tab or use arrows | Same | Read freely, select a paragraph, pause or replay |

Remove the pipeline, connecting line, milestone dots, large chapter headings and duplicate dates/counters. This deliberately supersedes the earlier progress-bar request: reading emphasis now carries progress. Keep a small current date beside the controls and the full experience title in the photo caption.

## Current source and reusable conventions

| File | Current responsibility / location |
| --- | --- |
| `components/about-history.tsx:26–74` | Playback, environment gating, furthest-index collection and keyboard selection |
| `components/about-history.tsx:80–115` | Timeline tabs and mutually exclusive story panels to replace |
| `components/about-history.tsx:135–155` | Keep image readiness/failure handling; replace chip arrival behavior |
| `components/about-history.module.css` | Fullscreen height, responsive columns, photo crossfade and current keyframes |
| `components/about-page-content.tsx` | Title, subtitle and layout wrapper; adjust only if compact spacing needs it |
| `lib/site-copy.ts:28–64`, `types/site.ts:32–44` | Existing five experiences and their image/tag metadata |
| `tests/unit/pages/about-history.test.tsx` | Selection, keyboard and failed-image coverage |
| `tests/unit/pages/about-page-tech-stack.test.tsx` | Collection and backward-navigation coverage |
| `tests/unit/pages/about-page-copy.test.tsx` | Old biography removal and page copy |
| `tests/e2e/about-playback.spec.ts` | Real playback and viewport behavior |

Current excerpts to locate before editing:

```tsx
const running = playing && !complete && environment === "visible"
  && (readyImages.includes(active.image) || failedImages.includes(active.image));
const accumulatedSkills = [...new Set(chapters.slice(0, furthestIndex + 1).flatMap(chapter => chapter.tags))];
// Current advance is driven by this visible timeline animation:
<span key={chapter.id} className={styles.fill}
  data-milestone-progress="active" onAnimationEnd={advance} />
```

```css
.panel { grid-area: 1 / 1; visibility: hidden; opacity: 0;
  transform: translateY(.5rem); pointer-events: none; }
.fill { animation: milestoneFill 8s linear forwards; animation-play-state: paused; }
.history[data-keyboard="false"] .skillList li {
  animation: skillArrive 280ms cubic-bezier(.25, 1, .5, 1) both;
}
```

Use this component's existing `useSyncExternalStore` environment subscription, deduplicated photo rendering and load/error sets as exemplars. Keep the existing photo curve `cubic-bezier(.25,1,.5,1)` and 280ms duration. Reuse local color tokens and Manrope (`--font-regular`). Do not use `--font-bold` for emphasized prose: it is a different serif family, Cormorant Garamond.

## Copy and data contract

Use the following concise copy at every normal viewport size. Each numbered line is one paragraph with two reading beats separated here by `|`; the separator is not rendered. Render a normal space between beats. Retain full existing dates, titles, photos and truthful sample-photo label in metadata/caption.

1. **Yonsei:** “At Yonsei, I studied Computer Science | and explored UX research and interaction design.”
2. **HCI Lab:** “In HCI research, | I analyzed gaze and cursor data to understand pointing.”
3. **Matey:** “In San Francisco, I interviewed Matey users | and built with Figma and React Native.”
4. **Sellpath:** “At Sellpath, I built calling interfaces | with React, Next.js, TypeScript, WebSocket and WebRTC.”
5. **Today:** “Today, I explore interaction design | with WebGL, Claude Code and Codex.”

These are concise summaries of the existing content, not new employment or proficiency claims. Keep existing chapter metadata for now; migrate rendered story/tag ownership to structured beats and remove redundant `story`/`tags` fields after confirming their consumers with `rg`.

```ts
// Inline in AboutCopy.chapters; no separate service or generic animation schema.
beats: {
  parts: { text: string; skills?: string[] }[];
}[];
```

Plain parts retain their spaces and punctuation verbatim. A part with `skills` is the measurable source span. Author only these associations:

| Paragraph / beat | Source words | Collected labels |
| --- | --- | --- |
| Yonsei / 2 | UX research | UX research |
| Yonsei / 2 | interaction design | Interaction design |
| HCI / 1 | HCI | HCI |
| HCI / 2 | gaze and cursor data | Data analysis |
| Matey / 2 | Figma | Figma |
| Matey / 2 | React Native | React Native |
| Sellpath / 2 | Each named technology | Its matching label: React, Next.js, TypeScript, WebSocket, WebRTC |
| Today / 1 | interaction design | Interaction design (already collected; no second flight) |
| Today / 2 | Each named technology | WebGL, Claude Code, Codex |

The Data analysis chip comes from the related experience phrase; it does not pretend that label literally appears in the sentence. Derive the 14 unique destinations in first-appearance order from these mappings. Never parse prose with substring matching to infer skills.

## Visual target and invariants

- Full story is readable on first render, with or without JavaScript. No typing, word reveal, hidden future sentences or dim text below 4.5:1 contrast.
- Desktop: text left, photo right; bottom collection spans both columns. Use the existing fullscreen `calc(100svh - 7.5rem)` shell. Controls stay between story/photo and collection.
- Above 768px: retain the current `1fr .9fr` columns; prose 16px/26px, paragraph gap 12px. At 768px and below: use `minmax(0,1fr) clamp(64px,22vw,112px)`, 12px column gap, prose 14px/20px and paragraph gap 8px. Keep right-hand photos, with `object-fit: cover`; never stack the photo underneath the story.
- Compact the page title to 28px/32px and subtitle to 12px/18px on mobile. No separate paragraph headings. Let each paragraph itself be the selection target, at least 44px high.
- Skills: 11px/16px minimum, 4px gaps, 2px 6px padding. All 14 slots occupy their final layout space from initial render; unreached labels have `visibility:hidden` and `aria-hidden=true`. This reserves the actual wrapped height rather than a guessed fixed height. Collected chips never move or replay an entrance.
- Normal viewport targets: 1440×900, 1280×720, 820×1000, 390×844 and 320×740, with all skills collected. Short screens below 640px and actual browser zoom may scroll vertically for accessibility; never clip text or reduce it below the stated sizes. If a target fails, first remove surplus title/control spacing and widen text within the specified layout; report any remaining conflict instead of hiding content.
- Active beat becomes weight 700; other beats stay weight 400. The previous beat returns to regular as the next activates. Only one beat is emphasized. On final completion, retain the last beat's emphasis.
- Reserve bold text width so changing emphasis never changes line wrapping. Tokenize each beat into words and whitespace, preserving punctuation. For each word use an inline grid containing a semantic regular layer and an `aria-hidden` bold layer in the same grid cell; both participate in intrinsic sizing. The active beat swaps their opacity over 180ms `cubic-bezier(.19,1,.22,1)`. The bold layer is never semantic duplicate content. Keep spaces as real text nodes; verify copy/paste and accessible text. No per-word delays: the whole beat changes together.

```css
.word { display: inline-grid; vertical-align: baseline; }
.word > span { grid-area: 1 / 1; }
.regular { font-weight: 400; opacity: 1; }
.bold { font-weight: 700; opacity: 0; }
.beat[data-active="true"] .regular { opacity: 0; }
.beat[data-active="true"] .bold { opacity: 1; }
/* Apply the 180ms opacity transition only for automatic/pointer playback
   under prefers-reduced-motion: no-preference. */
```

## Playback and collection contract

Flatten the ten beats in chronological order. Use one local clock for the active beat, with two boundaries: collect at **2100ms**, advance at **2800ms**. Total automatic reading time is 28 seconds plus image-loading waits. These are editorial reading holds, not 2.8-second UI transitions. All text remains freely readable, and Pause is always available.

| Event | Required behavior |
| --- | --- |
| Initial render | First beat active, no skills collected; automatic clock starts only after hydration, visible document, no reduced motion and current image load or failure |
| Collect boundary | Add newly reached labels to the collected set; start their decorative transfers; destinations become visible when each flight finishes |
| Advance boundary | Activate next beat; change photo only when entering another paragraph; after final beat hold final state and show Replay |
| Pause / hidden document / unresolved image | Freeze remaining clock time and in-flight Web Animations; resume from the same time when allowed; hidden status never changes the user's explicit pause choice |
| Paragraph pointer selection | Pause, cancel flights, settle earned destinations, set its first beat active at elapsed 0; collect skills from preceding paragraphs immediately, no skipped flights |
| Previous / Next | Same selection rules; operate on paragraphs, disabled at endpoints |
| Keyboard selection | Same state changes immediately; no photo, emphasis or transfer motion |
| Backward selection | Preserve all previously earned skills; no duplicate chips or repeat flights |
| Resume | Continue current beat from saved elapsed time, never restart it |
| Replay | Cancel old callbacks/animations, empty collection, reset beat/time to zero and start if motion/visibility allows |
| Reduced motion initially or toggled on | Disable autoplay; settle flights; use manual paragraph selection, immediately collecting skills through the selected paragraph so all skills remain reachable without playback |
| Reduced motion toggled off | Remain paused until explicit Play; do not resume automatically |
| Resize / font layout change / zoom / scroll during flight | Settle existing flights immediately; measure fresh coordinates only for later transfers |
| Unmount | Clear timeout, unsubscribe observers/listeners and cancel all owned animations; no late updates |

Implement a single timeout scheduled for the next boundary, using `performance.now()` plus saved elapsed time. Keep mutable timer/animation handles in refs, durable active/collected/playing state in React. Each callback validates the current playback generation and running state before committing. Increment generation on selection/replay/unmount. If delayed execution crosses both boundaries, process collection then advancement once, settle overdue transfers, and start the next beat with a fresh hold; never fast-forward multiple unread paragraphs.

Remove the old CSS timeline animation and `onAnimationEnd={advance}` entirely. Do not add a second independent interval or use skill-flight completion to advance the story. Clear/replace the scheduled timeout when the running gate changes; Strict Mode cleanup must leave only one clock. A simple local hook in `components/use-about-reading.ts` is allowed if it makes lifecycle ownership clearer; keep it specific to this component.

## Skill transfer specification

At the collection boundary, read all source and reserved destination rectangles once, then perform writes. Source spans stay unchanged. Render a temporary, `aria-hidden`, pointer-events-none chip copy in a fixed overlay portaled to `document.body`, so parent entrance transforms cannot distort coordinates.

- Start at the center of the associated inline source span, end at the center of its reserved chip.
- Use the destination chip's dimensions and styling for the overlay. Set its static `left/top` at the destination and animate the complete `transform` string from `translate(dx,dy) scale(.96)` to `translate(0,0) scale(1)`; opacity 0→1 in the first 15% of travel.
- Duration **460ms**, curve **cubic-bezier(.645,.045,.355,1)**. This on-screen travel is longer than a small fade because it crosses the story-to-collection distance. No arc, bounce, spinning, blur or trail.
- New labels in one beat start **40ms** apart. Five Sellpath transfers finish within 620ms, inside the 700ms collection-to-advance window. Already earned labels launch nothing and consume no stagger slot.
- On successful finish, reveal the destination, remove its overlay and release the animation handle. No second landing bounce or glow.
- If geometry is missing/zero, Web Animations is unavailable, motion is reduced, or a transfer is canceled: reveal the earned destination immediately. Catch canceled `finished` promises; completion must be idempotent and generation-safe.
- Pause freezes native animations and the reading clock together. Selection/Replay cancels rather than retargeting outdated flights; selection settles earned labels, Replay clears them.
- Derive available/hidden/in-flight destination presentation from collected labels plus the currently owned flight handles. Do not maintain several competing collection counters.

```ts
const animation = node.animate([
  { transform: `translate(${dx}px, ${dy}px) scale(.96)`, opacity: 0 },
  { opacity: 1, offset: .15 },
  { transform: 'translate(0px, 0px) scale(1)', opacity: 1 },
], { duration: 460, delay: ordinal * 40,
     easing: 'cubic-bezier(.645,.045,.355,1)', fill: 'both' });
// Owner pauses/resumes/cancels this handle and always removes the overlay.
```

## Accessibility and input

Use an ordered list of five paragraphs with visually suppressed list markers. Put each paragraph's inline text inside a native button styled as prose; accessible name is its complete sentence, and current selection uses `aria-current="step"`. All five remain in the accessibility tree. Use normal Tab order; Left/Right and Home/End on a paragraph select/focus previous/next/first/last, preserving the current wrapping arrow behavior. Enter/Space selects via native button behavior. Pause when focus enters story controls; autoplay never moves focus.

Expose Play/Pause/Replay, Previous experience and Next experience with at least 44×44px targets and visible focus styles. Do not announce every beat or collected skill in a live region. A compact manual-selection status may announce the current experience and date. Only the active image has a meaningful alt; keep failed-image fallback and sample-photo disclosure.

Reduced motion: no automatic progression or spatial transfers; pointer-driven photo/emphasis changes may use a 120ms opacity fade, keyboard changes are instant. Preserve all text, collection and navigation meaning. No scroll-driven or wheel-hijacked interactions.

## Ordered implementation tasks

### 1. Replace the panels with the complete story

- [x] Read this plan and recheck the listed source excerpts and dirty diff before editing. Do not overwrite unrelated work or assume the previously prepared worktree is current.
- [x] Update `types/site.ts` and `lib/site-copy.ts` with the exact beat/part schema and copy/mappings above. Confirm old `story`/`tags` consumers before removing those fields.
- [x] Replace tabs/panels with permanent prose and paragraph buttons. Add the stable word layers, responsive columns, reserved collection slots and manual selection. Preserve image behavior. Remove timeline selectors/keyframes and the blanket skill entrance animation.
- [x] Update the three focused unit files to assert all five sentences are accessible simultaneously, paragraph selection syncs photo, keyboard navigation preserves focus, failed images do not hide text, and the previous biography is absent. Assert 14 distinct skill destinations, hidden until earned. Reuse existing image mocks.

### 2. Connect reading progression and stable collection

- [x] Implement the single beat clock and event table. Use the existing environment subscription and image gating. Add Pause/Resume/Replay and final hold without changing unrelated page entrances.
- [x] Add focused fake-timer unit checks: at 2099ms no first-beat collection; at 2100ms only mapped labels are earned; at 2800ms exactly one beat advances. Use the HCI first beat to test collection because Yonsei first beat intentionally has no skills. Pause for 10 seconds and resume to the exact remaining boundary. Add stale-callback, replay, failed-image, backward-selection and reduced-motion toggle cases.
- [x] Update stack tests: first paragraph starts empty; manually selecting Matey collects preceding skills; resuming through Matey's second beat earns Figma/React Native; returning to Yonsei preserves those labels; replay clears them. In reduced mode selecting Today makes all 14 labels visible immediately.

### 3. Add transfer motion and verify the integrated page

- [x] Implement owned native transfer handles and overlay rendering exactly as specified. Add resize/font/scroll cleanup and unsupported-API fallback. Record source/destination geometry before writes; never measure per animation frame.
- [x] Replace timeline-specific Playwright selectors with paragraph buttons and observable active-beat/collection states. Preserve real timing, hidden-document and image-failure coverage. Do not merely test removed animation names.
- [x] Run the focused verification below, inspect screenshots and a full playback recording, and adjust only within the specified visual bounds. Record actual results and any unresolved viewport/physical-device limitations in this plan before reporting completion.

## Verification

Run against the implementation, not during this planning pass:

```sh
npm test -- tests/unit/pages/about-history.test.tsx tests/unit/pages/about-page-tech-stack.test.tsx tests/unit/pages/about-page-copy.test.tsx tests/unit/pages/inner-page-stagger.test.tsx tests/unit/pages/character-page-swap.test.tsx
npx tsc --noEmit
npx eslint components/about-history.tsx components/about-page-content.tsx lib/site-copy.ts types/site.ts tests/unit/pages/about-history.test.tsx tests/unit/pages/about-page-tech-stack.test.tsx tests/unit/pages/about-page-copy.test.tsx tests/e2e/about-playback.spec.ts
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/about-playback.spec.ts tests/e2e/rotating-portrait.spec.ts --workers=2
git diff --check
```

Include any newly created local hook in targeted lint. Reuse the existing server only after verifying it serves the edited checkout.

- [ ] At each target viewport, compare story word rectangles before/during/after emphasis: no wrap or position change greater than 1px. Verify every paragraph, controls and fully collected stack fit; no horizontal/document vertical overflow at normal size.
- [ ] Check real 200% browser zoom and a 320×568 short viewport: vertical reflow is allowed, content/focus are never clipped. Check light/dark contrast and readable inactive text.
- [ ] Scrub a transfer at start/midpoint/end: source words remain stationary, overlay originates at their center, lands within 2px of its target, and disappears with exactly one chip visible. Existing chips retain identical rectangles and no animation handles.
- [ ] Rapidly select paragraphs, replay during flight, pause halfway, switch tabs and toggle reduced motion: no orphan overlays, stale skill arrivals or unintended progression. Resize during a flight and verify immediate clean settlement.
- [ ] Block the current photo request: story remains readable and playback resumes after the failure fallback. Repeated use of the same photo does not flash or remount it.
- [ ] Record all 28 seconds in normal motion and manual navigation in reduced motion. Review transitions frame by frame: emphasis should feel like reading two natural phrases, not karaoke; five simultaneous Sellpath labels must remain legible. If 460ms feels too fast for the longest path, report that observation before changing the prescribed timing.
- [ ] Inspect keyboard focus and accessible names; copying story text must not duplicate words. Check a physical touch device if available and report emulation honestly if unavailable.

## Scope boundaries and known limits

Do not change Home, header/footer, character animation, Projects, global font loading, dependencies or unrelated page transitions. Keep existing illustrated images honestly labeled; obtaining personal photos is separate. Do not install an animation library, add a scroll timeline, invent skill proficiency levels or restore the old biography/static tech list.

Previously observed unrelated browser failures concern About's existing page-reveal expectation and the Projects vertical grid. Recheck failures before attributing them, and do not fix those areas as part of this plan. Earlier test passes describe the current chapter version, not this unimplemented design.

The planning-only restriction above described the original planning pass. The approved implementation has now been executed; evidence follows.


## Implementation evidence — 2026-10-24

Implemented the exact five paragraphs / ten structured beats and fourteen unique skill destinations. Removed the timeline, mutually exclusive panels, and old story/tag ownership. Stable regular/bold word layers reserve layout width; a scoped copy handler preserves ordinary prose and paragraph breaks while omitting decorative bold layers. The specific `use-about-reading.ts` hook owns one boundary timeout and saved elapsed time. Native fixed body overlays own transfer handles and settle on selection, reduced motion, resize, scroll, font layout changes and unmount.

Verification from `/Users/yongminkim/.codex/worktrees/f948/site`, webpack dev server on port 3100:

- Focused unit suite: **9/9 passed**. Covers all five accessible sentences, photo selection, keyboard navigation, image failure, exact 2100/2800ms boundaries, ten-second pause/resume, hidden document, stale selection callbacks, overdue callback advancing only one beat, preference toggle, fourteen reserved destinations, retained earnings and replay.
- `npx tsc --noEmit`: passed.
- Targeted ESLint including `components/use-about-reading.ts`, three focused unit files and both browser files: passed without warnings.
- `git diff --check`: passed.
- Browser verification: **all 16 cases passed** against port 3100 (15 cases in the combined run, plus the final transfer-lifecycle case passed on its focused rerun). The transfer assertion was changed from coarse retry polling to waiting for attachment so a 460ms flight cannot be missed between retries. Full real-time reading, pause/replay, hidden-document and reduced-motion gates, five viewport/word-geometry checks, photo failure, navigation, stable photo layout, dark mode, transfer pause/resize/selection cleanup are covered.
- Independent visual review by coordinator: all normal viewport targets inspected; 320px required only narrower 8px card side padding and removal of surplus title/card spacing. Prose remains 14px/20px and controls 44px. Browser assertions check stack bottom against footer top, rather than checking document overflow alone.
- Full real-time playback recorded in `/tmp/about-023-recording`, reviewed with a six-frame contact sheet: final beat 9, fourteen earned labels, zero remaining transfers; Replay returns to beat 0 and clears collection. Photos follow paragraph boundaries. Manual reduced-motion screenshots inspected at 320, 390, 820, 1280 and 1440px.
- Transfer samples at start, midpoint and end confirmed exact source centers and correct reserved targets, accounting for the 40ms stagger. Existing slots remain stable. No source text displacement.
- 320×568 emulation permits vertical scrolling with readable prose and reachable controls. Light/dark screenshots and keyboard interaction inspected.

Limitations: native browser 200% zoom and a physical touch device were unavailable and are **not claimed verified**. Responsive browser emulation and the short viewport were verified. Existing illustrated/sample-photo disclosure remains. No new dependencies or changes to unrelated page entrances, Home, Projects, header/footer or global styles.

### Primary workspace verification

Integrated only the eleven task-owned files after verifying their original SHA256 hashes. All unrelated snapshot files remain unchanged. On the primary workspace: **14/14 focused unit tests**, TypeScript, targeted ESLint and whitespace checks passed. All **five fullscreen viewport cases** passed again against the primary server at `http://127.0.0.1:3000/about`. The sixteen unique browser cases had passed in the isolated implementation (combined run plus focused transfer-lifecycle rerun). Independent motion/accessibility review approved the final source.

Screenshots and playback contact sheet: `output/visualizations/about-continuous-320.png`, `about-continuous-1440.png`, `about-continuous-dark.png`, `about-continuous-sequence.png`. No commits, dependency changes, publishing or unrelated fixes.

### User-requested character reading refinement

The user subsequently requested character-by-character emphasis instead of phrase-wide changes. This supersedes the phrase-level emphasis specification above. Each character now crossfades between the existing regular/bold layers over 70ms, staggered across the first 2000ms of its reading beat. Completed beats remain bold so the reading emphasis continues through the story. Native CSS animation play state uses the same running gate as playback, including image waits, document visibility and pause. Selection/replay revisions reset character timelines; reduced motion uses immediate static emphasis. No per-character React timers or renders were added.

Verification: 11 focused unit tests and six browser cases passed, including character progression, precise visual pause, reset, retained emphasis, reduced motion, and all five fullscreen sizes. TypeScript and targeted ESLint passed. Existing HCI video changes were preserved. Screenshot: `output/visualizations/about-character-reading.png`.

### Temporary color sweep replaces accumulated bold

User rejected the final all-bold appearance and approved a temporary character color sweep. The current implementation uses a single regular-weight text layer. Each character accents and returns to the body color over 300ms, with starts distributed over 1800ms. Completed passages remain regular. Related technology source words stay accented only while their transfer is active. Removed duplicated bold text, reserved bold widths, and the custom clipboard handler; natural selection now preserves prose. The existing shared playback gate still pauses character effects and reduced motion leaves text static.

Verification: 11 focused unit tests, TypeScript, targeted ESLint, and seven browser cases passed after correcting a CSS-module selector scope error. Browser coverage includes five fullscreen sizes, temporary color progression, exact pause/resume, completed-text color/weight, natural copy, reduced motion, and transfer cleanup. Direct inspection confirmed HCI source text is accent-colored at weight400 during transfer and returns to its body color at weight400 on settlement. Screenshot: `output/visualizations/about-color-reading.png`. This supersedes the accumulated-bold follow-up above.

### Motion word-reveal reference — 2026-10-25

User selected https://motion.dev/examples/react-text-scroll-word-reveal and explicitly requested no scrolling. Inspected the example's published code: START_OPACITY0.15, SPREAD0.8, WORD_DURATION0.2 with linear progress mapping. Adapted that visual behavior to the existing automatic 2100ms reading interval: word starts spread over1680ms, each reveal lasts420ms, and revealed words remain fully opaque at font-weight400. This replaces the temporary character color sweep. The existing clock, pause/replay, photos, HCI video and skill transfer lifecycle remain in place. Native CSS opacity animation implements the same mapping without adding a dependency or scroll listener. Reduced motion shows all words immediately.

Verification: 11 focused unit tests, seven browser cases, TypeScript, targeted ESLint and whitespace checks passed. Browser tests confirm automatic reveal at scrollY0, exact visual pause, persistent full-opacity regular-weight text, reset, natural copy, reduced motion, transfer cleanup, and five fullscreen viewports. Screenshot: `output/visualizations/about-word-reveal.png`.

### Narrative copy and Home-style highlights — 2026-10-25

Rewrote the five experiences as a connected first-person story using existing biographical facts. The Sellpath paragraph now describes the work rather than listing five technologies; its related phrases still supply the same five collected skills. Added an optional typed highlight to story parts, using Home's research blue, design purple, code cyan and muted yellow marker. Only five phrases (ten words) are highlighted; every word remains weight400 and decorations participate in the existing opacity reveal. No new popovers or motion, and Home itself is unchanged.

Preserved the current responsive layout, including the independently updated stacked mobile layout and HCI media. Verification: 11 focused unit tests, ten browser cases covering layout/reveal/transfers, TypeScript, targeted lint and whitespace checks passed. Inspected desktop light and mobile dark screenshots; `output/visualizations/about-story-highlights-dark.png`.

### Interactive words, beyond static highlights — 2026-10-25

Added five small interactive previews: interaction design opens a compact/roomy flow sketch; gaze/cursor text opens a pointer-target response experiment; Matey opens a greeting interface prototype; interfaces opens a simulated call/transcript card; interaction experiments opens a bounded draggable spring toy. Hover, tap, or keyboard activation opens native top-layer popovers clamped to the viewport. Opening/focusing a phrase pauses the existing reading clock. Dismissal supports Escape, close buttons, outside click, and pointer leave when no control retains focus. Internal scrolling remains usable on short screens; external scrolling dismisses only after the phrase anchor actually moves.

Paragraph selection and inline phrase buttons are siblings, avoiding nested controls. Word reveal timing, story text, skill transfers, HCI video, Home itself and existing responsive layouts remain intact. Motion uses installed Framer Motion only for the spring toy; other interactions use CSS/native browser behavior. Keyboard changes are immediate, and reduced motion offers static alternatives. No contact, microphone, network-send or other real-world side effects are attached to the demos.

Verification: 11 focused unit tests passed. Final24-case Chromium run passed new preview interactions, drag/return, keyboard focus/dismissal,320/390px touch previews, internal scrolling at240px height, existing layout, copy, reveal, skill transfers and photo behavior. The full28-second playback/replay and visibility tests also passed in the preceding run. TypeScript, targeted lint and whitespace checks passed. Independent review approved corrected focus-aware dismissal, scroll handling and trigger-relative transform origins. Existing HCI photo expectations and paragraph selectors were updated to reflect the current media and separate controls. Physical touch hardware and other browser engines remain untested.

Preview screenshots: `output/visualizations/about-playground-design.png` and `output/visualizations/about-playground-mobile.png`.
