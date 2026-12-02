# 015 — Map each intro word to a meaningful color

- **Base:** `c0f5058` plus current dirty workspace, after 014.
- **Authorization:** User explicitly wants each word matched to a meaningful color, rather than a shared interaction-state color system.
- **Scope:** Existing intro CSS and the minimal JSX attributes needed to own its local accents; preserve all behavior and unrelated work.

## Meaning and target

Use recognizable references from the user's practice, not unsupported claims about universal color psychology:

| Word | Reference | Light color | Dark color |
| --- | --- | --- | --- |
| UX and HCI | Blue focus indicators: locating input, focus and interface feedback | `#005FCC` | `#89B4FF` |
| design | Purple component/selection marks in Figma | brand/marks `#9747FF`, readable text `#8A38F5` | `#C59BFF` |
| frontend development | React cyan: the user's React-based frontend work | brand/fill `#087EA4`, readable text `#087B9F` | `#58C4DC` |
| interaction | Motion-inspired yellow: installed spring/gesture tooling and the elastic-word demonstration | yellow `#FFF312`, on-yellow ink `#151514`, tether/line `#786100` | yellow `#FFF312`, on-yellow ink `#151514`, tether yellow `#FFF312` |

These are contextual references tied to this portfolio's actual tools and demos; do not claim blue universally defines UX, or that every kind of design is purple.

Contrast measured on current `#FBFBFA`: focus blue5.78:1, Figma-readable purple5.12:1, golden tether5.78:1. Original Figma purple and React cyan are slightly below4.5:1 on the off-white page, so their text variants above are intentional. White on the actual React cyan fill passes4.5:1; dark previews must use ink on the brighter cyan/blue fills. No yellow body text on paper.

## Implementation

1. Reuse isolated `/tmp/portfolio-intro-sketch`, snapshot current root file hashes, and preserve root source until review/integration approval. No installs, commits, staging or changes to the user’s original server.
2. Replace hue-named local tokens (`--intro-mint`, lilac, peach, etc.) with role-named local tokens (`--intro-ux`, `--intro-design`, `--intro-code`, `--intro-motion`) plus only the readable ink/on-fill companions actually used. Remove obsolete aliases rather than maintaining parallel schemes.
3. Resting words should be saturated ink/marks with distinct affordances: UX blue dotted underline/focus treatment, design purple handles and selection outline, frontend cyan brackets/code text, interaction a vivid Motion-yellow pullable mark with black ink. Avoid four pastel backgrounds.
4. Extend the existing Specimen root with `data-kind={kind}` if needed, so the popup label/arrow inherits its own contextual accent rather than all being purple. Keep native focus rings focus-blue consistently. No new configuration-driven renderer.
5. UX target and ring use focus blue, and the check uses a contrasting on-blue ink. Frontend preview's finished component uses React cyan, with readable text. Preserve the existing local stacking context that fixed its fill. The design specimen uses purple outlines and a neutral/light surface. The elastic word/tether/grip use yellow/gold according to theme.
6. Extend the design specimen's tiny swatches to the four purposeful accents if useful; this requires at most one extra `<i />`.
7. No changes to text, dimensions, layout, motion timing, pointer ownership, gesture math, reduced-motion behavior or test contracts. This is a low-impact color correction: do not add tests asserting constant colors or mirroring CSS implementation. Run the existing11 intro browser cases, targeted lint/type and a whitespace check; inspect actual normal/dark screenshots at1440/390px for legibility and color coherence. Check rendered text contrast for any tinted surface.
8. Send source readiness and isolated server URL for coordinator review. Integrate only owned files after approval and hash checks; leave root tests alone unless a real test contract changed. No new dependencies or permanent color picker.

## Current anchors

`components/hero-intro.module.css:1–25` currently defines seven hue-based pastel tokens. `.phrase.highlight` paints green; `.design` and its handles use purple; `.frontend` uses a pale blue; `.elastic` and tether use peach/terracotta. `.uxTargetReady`, `.uxRing` and `.uxCheck` currently mix those generic tokens. The existing `Specimen` component already owns the UX/design/frontend demos; keep ownership there.

## User-facing explanation

Coordinator will show the actual four swatches and these contextual reasons in a normal HTML page with light/dark preview, and briefly report the applied mapping. Do not make a brand source claim unsupported by inspected evidence; call Motion yellow "Motion-inspired" if exact upstream token evidence is unavailable.

## Status

Done; reviewed and integrated after exact root baseline hash checks. Only the two owned intro source files changed; tests, behavior, layout and motion remain unchanged.

Verification on the integrated root: all 11 existing Chromium intro cases passed using port 3000; targeted ESLint, `npx tsc --noEmit` and `git diff --check` passed. Reviewed light/dark desktop and narrow screenshots, plus the HTML explanation's working dark-preview toggle. Rendered light-theme contrast: UX 5.78:1, design 5.12:1, frontend 4.67:1, interaction 15.73:1, white on the React preview fill 4.64:1. Dark phrases measured 8.27–15.73:1. Physical touch and other browser engines were not retested for this color-only change.

User explanation: [Standalone color meanings](previews/word-color-meanings-page.html). Isolated preview port 4107 was stopped; original port 3000 remains running. No dependencies, commits or staging.
