# Portfolio "Behind Story" Interaction & Motion Analysis
**Project Context:** `YMKim` Portfolio — Project Detail Page (`Sellpath`)  
**Design Language Inspiration:** Layered Information Design · Translucent Vellum / Tracing Paper Overlay · Layered Editorial Design · High-Craft Design Engineering

---

## 1. Visual Audit of Your Current Layout

Before comparing interaction models, it is critical to anchor the analysis in the exact spatial constraints of your current project page:

1. **Grid Architecture:** Each section (e.g., *"What This Project Is"*) uses an **asymmetric 2-column editorial layout** (~40% Left Text Column / ~60% Right Media Column).
2. **Typographic Hierarchy:** Classic high-contrast editorial serif for headings (`Sellpath`, `What This Project Is`) paired with a clean neo-grotesque sans-serif for body copy and metadata (`Frontend Engineer`).
3. **Whitespace Distribution:** Because the right-hand product screenshot (`Sales dashboard`) is taller than the concise 4-line paragraph on the left, **there is a natural pocket of vertical whitespace (~140px–200px) directly beneath the left-column text**.
4. **Aesthetic Tone:** Quiet, airy, print-inspired minimalism. Any new animation or overlay must feel **tactile, intentional, and restrained**—avoiding flashy gaming tropes or heavy UI chrome.

---

## 2. Head-to-Head Analysis: Idea 1 vs. Idea 2

### Idea 1: Mosaic Text Reveal + Separate "Multi-View" Split Button
> *Concept:* Place mosaic/obscured text below or within the text block. Clicking the mosaic reveals the "Behind Story" in place. A secondary button switches to a "Multi-View" layout inspired by translucent layered design.

* **What Works Well (Pros):**
  * **Utilizes Natural Whitespace:** Placing the obscured "Behind Story" directly underneath the main paragraph fills the empty lower-left quadrant of the 2-column grid without shifting the page layout (`CLS = 0`).
  * **Curiosity Gap:** Visually obscured text invites interaction without requiring a loud call-to-action button.
* **Where It Struggles (Cons):**
  * **Dual Interaction Redundancy:** Combining *click-to-unmosaic* AND a *separate button to split into Multi-View* creates two competing mental models for the same content. Users won't know why they need a multi-view button if they have already un-mosaicked the text (or vice versa).
  * **Texture Mismatch ("Digital Pixel Mosaic" vs. "Editorial Vellum"):** A sharp, blocky pixel mosaic feels digital/cyberpunk, which clashes with your serif headings and vellum paper inspiration. *(Fix: Replace blocky pixelation with **Frosted Vellum Diffusion**—see Concept B below).*

---

### Idea 2: Two Horizontal Menu Views → Click to Overwrap with Vellum Style
> *Concept:* Start with two distinct views styled like a horizontal menu/strip, and when the user clicks a toggle button, the views slide over and overlap each other using the translucent vellum aesthetic.

* **What Works Well (Pros):**
  * **True to the Layered Editorial Metaphor:** Watching one translucent sheet physically glide over another (`translateX` / `translateY` with `backdrop-filter`) directly communicates the "Vellum Overlay" inspiration through motion.
  * **Clear Affordance:** Unlike hidden mosaic text, a visible layered tab/header immediately tells recruiters and engineers that there is a deeper technical story available.
* **Where It Struggles (Cons):**
  * **The "Backwards Workflow" Problem:** In physical print and architecture, vellum sheets start **stacked** (compact) and are either flipped through or spread apart to compare—or a single vellum annotation sheet is pulled *over* a base drawing. Starting with two separate horizontal views takes up excessive horizontal space inside an already split 2-column layout, and clicking a button to *overlap* two blocks of body text on top of each other creates visual clutter (text-on-text collision) unless the underlying text is heavily blurred.

---

### Verdict: Which of Your Two Ideas Is Better?

**Idea 1 is stronger in spatial ergonomics** (fitting neatly into the empty whitespace below your left column without breaking your 2-column grid), while **Idea 2 is stronger in motion language and material honesty** (sliding translucent vellum sheets rather than clicking pixelated text).

The best solution is to **merge the spatial compactness of Idea 1 with the sliding vellum physics of Idea 2**, eliminating redundant buttons so that **one cohesive physical metaphor** handles both states.

---

## 3. Core Design Engineering Principle: Avoiding "Text-on-Text Mud"

When implementing **Translucent Vellum Overlays** on the web, the #1 pitfall is placing dense body text on a semi-transparent layer directly over another block of dense body text.
* If `blur()` is too low (`< 3px`), the background letters bleed into the foreground letters, destroying legibility.
* If `blur()` and `opacity` are too high (`blur(20px)`, `rgba(255,255,255,0.95)`), the layer just looks like an opaque white box, losing the magic of vellum paper.

**How to Make Vellum Look Tactile & Tasteful:**
1. **Offset Stacking (The "Peeking Edge"):** Let 12px–24px of the underlying layer peek out at the top or left edge so the eye sees the *boundary* of the translucent sheet crossing over the underlying ink.
2. **Warm Paper Tint + Fiber Grain:** Real vellum isn't pure `#ffffff` glassmorphism; it has a warm cellulose tone (`rgba(250, 248, 243, 0.78)`) and microscopic paper grain (created via an inline SVG `<feTurbulence>` noise overlay at `3%–4%` opacity).
3. **1px Specular Paper Edge:** A crisp border (`1px solid rgba(255, 255, 255, 0.8)` inset + `1px solid rgba(15, 23, 42, 0.08)` outer) gives the sheet physical thickness (`0.15mm` drafting vellum feel).

---

## 4. Four High-Taste Interaction Concepts (Ranked)

### Concept A (Top Recommendation): The "Drafting Vellum Sheet" Stack & Spread
*Combines the best of Idea 1 (peeking frosted preview below the text) and Idea 2 (overlapping vellum sheets + optional spread view).*

#### How It Works:
In the left column beneath your main paragraph, the **"Behind Story" vellum sheet sits tucked 80% underneath/below**, with its top 48px peeking out like an architectural tracing insert. The first two lines of the Behind Story are softly diffused behind a frosted vellum mask (giving you the intrigue of Idea 1's mosaic!).

```
LEFT COLUMN (Default State: "Peeking Vellum")          RIGHT COLUMN
+-----------------------------------------------+     +-----------------------------------+
| What This Project Is                          |     |                                   |
|                                               |     |                                   |
| Sellpath is an AI agent-based CRM and sales   |     |         [ Sales Dashboard         |
| platform for U.S. sales teams...              |     |            Screenshot ]           |
|                                               |     |                                   |
| . . . . . . . . . . . . . . . . . . . . . . . |     |                                   |
| : [02 / BEHIND STORY]          [Pull Sheet ^] :     +-----------------------------------+
| : ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~ :     Sales dashboard
+-----------------------------------------------+
```

1. **Interaction 1 — Pull / Overlap (Vellum Overlay Mode):**
   Clicking anywhere on the peeking vellum sheet glides it smoothly upward (`transform: translateY(...)`) so it overlaps the lower 75% of the original text block. The top 25% of the original heading and first line remain visible *through* and *above* the vellum edge, grounding the layered editorial look.
2. **Interaction 2 — "Spread View" Toggle (`[ Overlap | Spread ]`):**
   Once the vellum sheet is active, a tiny minimal pill in its top-right corner lets the user click **`Spread`**, which smoothly animates the vellum sheet downward into a clean stacked two-part editorial view so both the Original and Behind Story can be read simultaneously without overlap.

* **Why It Has Good Taste:** It uses **zero extra buttons on initial load**; the vellum sheet itself *is* the button. It solves your desire for both an overlapping vellum state and a separated multi-view state in one natural sequence.

---

### Concept B: "Architectural Redline" — Full-Row Vellum + Image Callouts
*Takes advantage of your 2-column Text + Image pairing.*

#### How It Works:
Currently, your left column explains *what* the feature is, and the right column shows the *UI screenshot*. What if toggling **"Behind Story"** transforms **both columns simultaneously**?

```
HEADER ROW:   What This Project Is                     ( ) Official   (*) Behind Story [Vellum]
+-----------------------------------------------+     +-----------------------------------+
| ::::::::::::::::::::::::::::::::::::::::::::: |     | . . . . . . . . . . . . . . . . . |
| : [VELLUM OVERLAY SHEET]                    : |     | .  +-------------------------+  . |
| : Why we built a custom CRM table engine    : |     | .  | [1] Virtualized Grid    |  . |
| : instead of using off-the-shelf libraries: : |     | .  +-------------------------+  . |
| :                                           : |     | .               |               . |
| : [1] 60fps real-time AI stream rendering   : |     | .       ( Callout Note )        . |
| : [2] Optimistic UI rollback on call drops  : |     | . . . . . . . . . . . . . . . . . |
+-----------------------------------------------+     +-----------------------------------+
```

1. **Left Column Motion:** A translucent vellum card slides in from the bottom-left (`translate3d(0, 12px, 0)`) over the formal description, shifting typography to an editorial notebook style (e.g., pairing a subtle monospace index tag `01`, `02` with your body font).
2. **Right Column Motion (The Magic Detail):** Simultaneously, a semi-transparent vellum tracing sheet lays over the `Sales dashboard` image, dimming the dark screenshot slightly (`backdrop-filter: blur(2px) brightness(0.85)`) and drawing crisp SVG callout boxes (`[1]`, `[2]`) over the actual UI components you engineered. Hovering `[1]` in the left text highlights box `[1]` on the screenshot.

* **Why It Has Good Taste:** Recruiters and senior engineers love seeing **how code connects to pixels**. Treating the right-hand screenshot like an architect's blueprint with a tracing paper overlay elevates your portfolio from "nice CSS effect" to "world-class Design Engineering case study."

---

### Concept C: Refined Idea 1 — "Frosted Ink Marginalia" (Declassified Vellum Reveal)
*The cleanest, lowest-layout-shift evolution of your Mosaic idea.*

#### How It Works:
Instead of blocky digital mosaic pixels, render the Behind Story directly below the main paragraph inside a **Editorial Marginalia Box**. By default, the text inside is obscured by a **Vellum Frosting Layer** (`filter: blur(5.5px) contrast(0.9)` + an animated directional mask).

* **Hover State:** As the user moves their cursor over the frosted block, a radial CSS mask (`mask-image: radial-gradient(120px at var(--x) var(--y), ...)`) acts like a **magnifying glass / pressing tracing paper onto ink**, bringing the words directly under the cursor into sharp focus!
* **Click State:** Clicking anywhere on the block triggers a smooth diagonal "de-frosting" wipe (`clip-path` or `mask-position` transition over `550ms cubic-bezier(0.22, 1, 0.36, 1)`), locking the Behind Story into crisp focus and revealing a small `[ Split Compare ]` icon if they want to side-by-side view.

* **Why It Has Good Taste:** Pressing tracing paper closer to an underlying page makes blurry ink become sharp. Using cursor proximity (`--x`, `--y`) to sharpen blurred text mimics the real physics of vellum paper before clicking to lock it open.

---

### Concept D: Refined Idea 2 — "3D Editorial Index Tabs" (Horizontal Folder to Overlap)
*Direct refinement of your second idea.*

#### How It Works:
Above the left column text, display two minimal editorial index tabs that look like physical stepped paper edges:
`[ 01. Product Context ]`  `[ 02. Engineering Behind Story ]`

* By default, both sheets sit slightly fanned out horizontally (or vertically staggered) so you can see both surfaces.
* Clicking `02. Engineering Behind Story` slides the translucent vellum sheet directly over `01. Product Context` with spring physics (`cubic-bezier(0.16, 1, 0.3, 1)`), leaving a `16px` left margin of Sheet 01 exposed so the user can always click the underlying sheet's edge to swap back, or click a central `Pin / Unstack` icon to view both side-by-side.

---

## 5. Production-Ready CSS & Motion Specifications

Below are concrete, copy-pasteable CSS architectures designed specifically for your light/dark editorial theme and Next.js/React stack.

### 5.1 The Tactile Vellum Surface Recipe (CSS + SVG Grain)
Standard `backdrop-filter: blur()` looks like iOS plastic. Adding a warm ivory tint, contrast modulation, and a `0.035` opacity SVG noise filter makes it look like authentic **180gsm Clearprint Drafting Vellum**:

```css
:root {
  /* Light mode vellum tokens */
  --vellum-bg: rgba(251, 249, 244, 0.76);
  --vellum-border-outer: rgba(24, 24, 27, 0.09);
  --vellum-border-inner: rgba(255, 255, 255, 0.85);
  --vellum-shadow: 
    0 12px 32px -8px rgba(15, 23, 42, 0.07),
    0 2px 6px -1px rgba(15, 23, 42, 0.04);
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-spring: cubic-bezier(0.22, 1, 0.36, 1);
}

.vellum-sheet {
  position: relative;
  background: var(--vellum-bg);
  /* Blur the underlying ink + subtly reduce contrast so underlying text looks recessed */
  -webkit-backdrop-filter: blur(7px) contrast(0.92) brightness(1.02);
  backdrop-filter: blur(7px) contrast(0.92) brightness(1.02);
  border: 1px solid var(--vellum-border-outer);
  box-shadow: 
    inset 0 1px 0 0 var(--vellum-border-inner),
    var(--vellum-shadow);
  border-radius: 10px;
  padding: 1.25rem 1.5rem;
  transition: 
    transform 520ms var(--ease-spring),
    backdrop-filter 400ms var(--ease-out-expo),
    box-shadow 400ms var(--ease-out-expo);
  will-change: transform, backdrop-filter;
}

/* Tactile Paper Fiber Grain via Data-URI SVG feTurbulence */
.vellum-sheet::before {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  pointer-events: none;
  opacity: 0.038;
  mix-blend-mode: multiply;
  background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E");
}
```

---

### 5.2 Motion Pattern 1: The "Vellum Sheet Pull-Over & Spread" (Concept A)
This handles three clean states (`peek`, `overlap`, and `spread`) without layout thrashing:

```css
.project-copy-stage {
  position: relative;
  display: flex;
  flex-direction: column;
}

/* Base layer: "What This Project Is" */
.base-editorial-layer {
  transition: 
    opacity 450ms var(--ease-out-expo),
    filter 450ms var(--ease-out-expo),
    transform 500ms var(--ease-spring);
}

/* State 1: Peeking at the bottom of the text block */
.vellum-sheet[data-state="peek"] {
  margin-top: 1.25rem;
  max-height: 4.75rem;
  overflow: hidden;
  cursor: pointer;
}

/* Frosted mosaic/blur on the preview text when peeking */
.vellum-sheet[data-state="peek"] .behind-story-body {
  filter: blur(4.5px);
  opacity: 0.65;
  user-select: none;
  transition: filter 350ms var(--ease-out-expo), opacity 350ms var(--ease-out-expo);
}

.vellum-sheet[data-state="peek"]:hover {
  transform: translateY(-3px);
}

.vellum-sheet[data-state="peek"]:hover .behind-story-body {
  filter: blur(2px); /* Pressing tracing paper closer to the ink on hover */
  opacity: 0.85;
}

/* State 2: Overlapping Vellum Layer (slides up over the base paragraph) */
.vellum-sheet[data-state="overlap"] {
  transform: translateY(-68%);
  max-height: 28rem;
  z-index: 10;
}

/* Recede the base text slightly while overlapped so the vellum ink pops */
.project-copy-stage:has(.vellum-sheet[data-state="overlap"]) .base-editorial-layer {
  opacity: 0.55;
  transform: scale(0.985);
  transform-origin: top left;
}

/* State 3: Multi-View / Spread Mode (both layers cleanly readable) */
.vellum-sheet[data-state="spread"] {
  transform: translateY(0%);
  margin-top: 1.25rem;
  max-height: 28rem;
  background: rgba(251, 249, 244, 0.94);
}
```

---

### 5.3 Motion Pattern 2: Cursor-Responsive "Tracing Paper Focus" (Concept C)
If you love the mystery of obscured text (Idea 1) but want it to feel like **physical vellum** rather than digital mosaic pixels, track the mouse position inside the card (`--mouse-x`, `--mouse-y`) and sharpen the text under the cursor before clicking:

```css
.frosted-ink-container {
  position: relative;
  cursor: pointer;
}

/* Crisp text sits underneath; blurred clone sits on top, or use dual mask */
.frosted-ink-text[data-revealed="false"] {
  filter: blur(5px) contrast(0.85);
  opacity: 0.72;
  transition: filter 500ms var(--ease-out-expo), opacity 500ms var(--ease-out-expo);
}

/* Smooth reveal when clicked */
.frosted-ink-text[data-revealed="true"] {
  filter: blur(0px) contrast(1);
  opacity: 1;
}

/* Always respect accessibility preferences */
@media (prefers-reduced-motion: reduce) {
  .vellum-sheet,
  .base-editorial-layer,
  .frosted-ink-text {
    transition-duration: 0.01ms !important;
    transform: none !important;
  }
}
```

---

## 6. Comparison Matrix & Final Recommendation

| Evaluation Criteria | Idea 1 (Mosaic + Split Button) | Idea 2 (Horizontal Menu → Overlap) | **Concept A: Peeking Vellum Stack & Spread** | **Concept B: Full-Row Vellum + Image Redlines** |
| :--- | :---: | :---: | :---: | :---: |
| **Fits Current 2-Col Grid** | ⭐⭐⭐⭐ | ⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Vellum / Editorial Authenticity** | ⭐⭐ (Pixel mosaic feels digital) | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Motion Taste & Restraint** | ⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Information Clarity (Legibility)** | ⭐⭐⭐ | ⭐⭐ (Text-on-text overlap risk) | ⭐⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |
| **Engineering Storytelling Impact** | ⭐⭐⭐ | ⭐⭐⭐ | ⭐⭐⭐⭐ | ⭐⭐⭐⭐⭐ |

### Recommended Action Plan for `Sellpath`
1. **Replace "Pixel Mosaic" with "Vellum Contact Blur":** Instead of pixelating the Behind Story text, place it inside a warm, grainy translucent vellum sheet tucked at the bottom of the left column (`Concept A`). When untouched, the text looks softly diffused (`blur(4.5px)`) like ink seen through lifted tracing paper.
2. **Unify the Two Actions into One Sheet Choreography:**
   * **Click the peeking sheet** → It glides up (`cubic-bezier(0.22, 1, 0.36, 1)`) to **Overlap** the base description (leaving the `"What This Project Is"` serif heading peeking out above the top edge of the vellum).
   * **Click the `[ Spread / Compare ]` corner button on the sheet** → It glides smoothly down to sit cleanly below the original text so both the formal summary and the candid Behind Story can be read together.
3. **Bonus High-Craft Touch (`Concept B`):** When the vellum sheet is active on the left, show `1–2` subtle translucent vellum callout badges on the right-hand `Sales dashboard` screenshot that highlight the exact UI surface discussed in the Behind Story.
