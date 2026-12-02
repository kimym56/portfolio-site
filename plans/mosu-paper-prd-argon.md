# Product Requirements Document (PRD): MOSU-Style Layered Vellum Menu Experience

| Document Metadata | Details |
| :--- | :--- |
| **Product Name** | Interactive Layered Tasting & Wine Pairing Menu ("Vellum UI") |
| **Document Status** | Approved for Engineering (v1.0) |
| **Target Release** | Web Flagship Experience (Desktop & Mobile Web) |
| **Companion Document** | `mosu-layered-menu-implementation-plan.md` |
| **Core Design Inspiration** | MOSU Seoul Physical Tracing-Paper (Vellum) & Cotton Menu System |

---

## 1. Product Vision & Executive Summary

### 1.1 Product Vision
Transform the digital fine-dining menu from a static PDF download or flat text list into a **tactile, poetic storytelling artifact**. By translating MOSU’s signature physical menu ritual—where a translucent vellum tasting menu is physically placed over an opaque wine pairing sheet to reveal course-by-course harmonies—into an interactive web experience, guests experience the restaurant's culinary philosophy before they ever step through the door.

### 1.2 Executive Summary
In fine dining, the tasting menu and the wine pairing are conceived as a single symphony, yet guests evaluate them both independently and together. At MOSU, diners first receive a translucent tracing-paper food menu with intentional vertical breathing room between courses. If they opt for the wine pairing, a second sheet of warm cotton paper is presented; when stacked beneath the translucent food menu, each wine aligns directly inside the whitespace beneath its corresponding dish.

This PRD defines the functional, experiential, accessibility, and business requirements for bringing this dual-paper mechanic to the web across desktop and mobile devices.

---

## 2. Problem Statement & Opportunity

### 2.1 Current Pain Points in Digital Fine-Dining Menus
1. **Static PDF Downloads Break Immersion:** Most Michelin-starred restaurants host downloadable `.pdf` menus that require pinch-zooming on mobile, lack interactive storytelling, and divorce the food menu from the beverage program.
2. **Visual Clutter in Combined Menus:** When websites display dishes and wine pairings together in a single flat list, the visual density overwhelms the reader and dilutes the minimalist elegance of a tasting menu.
3. **Disconnected Separate Tabs:** Placing "Food Menu" and "Wine List" in separate tabs forces users to switch back and forth, making it impossible to see how a specific vintage complements a specific course.
4. **Loss of Physical Craft:** High-craft hospitality relies on material touchpoints (paper weight, ink contrast, translucency). Standard web layouts flatten these nuances into generic containers.

### 2.2 The Product Opportunity
By creating a **spatial, two-sheet interactive stage**, the website can:
* **Preserve Minimalist Restraint:** Show the food menu and wine list as clean, uncrowded standalone artifacts when separated.
* **Deliver an "Aha!" Moment of Discovery:** Allow guests to physically drag (or toggle) the translucent food sheet over the wine sheet, watching the air-gap disappear and the wine pairings shine through directly beneath each dish.
* **Drive Wine Pairing Attachment Rates:** Tangibly demonstrating how thoughtfully each wine is matched to each course increases guest intent to add the wine pairing during reservation checkout.

---

## 3. Target Audience & User Personas

| Persona | Profile & Context | Primary Goals | Key Frustrations |
| :--- | :--- | :--- | :--- |
| **1. The Prospective Gastronome** | Booking a celebratory dinner 1–2 months in advance on desktop or mobile. | Understand the seasonal progression of courses and decide whether the wine pairing is worth the investment. | Menus hidden behind PDF links; inability to see how wines pair with specific courses. |
| **2. The Wine Enthusiast / Collector** | Inspects producers, vintages, and appellations closely before deciding between the standard pairing or ordering by the bottle. | Read exact producer names, cuvées, and vintages alongside dish ingredients without visual clutter. | Low-contrast text or overly stylized UI that makes italic wine names hard to read. |
| **3. The On-the-Go Mobile Browser** | Discovering the restaurant via social media or reservation platforms (e.g., CatchTable, Tock) on a smartphone. | Effortlessly toggle between the food-only view and the paired view with one thumb without getting trapped in scroll-jacking. | Interactive widgets that hijack vertical page scrolling on mobile screens. |
| **4. The Assistive Technology User** | Browsing with a screen reader (VoiceOver/NVDA) or with OS-level `prefers-reduced-motion` enabled. | Hear each course and its paired wine read in logical sequence without disorienting animations. | Visual-only spatial layouts where DOM order reads all food items first and all wines second. |

---

## 4. User Stories & Jobs-to-be-Done (JTBD)

### 4.1 Core Discovery & Reading
* **US-01 (Separated Inspection):** *As a guest*, I want to view the Tasting Menu and the Wine Pairing sheet side-by-side (or clearly separated), so that I can appreciate the culinary progression and the wine list as distinct compositions.
* **US-02 (Unified Pairing View):** *As a guest*, I want to stack the translucent Tasting Menu directly over the Wine Pairing sheet, so that each wine appears directly beneath the dish it was selected to accompany.
* **US-03 (Multi-Course Wine Clarity):** *As a guest*, when a single wine pour is designed to accompany two consecutive courses, I want a subtle visual indicator (such as a delicate bracket) bridging those two courses so I understand the pacing of the pairing.

### 4.2 Tactile Interaction & Control
* **US-04 (One-Click Toggle):** *As a guest*, I want a clear, accessible button ("Overlay Wine Pairing" / "Separate Menus") to smoothly animate the two papers together or apart with a single click or tap.
* **US-05 (Direct Manipulation / Drag-to-Snap):** *As a desktop or tablet user*, I want to grab the top vellum menu with my cursor or finger and drag it across the desk, seeing its translucency and shadow react in real time before snapping into alignment over the wine sheet.
* **US-06 (Peel Apart Gesture):** *As a user viewing the stacked menu*, I want to grab the top vellum sheet and pull it away in any direction to separate the menus again.

### 4.3 Localization & Accessibility
* **US-07 (Bilingual Switching):** *As an international or local diner*, I want to toggle seamlessly between Korean (`한국어`) and English (`EN`) without breaking the spatial alignment between dishes and wines.
* **US-08 (Screen Reader Coherence):** *As a screen reader user*, I want the menu announced as a structured list where Course $N$ is immediately followed by its Paired Wine, regardless of whether the visual papers are stacked or separated.

---

## 5. Functional Requirements (FR)

| ID | Feature Area | Requirement Description | Priority |
| :--- | :--- | :--- | :--- |
| **FR-01** | **Dual-Sheet Stage** | Render two distinct paper surfaces on a dark ambient desk stage: a top translucent Vellum Food Sheet and a bottom opaque Cotton Wine Sheet. | **P0 (Must)** |
| **FR-02** | **Spatial Lockstep Alignment** | When stacked, every course entry on the top sheet must occupy the upper half of its vertical slot while its corresponding wine on the bottom sheet occupies the lower half, with zero text overlap. | **P0 (Must)** |
| **FR-03** | **Imperfect Physical Stack** | When stacked, the bottom Wine Sheet must retain a subtle positional and rotational micro-offset (`~5px` X, `~6px` Y, `~0.5°` rotation) so the user visually perceives two stacked physical sheets rather than a single merged card. | **P0 (Must)** |
| **FR-04** | **State Toggle Button** | Provide a persistent primary control button that toggles between Separated (`isStacked = false`) and Stacked (`isStacked = true`) states with smooth spring physics. | **P0 (Must)** |
| **FR-05** | **Tactile Drag & Snap** | Allow users to drag the top Vellum Food Sheet. Releasing within the snap threshold (or flicking toward the target with sufficient velocity) must snap the sheets into the stacked state; dragging outside the threshold when stacked must peel them apart. | **P0 (Must)** |
| **FR-06** | **Dynamic Air-Gap Optics** | As the top Vellum Sheet approaches the bottom Wine Sheet, dynamically interpolate its background opacity (from milky `~0.88` alpha when separated to clear `~0.66` alpha when pressed flat) and collapse its drop-shadow elevation. | **P0 (Must)** |
| **FR-07** | **Bilingual Toggle (KR / EN)** | Support instant switching between Korean and English dish titles and descriptions while keeping wine producer/appellation names in their authentic international format. | **P1 (Should)** |
| **FR-08** | **Multi-Row Wine Span** | Support courses where 1 wine pairs with 2 consecutive dishes via a 2-row span and vertical bracket on the Wine Sheet. | **P1 (Should)** |
| **FR-09** | **Supplemental Course Badge** | Support optional add-on courses or truffle/caviar supplements with subtle inline price/note formatting inside the Food Sheet slot. | **P2 (Could)** |

---

## 6. Experience & Visual Design Specifications (UX/UI)

### 6.1 Materiality & Color Palette
* **Ambient Desk Surface:** Deep charcoal-warm radial gradient (`#2e2b28` to `#161514`) evoking a dimly lit fine-dining table in evening service.
* **Top Sheet (Vellum / Tracing Paper):**
  * Base tint: Warm alabaster (`rgb(252, 250, 246)`).
  * Separated Alpha: `0.86–0.88` (simulates light scattering across an air gap).
  * Stacked Alpha: `0.66–0.70` (simulates optical contact against the lower sheet).
  * Optical Diffusion: `backdrop-filter: blur(0.6px)` to softly diffuse underlying ink like real tracing paper fibers.
  * Border & Texture: `1px solid rgba(255, 255, 255, 0.38)` edge catch-light + `4%` opacity procedural SVG fractal noise grain.
* **Bottom Sheet (Heavy Cotton Paper):**
  * Base fill: Unbleached warm cotton (`#f4f0e6`) with `3.5%` opacity SVG paper grain.
* **Ink Colors:**
  * Food Ink (Top Sheet): Deep sumi charcoal (`#1c1b19`) for primary dishes; warm stone (`#55524d`) for ingredient descriptions.
  * Wine Ink (Bottom Sheet): Aged burgundy/sepia (`#6b2d26`) so wine pairings are immediately distinguishable from dish descriptions when shining through the vellum.

### 6.2 Typography Hierarchy
* **English Typeface:** *Cormorant Garamond* (Editorial high-contrast serif; italic weights used for wine cuvées).
* **Korean Typeface:** *Noto Serif KR* or *MaruBuri* (Refined Myeongjo serif with balanced stroke modulation).
* **Line Clamping Rules:**
  * Dish Title: Maximum 1 line (`1.12rem–1.15rem`, `font-weight: 600`).
  * Dish Description: Maximum 2 lines (`0.83rem–0.85rem`), strictly confined to the upper `50px` of the `102px` course row.
  * Wine Cuvée & Vintage: Confined to the lower `48px` of the course row, indented `16px` from the left margin to create a clear visual rhythm.

### 6.3 Responsive Breakpoint Behavior
* **Desktop (`>= 920px`):**
  * Separated state displays both papers in a full side-by-side editorial spread (`±225px` horizontal offset) with subtle opposing tilts (`-1.5°` and `+1.8°`).
  * Full 2D free-drag enabled on the Vellum sheet.
* **Mobile & Compact Tablet (`< 920px`):**
  * Separated state uses a **Diagonal Layered Peek** (`±64px` horizontal offset, `±18px` vertical offset) so both sheets remain framed within narrow mobile viewports without horizontal overflow.
  * Drag gesture is locked to the horizontal axis (`drag="x"`, `touch-action: pan-y`) so vertical thumb swipes naturally scroll the webpage without getting trapped inside the menu stage.

---

## 7. Non-Functional Requirements (NFR)

1. **Performance & Frame Rate:**
   * All drag and spring animations must maintain **60fps** on modern desktop and mobile browsers.
   * `backdrop-filter` blur radius must remain constant during drag gestures (interpolating only `transform` and `background-color` alpha) to prevent expensive per-frame GPU blur re-rasterization.
   * Zero external raster image dependencies (`.png`/`.jpg`) for paper textures; all grain effects must use inline procedural SVG data URIs (`< 1KB`).
2. **Accessibility (WCAG 2.1 AA Compliance):**
   * **Contrast:** Food ink on vellum must exceed `12:1` contrast; Wine ink viewed through stacked vellum (`0.66` alpha) must maintain at least `4.5:1` contrast ratio.
   * **Assistive DOM Order:** Visual paper containers must use `aria-hidden="true"`, paired with a synchronized `.sr-only` semantic `<dl>` (Description List) that groups each Course `<dt>` directly with its Paired Wine `<dd>`.
   * **Keyboard Navigation:** The primary Toggle Button and Language Switcher must be fully operable via `Tab`, `Enter`, and `Space`, with `aria-pressed` state announcements.
   * **Motion Sensitivity:** Respect `prefers-reduced-motion: reduce` by replacing spring physics and rotational tilts with gentle `150ms` cross-transitions.
3. **Browser Compatibility:**
   * Full support across latest Chrome, Safari (macOS & iOS with `-webkit-backdrop-filter`), Edge, and Firefox.

---

## 8. Success Metrics & Analytics (KPIs)

| Metric Category | KPI Name | Target / Benchmark | Tracking Event |
| :--- | :--- | :--- | :--- |
| **Feature Engagement** | **Pairing Overlay Activation Rate** | `> 65%` of menu viewers trigger the stacked view at least once. | `menu_stack_toggled { method: 'button' \| 'drag', state: 'stacked' }` |
| **Tactile Discovery** | **Direct Drag Interaction Share** | `> 25%` of desktop users interact via direct drag on the vellum sheet. | `menu_vellum_drag_completed { snapped: boolean }` |
| **Content Consumption** | **Menu Section Dwell Time** | `+40%` increase in average time spent on the menu section vs. legacy static menu. | `menu_section_dwell_ms` |
| **Business Conversion** | **Wine Pairing Reservation Attach Rate** | `+10–15%` lift in guests selecting the Wine Pairing option during booking flow. | Attribution from `menu_stack_toggled` to reservation checkout. |

---

## 9. Scope & Phasing

### 9.1 Phase 1: MVP (Current Scope)
* Dual-sheet stage (Vellum Food Sheet + Cotton Wine Sheet) with spatial grid lockstep.
* Button-triggered spring stacking/separating and 2D tactile drag-to-snap on the Vellum sheet.
* Dynamic air-gap opacity and shadow interpolation.
* Bilingual toggle (`EN` / `KR`) and multi-course wine row spanning (`1 wine : 2 dishes`).
* Full screen-reader `<dl>` fallback and `prefers-reduced-motion` compliance.

### 9.2 Phase 2: Post-MVP Enhancements (v1.1)
* **Non-Alcoholic / Tea Pairing Sheet Option:** Allow guests to switch the bottom sheet between the *Sommelier Wine Pairing*, *Reserve Vintage Pairing*, and *Artisanal Fermented Tea Pairing*.
* **Scroll-Driven Auto-Convergence:** Optional mode for landing pages where scrolling through the section smoothly glides the two sheets together before unpinning.
* **Sommelier Tasting Notes Popover:** Clicking or tapping a specific wine row when stacked reveals a subtle marginalia note about the vineyard and why it pairs with the dish's aromatics.

### 9.3 Out of Scope
* Online à la carte food ordering or shopping cart checkout (this is a tasting menu showcase, not an e-commerce delivery cart).
* Heavy 3D WebGL cloth/page-curl shaders that degrade mobile battery life and text crispness.

---

## 10. Risks, Assumptions & Mitigation Plan

| Risk Description | Severity | Likelihood | Mitigation Strategy |
| :--- | :--- | :--- | :--- |
| **Text Collision on Long Translations:** Dish descriptions in English or Korean wrap onto 3+ lines and collide with the wine text below. | High | Medium | Enforce strict CSS `line-clamp-1` on dish titles, `line-clamp-2` on descriptions, and fixed CSS Grid row heights (`102px`) with content validation in CMS. |
| **Users Don't Realize the Sheet is Draggable:** Visitors only see a static graphic and miss the interactive overlay mechanic. | High | Medium | Provide a prominent primary CTA button ("Overlay Wine Pairing"), an explicit drag hint caption, a subtle "Vellum Sheet" corner badge, and a `scale(1.005)` hover lift with `cursor: grab`. |
| **Mobile Scroll Trapping:** Touching the menu on a smartphone prevents the user from scrolling down to the reservation footer. | High | Low | Restrict mobile drag to horizontal axis only (`drag="x"`) and apply `touch-action: pan-y` so vertical swipes always scroll the page natively. |
| **Safari Backdrop-Filter Quirks:** Older iOS Safari versions ignore unprefixed `backdrop-filter`. | Medium | Low | Always include both `backdrop-filter` and `-webkit-backdrop-filter`, and ensure the `rgba(252, 250, 246, 0.68)` vellum fill remains legible even without blur. |

---

## 11. Acceptance Criteria (Gherkin Scenarios)

### Scenario 1: Toggling the Wine Pairing Overlay via Button
* **Given** the user is viewing the Menu Section in its default Separated state (`isStacked = false`)
* **When** the user clicks or taps the `"Overlay Wine Pairing"` button
* **Then** the Vellum Food Sheet smoothly animates to center `(0, 0, 0deg)`
* **And** the Cotton Wine Sheet animates to its micro-offset stacked position `(5px, 6px, 0.5deg)`
* **And** the Vellum Food Sheet background alpha transitions from `0.88` to `0.66`
* **And** each wine entry is visibly positioned in the whitespace directly beneath its corresponding dish without overlapping any food text.

### Scenario 2: Dragging the Vellum Sheet to Snap onto the Wine Sheet
* **Given** the menus are in the Separated state on a desktop viewport
* **When** the user grabs the Vellum Food Sheet, drags it more than `75px` toward the center (or flicks it rightward at `> 320px/s`), and releases the pointer
* **Then** both sheets snap into the Stacked state using spring physics
* **And** the toggle button label updates to `"Separate Menus"`.

### Scenario 3: Aborted Short Drag Springs Back
* **Given** the menus are in the Separated state
* **When** the user drags the Vellum Food Sheet by only `30px` slowly and releases the pointer
* **Then** the Vellum Food Sheet smoothly springs back to its original separated coordinates without toggling the stacked state.

### Scenario 4: Peeling Apart the Stacked Menus
* **Given** the menus are currently in the Stacked state (`isStacked = true`)
* **When** the user drags the top Vellum Food Sheet more than `75px` in any direction and releases
* **Then** both sheets separate back into their side-by-side resting positions.

### Scenario 5: Screen Reader Sequential Pairing Readout
* **Given** a visually impaired user navigates to the Menu Section using VoiceOver or NVDA
* **When** the user reads through the menu items
* **Then** the screen reader skips the visual `<article>` layers (`aria-hidden="true"`)
* **And** announces each course title and description immediately followed by its paired wine from the semantic `<dl>` structure.
