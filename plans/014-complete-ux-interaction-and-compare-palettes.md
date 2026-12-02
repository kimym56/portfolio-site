# 014 — Complete the UX/HCI demo and compare color directions

- **Base:** `c0f5058` plus current dirty workspace; preserve all existing work.
- **Category:** Missed opportunities; follow-up correction to 013.
- **Authorization:** User says UX/HCI has only a color effect and the pastel palette feels too simple. User subsequently requests to see all three proposed color directions before choosing.
- **Scope:** The two intro source files and focused intro browser checks. Palette alternatives are previews only; do not apply a palette before the user's choice.

## Current evidence

`components/hero-intro.tsx:178` renders `UX and HCI` in a static `.highlight` span, while lines 16–99 implement the existing `Specimen` disclosure and design/frontend previews. `.highlight` in `components/hero-intro.module.css:26` only paints a green background. Reuse the existing disclosure owner and introduce the missing meaningful UX interaction rather than a second popover system.

## Target

1. Make **UX and HCI** a fourth native button using the existing `Specimen` owner (`kind: "ux"`). Its informational preview is named `UX and HCI demo`, around 216px wide. Keep the current palette in production for this step.
2. The preview demonstrates **intent → feedback**: a compact interface target, a visible cursor and a focus/response ring. Moving the pointer within the preview moves its illustrated cursor directly and the target responds to proximity with a ring/fill/check state. This must be actual pointer-responsive behavior, not a static color chip or endless loop. Use local motion values, no React setState per pointermove. A small dedicated local `UxDemo` component is fine if it isolates these motion values from `Specimen`.
3. Touch tap and keyboard activation reveal a complete understandable demonstration/state; no hover-only content, nested actionable controls or focus trap. Preserve native Escape/outside dismissal, one-open-at-a-time, all bidirectional switching and stable text layout.
4. Reduced motion uses a stable final pointer/target illustration; no autonomous cursor movement or ringing. Honor live preference changes. Use existing 180ms/120ms preview transitions and installed `framer-motion`. No new dependencies or assets.
5. With the new trigger in the first paragraph, preview placement must be bounded and must not obscure/intercept sibling triggers across *either* paragraph. Extend the responsible measured-placement scope to the closest intro section if needed. Keep the existing layering (buttons6, preview/bridge5) and real bridge traversal. Ensure panel tops remain inside visible viewport at320/390px and desktop.
6. Preserve design specimen tilt, frontend wireframe morph, elastic word, hero/character, copy, theme behavior and other dirty work.

## Execution and proof

- Reuse `/tmp/portfolio-intro-sketch` as the isolated worktree after checking scoped root source hashes. The root source currently equals the prior integrated versions. Do not install, commit, stage or change other root files.
- First add a meaningful failing UX disclosure/pointer-response check, then implement. Update the expected button count to4 and extend the existing switching/bounds checks to UX. No tests for palette constants or prose.
- Run focused intro checks, targeted lint/type checks. Send the preview URL and changed-file list for review; integrate only these three owned files after coordinator approval and updated baseline hash guards.
- Physical touch hardware is unavailable; use touch emulation and report the limit accurately.

## Palette comparison (coordinator-owned, no production palette edit)

Render the actual home layout under three temporary CSS preview treatments, each in light/dark mode:

- **Ink + cobalt:** neutral ink/paper, cobalt `#244BFF` (dark `#8AA7FF`), warm orange detail `#C94B22` (dark `#FF9A68`); mostly outline/typographic phrase marks, not four pastel blocks.
- **Ink + orange:** warm ink/paper, burnt orange `#B7431D` (dark `#FFAE7A`), graphite/neutral supporting marks; restrained editorial warmth.
- **Vivid multicolor:** deeper emerald `#06705C`, plum `#853EAA`, cobalt `#254ACC`, vermilion `#B9452D`, with matching brighter dark-mode inks; stronger chromatic marks and deliberate shape differences rather than washed-out pastel tags.

Use actual homepage captures and include the UX demo in the preview. Compare colors with layout held constant. Present all directions together or with the host variant carousel; include light/dark inspection. Do not implement a permanent palette selector on the portfolio. User selects a palette after seeing the alternatives.

## Status

UX correction implemented, reviewed and integrated with baseline hash guards. Current production palette remains unchanged.

Fresh integrated proof: **11/11 intro browser checks**, **5/5 hero unit checks**, targeted ESLint, TypeScript and whitespace passed. Pointer feedback is sampled away/near, and the illustrated cursor actually moves. Touch/keyboard and live reduced-motion checks preserve a complete static depiction; four-control bounds/bridge/switching checks cover1440/390/320px.

All three palette directions were captured from the actual isolated home component in both light and dark modes. `plans/previews/home-palette-comparison.html` embeds all12 captures and shows the alternatives simultaneously, reflowing below900px. Preview verified with all images loaded, all3 cases present, no runtime errors and no horizontal overflow at1080px and375px. Corrected capture-only CSS specificity so dark palettes and both webpack/Turbopack module names use the intended saturated colors.

Palette choice remains pending the user's visual comparison; no color direction has been applied to the live portfolio. Physical touch hardware was unavailable; touch used Chromium emulation.
