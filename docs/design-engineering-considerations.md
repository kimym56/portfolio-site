# Design Engineering Considerations (From Codex History)

A comprehensive synthesis of the design engineering, UX/HCI, motion craft, performance, and accessibility decisions made while building this portfolio website (`ymkim.vercel.app`), extracted from 162 Codex conversation threads (545 user prompts) recorded between September and November 2026.

Each item is tagged with its **current codebase status** (verified against `app/`, `components/`, `lib/`, and `public/`):
- **Adopted** — Live in the production codebase.
- **Partially Adopted** — Core idea is live, with a specific sub-feature omitted or altered.
- **Superseded / Reverted** — Implemented during exploration, then replaced or rolled back after evaluation.
- **Prototype Only** — Built in a standalone preview (`public/previews/`), not integrated into the main app.
- **Not Adopted** — Proposed/planned in Codex, not implemented in the current CSS/TSX.

---

## 1. Motion Craft & `animations.dev` (Emil Kowalski) Principles

Across the project, Emil Kowalski’s `animations.dev` skills (`$animate`, `$improve-animations`, `$review-animations`, `$find-animation-opportunities`, `$animation-vocabulary`, `$motion-react`) were used as a strict quality gate to eliminate decorative noise and calibrate feel.

### Restraint & Purposeful Motion
- **Function-first filtering** `[Adopted]`: Audited the entire site with `$find-animation-opportunities` and rejected decorative effects (e.g., letter ripples or text rolls on top-level navigation) that delay reading without clarifying state.
- **Tiny press compression (Emil’s recipe)** `[Adopted]`: In `components/site-header.module.css`, top navigation links keep hover instant and bold (no color shift) and add a `scale(0.97)` press compression over `150ms` (`cubic-bezier(0.25, 0.46, 0.45, 0.94)`) to confirm clicks tactilely without moving neighboring links.
- **Lightbox continuity** `[Adopted]`: In `components/project-image-lightbox.tsx`, replaced instant mount/unmount with a `280ms` entrance (`opacity: 0 → 1`, `scale(0.95) → 1`) and faster `180ms` exit (`cubic-bezier(0.25, 1, 0.5, 1)`), keeping focus trap and scroll lock active until the exit finishes.
- **Paper stacking curve tuning** `[Adopted]`: Refined the project paper stack transition (`600ms`) so the first `150ms` covers **45%** of the path instead of **78%**, removing the abrupt initial snap.

### Frame-by-Frame Reverse Engineering
- **3D letter roll hero wave** `[Adopted]`: In `components/rotating-role.tsx`, downloaded and extracted **521 native frames** from Rauno Freiberg’s reference clip (`0–3s` normal, `3–6s` slow-mo, `6–9s` normal) to measure exact cadence:
  - Corrected stagger from `35ms` to **`CHAR_STAGGER_S = 0.05` (`50ms` per letter)**.
  - Placed a stationary perspective slot around each glyph with a shallow behind-glyph pivot so outgoing and incoming faces roll through an edge-on position cleanly.
  - Added a **`90ms` outgoing lead** before incoming letters appear so both faces don’t overlap mid-air.
  - Kept `"I am a"` stationary so the eye anchors on the changing role.

### Eliminating Ghosting, Layout Shift & Crop Jumps
- **Opaque-underlay portrait dissolve** `[Adopted]`: In `components/rotating-portrait.tsx` (now rendered on About Me after the Home/About swap), replaced simultaneous 900ms crossfades (where 50% + 50% opacity let 25% background bleed through) with a `280ms` fade where the outgoing portrait stays opaque underneath until the incoming layer finishes.
- **Zero-shift bold navigation hover** `[Adopted]`: In `components/site-header.tsx` & `site-header.module.css`, hovering nav links changed `font-weight` from `500 → 800`, widening `"About Me"` by ~3px and shifting neighbors. Fixed with `display: inline-grid` (`grid-area: 1 / 1`) and an invisible `font-weight: 800` reserve span (`navLabelReserve`, `aria-hidden="true"`).
- **`clip-path` media comparisons (no crop recalculation)** `[Adopted — Evolved]`: Replaced flex-width pane resizing (which forced `object-fit: cover` to re-crop videos/images during hover) with fixed full-frame canvases revealed via `clipPath: inset(0 ${100 - position}% 0 0)` in `components/project-media-comparison.tsx`.
  - *Note:* An intermediate `300ms` hover-only `clip-path` split was **Superseded** by the interactive pointer-tracking wipe inspired by `animations.dev/learn/animation-theory/prototyping-interfaces`.
- **Stationary hit areas** `[Adopted]`: Moved hover transforms onto inner child elements (theme toggle, project rows, slides link, lightbox image) so clickable/hoverable bounds never shrink or jitter away from the pointer—keeping the Lightbox Close button stationary.

### Motion Vocabulary & Conceptual Metaphors
- **Shared element transition (story → tech stack)** `[Adopted]`: Highlighted terms in `components/about-history.tsx` transfer into tech-stack chips below the text.
- **Memory-haze photo dissolve (About Me)** `[Superseded / Reverted]`: Initially tried a blur-and-zoom memory effect (`scale(1.03) → 1`, `filter: blur(...) → 0px`), but reverted it after visual review because it felt tiring on the eyes; replaced with a **1:1 scale crossfade** (explicitly documented in `lib/projects.ts`).

---

## 2. HCI & Cognitive Ergonomics

### Reading Speed Grounded in Empirical Research
- **200 WPM conservative default (`300ms` per word)** `[Adopted]`: In `components/use-about-reading.ts`, `ABOUT_READING_WORD_MS = 60000 / 200` replaces fixed `2.8s`-per-segment timing with proportional word-based pacing:
  - Referenced **Brysbaert (2019)** (190-study meta-analysis: **238 WPM** average for English nonfiction, `175–300` typical) and **Rayner et al. (2016)** (faster reading reduces comprehension).
  - Intentionally chose **200 WPM** over 238 WPM (`252ms/word`) to accommodate technical terminology, ESL readers, and simultaneous photo inspection.
- **Reading-time transparency & control** `[Adopted]`: In `components/about-history.tsx`, added a `~37 sec read` estimate at the top-right of the story, a **Paused / Replay** cue when clicking or finishing, and removed distracting inline modals that covered text on hover.
- **Clean progressive reveal** `[Adopted]`: Rejected normal-to-bold word highlighting (which left the whole paragraph visually heavy) in favor of a smooth word fade-in (`ABOUT_READING_FADE_MS = 420`), ensuring highlighted tech-stack terms only transfer into chips **after** their last word finishes reading, and blurring earlier stacks when the AI-era stacks enter.

### First-Impression Attention vs. Calm Reading
- **Asymmetric hero timing** `[Adopted]`: Differentiated the **first delay** (`2s` after initial decode—within the `1.5–2s` HCI sweet spot so visitors notice the motion before navigating away) from **`5s` calm holds** between subsequent role swaps.
- **Home hero pause/resume UI** `[Superseded / Reverted]`: Initially added pause/resume controls on the Home hero, then explicitly removed them in thread `01a1345e`.

### Perceptual Duration & Solar Metaphor (Theme Toggle)
- **800ms IBM Carbon Expressive Ease sun-orbit** `[Adopted]`: In `components/theme-toggle.tsx`, `lib/theme-transition.ts`, and `app/globals.css`, evolved the theme switch from instant → `220ms` View Transition crossfade → `400ms` linear sunset/sunrise sweep → `480ms` sun orbit → **`800ms` with `cubic-bezier(0.4, 0.14, 0.3, 1)`** (Expressive ease-in-out).
  - **Why `600ms` felt faster than `480ms`:** Discovered during side-by-side comparison that uneven reveal pacing distorts perceived speed unless easing and reveal curves are held constant.
  - **Presentation-slide analogy:** For a full-screen expressive metaphor where the user consciously follows the sun/moon arc across the viewport, `800ms` with an earlier-starting expressive curve (`26%` progress at `200ms` vs `9%` for cubic) keeps the orbit readable without feeling sluggish.
  - **Edge-exit completeness:** Adjusted the sun to travel past the bottom-left corner rather than fading early.

---

## 3. Performance & Asset Engineering

### Solving the 173-Frame WebP Loading Bottleneck (`9.2 MB → 2.07 MB`)
- **Head-only sprite atlas packing** `[Adopted]`: In `components/cursor-tracking-character.tsx` and `public/frames/character-tracking-packed/`, solved the `10–15s` startup freeze (`11.5s` measured at `8 Mbps` when waiting for 173 separate WebPs totaling `9.2 MB`) **without** degrading initial visitors to 8–16 coarse poses:
  - Stored the stationary body + `CENTER` pose once.
  - Cropped only the changing head/neck region (~21% of frame area) for the remaining 172 poses into **4 WebP Q95 sprite atlases** (`9.2 MB → 2.07 MB`, reducing `8 Mbps` first-interaction latency from **`10.15s → 2.61s`**).
  - Added **per-file content hashing**, **hover/focus link preloading**, and **head-only canvas compositing**.
- **Swapping Home & About visuals** `[Adopted]`: Moved `CursorTrackingCharacter` to the Home hero (`components/hero-split.tsx`) and `RotatingPortrait` to About Me so the interactive centerpiece greets visitors immediately on `/`.

### 60fps Runtime Architecture (No React Re-Renders)
- **Canvas + `requestAnimationFrame` + refs** `[Adopted]`: In `components/cursor-tracking-character.tsx`, never simulated head movement with CSS 3D transforms (`perspective`, `rotateX/Y`), never sought `video.currentTime` at runtime, never alpha-blended two face frames, and stored `currentYaw`/`currentPitch` in refs on a `devicePixelRatio`-aware `<canvas>`—skipping redraws when the frame index is unchanged.

### Decode-Gated Transitions
- **Wait for `img.decode()`** `[Adopted]`: Hero portrait rotation timers in `components/rotating-portrait.tsx` start only after `decode()` resolves (not `img.complete`), preventing slow connections from advancing text onto a blank image slot.

---

## 4. Tactile Materiality & Editorial Visual Craft

### MOSU Dual-Layer Vellum Paper Menu
- **Dual-layer optical paper & grain** `[Adopted]`: In `components/project-papers.tsx` and `project-papers.module.css`, implemented warm paper tones, `backdrop-filter`, inline single-definition SVG `<feTurbulence>` grain, resting physical offset, dark-mode paper parity, and transparent image backing (`Sellpath` dark/light screenshots).
- **Z-index & readability fixes** `[Adopted]`: Fixed stacking order during `Layered → Separate` transitions so the secondary sheet stays behind the primary project sheet and tuned stacked text contrast.
- **Floating bottom-right toggle** `[Adopted]`: In `components/project-paper-controls.tsx`, placed a floating toggle at the bottom-right with copy **“Try stacking them” / “Spread them out”** and a Sanjid-inspired icon morph.
- **“Behind story” mosaic/overlay concept** `[Superseded / Reverted]`: Replaced by the **Project overview** + **Design decisions** two-sheet structure (`01a1b01a`, `01a1ba96`).
- **Figma-style magnetic snapping on paper drag** `[Prototype Only]`: Built and verified in `public/previews/mosu-paper-menu.html`, not integrated into `components/project-papers.tsx`.

### Brand Identity & Interactive Intro Sketch
- **Autograph SVG logo** `[Adopted]`: In `components/signature-logo.tsx`, converted signature to SVG with a looping draw-on autograph animation (inspired by `bendd.me`), tuned to `28px` height.
- **Home intro interactive words** `[Adopted]`: In `components/hero-intro.tsx` & `interactive-word.tsx`, implemented `Design` (diagonal dot-to-dot drag, `480ms`), `UX and HCI` (interactive demo), and `frontend development` (typing `const ui = <App />`).
- **Semantic color restraint** `[Adopted]`: Tuned palette restraint (Coolors `Neutral Harmony Bliss` exploration) so the intro stays quiet until interaction.

### Visual Consistency
- **`4px` border radius & `1:1` comparison framing** `[Adopted]`: Standardized `4px` border radius across project and About images and standardized Mimesis comparison videos to `1:1` (`1080×1080`).

---

## 5. Typography, Layout Hierarchy & Responsive UX

### Micro-Spacing & Visual Grouping
- **Tighter intro hierarchy** `[Adopted]`: Reduced Title → Subtitle gap (`24px → 12px`) across Projects, About, and Contact, and Desktop Subtitle → Filters (`48px → 36px`), plus `8px` gaps on `/contact` and tech-stack lists.
- **Inline attribution** `[Adopted]`: In `lib/projects.ts` (`urlNote`), added `* Now Worksine; service and UI changed after I left.` beside the Sellpath link.

### Readability & Responsive Line Measure
- **26–28ch / 32ch `text-wrap: pretty` margin-note summary** `[Not Adopted]`: Proposed in thread `01a1df2a` for stacked desktop (`26–28ch`) and mobile (`32ch`) project summaries; `components/project-detail.module.css` currently retains `54ch` and `text-wrap: balance`.
- **About Me height alignment** `[Adopted]`: Matched the desktop visual height on `/about` to the combined height of the story text + tech stack column.

### Mobile UX & Information Architecture
- **Linear-style mobile navigation** `[Adopted]`: In `components/site-header.tsx`, replaced a 2-line wrapped mobile header with a single-row bar opening a Linear-inspired full-screen menu with theme/dev controls tucked cleanly inside.
- **Mobile single-paper mode & compact project rows** `[Adopted]`: Defaulted mobile project view to single-paper layered mode and placed the `↗` arrow beside the project title.
- **Microcopy & case study framing** `[Adopted]`:
  - `"View as slides"` in `lib/site-copy.ts` (replacing `"View portfolio slides"`).
  - `"Behind this site"` footer link in `components/site-footer.tsx`.
  - Restructured project case studies into **Project overview** + **Design decisions** (two decisions per project with tradeoffs and evidence limits).

---

## 6. Accessibility, Input Modalities & Fail-Open Resilience

- **Comprehensive `prefers-reduced-motion`** `[Adopted]`: Disables hero auto-rotation, nav press compression, lightbox scaling, hover translations (retaining color feedback), and continuous cursor tracking (locks to canonical `CENTER` frame); switches theme transitions and comparison wipes to instant state changes; prevents completed row reveals from re-hiding when toggling reduced motion back off.
- **Pointer & touch differentiation** `[Adopted]`: Gates hover effects and cursor tracking behind `(pointer: fine)`; touch-only devices receive the stable `CENTER` portrait and static `50/50` split comparisons.
- **Fail-open detail reveals** `[Adopted]`: Fixed `IntersectionObserver` threshold traps (35% visibility / missing observer) and added persistent visibility markers for keyboard focus.
- **Touch targets & semantics** `[Adopted]`: Enlarged invisible hit areas on Back/Close controls without altering visual size, kept `aria-hidden="true"` on duplicate sizing spans, and supported full keyboard navigation (`Left`/`Right`/`Home`/`End`/`Escape`).

---

## 7. Design Engineering Tooling & Verification Culture

- **In-app Dev Mode (`</>` toggle)** `[Adopted]`:
  - **Hero countdown timer** above `"Hi"` synced to the `decode()`-gated deadline.
  - **Cursor-tracking debug grid & frame HUD** (`components/character-debug-toggle.tsx`, `character-frame-map.ts`) showing live frame index (`0–172`) and directional sectors to catch missing frames and the 11 o’clock seam jump.
  - **Theme transition tuner** (`components/theme-motion-controls.tsx`) with live duration, easing preset (`Expressive ease-in-out`, `Ease-in-out cubic`, `Responsive ease-out`), `0.1×–1×` slow-motion playback, and sunrise/sunset replay.
  - **MOSU paper real-time tuner** (`components/project-paper-controls.tsx`) for opacity, blur, and contrast.
- **Cross-environment QA** `[Adopted as process]`: Audited in Chromium across 5 viewport widths (`320px`, `375px`, `390px`, tablet, `1440px`), touch emulation, and throttled `8 Mbps` / `3G` connections; isolated third-party extension interference (Urban VPN `bis_skin_checked` hydration mismatches).
