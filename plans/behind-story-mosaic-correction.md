# Behind-story mosaic and view controls

Date: 2026-10-30

This correction supersedes the interaction chosen in the [initial implementation plan](../docs/superpowers/plans/2026-10-30-project-behind-story.md). The user rejected the plain foldout because it omitted the mosaic and separate view button from the original request.

## Corrected behavior

- Each project's first description remains readable. Its behind story starts as a blurred text preview immediately below the description, using the existing body typography.
- Clicking the mosaic reveals the story. A separate, visible **Reveal story** button performs the same action and becomes **Hide story** once revealed.
- A visible **Split view** button separates the original description and behind story into two columns on desktop. The image occupies a full-width row below them. The control becomes **Layered view**, which restores the story below the description beside the image.
- Narrow screens stack the two text surfaces in both modes, preserving the controls without horizontal overflow.
- Changing view preserves the revealed state and retains a single copy of the original description. Changing projects resets the story and layout.
- Pointer actions use a short 260ms paper/reveal entrance. Keyboard and reduced-motion actions remain static. Mosaic activation transfers focus to the persistent reveal/hide control before removing the mosaic button.

## Ownership

`ProjectDetail` owns view state and the header view toggle; `ProjectBehindStory` owns reveal state and receives the selected layout as a prop. It receives the original description as children, so the same description moves between arrangements without duplication. `ProjectDetail` continues to own the media and row placement. Its CSS responds to the split state at the desktop breakpoint to place media below both text columns.

The mosaic is a three-line preview of the actual story text with a static CSS blur. This decorative preview is excluded from assistive technology. The actual story paragraphs remain hidden until revealed and become selectable text after revealing. This is a presentation effect for public content, not a privacy mechanism.

The initial native `details` primitive has been replaced by native buttons and a controlled hidden content region because this interaction now has independent reveal and layout states. No dependencies were added.

## Verification

- Four new component tests first failed against the previous implementation because the mosaic, explicit buttons, and original-description slot were absent.
- Final focused unit run: **41/41 passed** across story, detail, filter, and content suites.
- Final browser run: **16/16 passed** across the corrected story suite and existing lightbox/theme motion suite.
- Coverage includes clicking the mosaic, explicit reveal/hide controls, split/layered behavior for both media-side orientations, preserved revealed state, keyboard focus, reduced motion, single-tap touch operation, project switching, lightbox independence, and both themes at 320px with enlarged text. Button bounds are checked in both view modes.
- Targeted ESLint, TypeScript, and whitespace checks passed.
- Desktop layered, split, and revealed screenshots were captured under `/tmp/behind-story-mosaic-{layered,split,revealed}.png`. Dark mobile screenshots use `/tmp/behind-story-mosaic-dark-mobile.png` and `/tmp/behind-story-mosaic-dark-mobile-split.png`. Temporary screenshots are not committed.
- The existing source-grounded story drafts remain in place. Physical devices, VoiceOver, and other browser engines were not tested.

The original rollback checkpoint remains `4c9b124`. The first foldout implementation is preserved in `19571aa`; this correction is committed separately. Concurrent about-page work is excluded from the correction commit.

## Editorial simplification after visual feedback

The user rejected the added interface chrome as inconsistent with the original content style. Removed the card background, border, shadow, top toolbar, decorative eyebrow, teaser, repeated project heading, paragraph subheadings, boxed controls, generated pixel blocks, and layout-only animations. Original headings and description spacing remain in their existing styles. Reveal/hide and split/layered controls are now small inline text buttons. Story paragraphs use the existing body typography and vertical rhythm.

This simplification removes a net 103 production-code lines from the preceding correction. The updated story browser suite passes 12/12 cases, targeted ESLint and TypeScript pass, and the focused unit checks remain green. An inspected desktop screenshot is `/tmp/behind-story-inline.png`. The original broader verification and environment limitations above remain historical records; no new full-suite run is claimed.

## Label and placement refinement

Changed the visible actions to **Reveal Behind story** / **Hide Behind story**. The reveal control now overlays the center of the blurred text rather than sitting above it. The split-view control remains a quiet inline action above the preview. Desktop (1440px) and mobile (390px) measurements confirm zero horizontal/vertical offset between the reveal control center and mosaic center. Existing keyboard, focus, and narrow-screen behavior is retained.


## Header toggle placement — 2026-10-31

Moved the split/layered toggle into the project header. It is centered on the full project content width, independent of the title and visit-link widths. On narrow screens it remains centered within the existing stacked header. The Behind story label and eye/reveal overlay remain with the mosaic. Measured center offsets at 1440px, 1024px, and 390px were 0, 0, and 0.008px. All 12 story browser checks and the final 29 story/detail unit checks passed; an existing lightbox focus assertion failed once in the loaded parallel unit run and passed on the sequential rerun. Targeted lint and TypeScript passed.

## Two horizontal paper layers — 2026-10-31

At the user's request, added a material treatment to the existing overview and Behind story surfaces: square paper edges, a small horizontal offset, a 20px overlap confined to the overview's bottom padding, a translucent foreground with static backdrop diffusion, and restrained edge shadows. Split view removes the offsets and overlap. Existing typography, centered header toggle, Behind story label, mosaic, and eye/reveal control are retained. Opaque and forced-colors fallbacks are included. This is a CSS-only visual change; all 12 existing story browser checks passed, and light/dark desktop/mobile previews were inspected. Captures are `/tmp/behind-story-paper-{light,dark}-{1440,390}.png` and their `paper-split` counterparts.

## Paper treatment removed — 2026-10-31

Removed both paper surface treatments and the detail-row divider rules at the user's request. The original text, Behind story mosaic, centered eye/reveal control, and full-width-centered header toggle are retained. Desktop (1440px) and mobile (390px) browser checks confirm transparent, borderless surfaces without shadows or divider lines; reveal and view switching still work.

## Clarification: retain paper, remove only dividers — 2026-10-31

The user clarified that both paper layers should remain. Restored the exact paper styling from `0debf85` while keeping the detail-row divider removed. Desktop/mobile checks confirm both paper surfaces, absent divider rules, working reveal, and working split/layered switching. Current preview: `/tmp/behind-story-paper-no-divider.png`.

## Full-width menu-paper composition — 2026-10-31

The user requested a complete two-paper UI resembling a fine-dining restaurant menu, rather than small paper boxes around the text. The first project description and its associated image/video now share one full-width landscape sheet; Behind story occupies a second full-width vellum sheet, horizontally offset with a 40px overlap in the blank lower margin of the first sheet. Both use warm ivory stock, quiet inset hairline frames, generous print margins, and restrained shadows. Dark mode uses warm charcoal stock. Split view shows two separate, equally tall menu sheets; narrow screens preserve reading order without clipping content. The row divider remains removed.

`ProjectBehindStory` accepts the first media node and its existing left/right preference. `ProjectDetail` renders that media only once, inside the original sheet, and lets the first row span the content width. Sheet media uses a 16rem frame and nearly square corners; other rows retain their current media layout. The full sheet enters as one unit so its nested image does not receive a second staggered entrance. Header toggle position, Behind story label, eye icon, centered reveal, focus, and reduced-motion behavior are preserved.

The new first-sheet media-containment assertion failed before implementation and passed afterward. Final verification: 29/29 story/detail unit checks, 12/12 story browser checks, and 2/2 comparison geometry checks passed, as did targeted ESLint, TypeScript, and whitespace checks. Inspected layered/split desktop and mobile captures for both themes under `/tmp/behind-story-menu-{light,dark}-{1440,390}.png` and `/tmp/behind-story-menu-split-{light,dark}-{1440,390}.png`. Text contrast against the paper stock is 11.97:1 (light body), 4.93:1 (light labels), 12.50:1 (dark body), and 8.13:1 (dark labels). No new dependencies, fabricated project content, or divider rules were added.

## Entire case study on portrait paper — 2026-10-31

This correction supersedes the first-section-only landscape composition above. The original sheet now contains every project section and its associated image, video, comparison, and caption. Both media and no-media projects use the same renderer; content and media are rendered once, and no detail-row dividers return.

Projects initially open in Split View: a portrait original sheet on the left and a portrait Behind story sheet on the right. The story stays alongside the case study as it scrolls on desktop. Sheets grow with their content rather than clipping it or adding nested scrolling. Narrow screens stack them in reading order.

Layered View centers the whole presentation at a maximum width of 40rem. A continuous vellum sheet sits behind the original paper, offset at its top and right edges; its Behind story content follows the original case study in the exposed lower portion. This keeps the two layers visible without covering project text. The title, role, Visit project link, summary, and full-width-centered view toggle reflow within the same presentation width. On the compact header the centered toggle occupies its own row to avoid collisions.

Pointer view changes use 280ms position-only layout motion through the existing Framer Motion dependency. Text and media are not scaled. Keyboard view changes and reduced-motion preferences use an immediate layout change. The Behind story label, clickable mosaic, centered eye/Reveal story control, hide action, focus retention, lightbox, and comparison interactions remain available.

Verification: 29/29 focused unit tests, 13/13 story browser tests, and 2/2 existing comparison geometry checks passed. New checks cover every section belonging to the original sheet, centered compact width and matching header width, portrait story proportions, continuous backing-sheet height, position-only animation without text scaling, and static keyboard layout changes. TypeScript, targeted ESLint, and whitespace checks passed. Desktop light/dark and narrow-screen captures were inspected; examples are `/tmp/portrait-split-desktop.png`, `/tmp/portrait-split-dark.png`, `/tmp/portrait-layered-desktop.png`, and `/tmp/portrait-layered-story.png`.

Rollback baseline for this correction is commit `814eccf`; the original pre-feature checkpoint remains `4c9b124`. Unrelated About-page work is excluded.

## Keep Layered View centered without dropping down — 2026-10-31

The previous layered arrangement incorrectly placed Behind story in a second grid row and moved the header toggle to another row. On Sellpath this pushed the original sheet down by 72px and the story sheet more than 2,000px below it.

Both real sheets now share the same grid area in Layered View, with the vellum story sheet in front and a small horizontal offset. Removed the simulated backing sheet and the extra layered-only header row. The summary has the same maximum reading width in both modes, keeping the paper's vertical anchor stable. Both sheets use the existing position-only layout transition. The covered original sheet is inert while layered, so keyboard focus cannot enter obscured image controls; Split View restores those controls and preserves story state.

Browser measurements now show both sheets at document y=360px in both modes on Sellpath, with no scroll change. Updated regression checks verify overlapping sheet tops, the original sheet's unchanged vertical position, compact horizontal centering, enlarged-text layout, and lightbox access in Split View. All 29 focused unit tests and 13 story browser checks passed, along with TypeScript, targeted ESLint, and whitespace checks. Inspected desktop light/dark and mobile captures include `/tmp/behind-story-layered-no-drop.png` and `/tmp/behind-story-layered-no-drop-revealed.png`.

## MOSU paper reference applied — 2026-10-31

Inspected MOSU menu photographs from 2023 and September 2026, including the physically layered food/wine menu, and checked its official 2024 print menu. Reference links and the material interpretation are recorded in `behind-story-design-research.md` and its Korean translation. The sheet CSS now uses neutral off-white stock, fine static grain, plain edges, shallow contact shadows, an 8px registration offset, and 1.25px diffusion. Removed inset frames and the broad warm gradient. Revealed story text gets a more opaque paper backing, with an analogous charcoal palette in dark mode. Centered placement, the stable vertical anchor, and existing motion remain intact.

All 13 story browser checks passed, including layout geometry, keyboard/reduced-motion behavior, enlarged text in both themes, reveal focus, and lightbox use. Desktop light/dark and narrow-screen previews were inspected under `/tmp/mosu-paper-*.png`. This update changes CSS and research notes only; it adds no dependencies or downloaded photographic assets.

## Slower split/layered motion — 2026-10-31

Changed both paper sheets and the header from the fast 280ms ease-out to a 600ms transition using `cubic-bezier(0.645, 0.045, 0.355, 1)`. This gives the large horizontal movement a gentler start and finish in both directions. Keyboard and reduced-motion changes remain immediate. Existing layout animation remains interruptible and does not scale text.

All 13 story browser checks, TypeScript, targeted ESLint, and whitespace checks passed. Frame sampling in both directions confirmed a roughly 600ms settle, zero vertical translation, unit text scale, and both sheets moving together. Rapid reversal settled in the requested Split View.

## Equal paper heights — 2026-10-31

Both sheets now stretch to the taller content in the shared grid row. Stacked mobile sheets use equal fractional rows, and the story sheet no longer has an independent sticky position. This preserves equal paper heights and aligned edges without measuring content in JavaScript or cropping it.

The new height assertion first failed with a 1,305px difference, then passed after the CSS correction. All 13 story browser checks and targeted lint passed. Separate browser measurements confirmed identical sheet heights in desktop Split View (2,121px), Layered View (2,216.72px), and mobile Split View (2,139px). Inspected the aligned bottom edges in `/tmp/mosu-paper-equal-height-bottoms.png`.

## Title links, header disclosure and coherent overlap — 2026-11-01

Replaced the separate Visit project action with a small underlined domain link beside each project title. The header uses the same row arrangement in both views, preserving a centered toggle and a stable vertical anchor. In the story sheet, the persistent disclosure button replaces the top-left Behind story label with Hide story when revealed; the button remains the same DOM element so keyboard and mosaic activation retain focus.

Executed animation plan 027 after the focused improve-animations audit. The foreground's opaque coating now fades during the existing 600ms slide instead of changing material immediately. Its CSS opacity transition is interruptible; backdrop blur remains static. Runtime reduced-motion changes are read when the toggle is activated. Equal sheet heights, centered overlap and keyboard access are preserved.

Final verification: 29 unit tests and 18 browser cases passed, together with TypeScript, targeted lint and whitespace checks. All four project links were checked at desktop/mobile sizes in light/dark themes; visual captures are under `/tmp/project-title-link-*` and `/tmp/project-header-hide-*`. Recorded overlap frames were inspected.

## View toggle beside the title — 2026-11-01

Moved the Split/Layered toggle to the top-right header column, on the same row as the title in both views. The control reserves 5rem in both states, so changing its label cannot alter title wrapping. Narrow layouts use smaller header gaps; the back arrow stays aligned to the title even when the domain link wraps below it.

Verified all four project headers at desktop, 390px and 320px: title/toggle tops align, the control ends at the header's right edge, and there is no horizontal overflow. Final 320px measurements also confirm unchanged paper-top positions between views for every project. Six focused geometry/control browser checks and whitespace checks passed after the responsive refinement; the preceding full 18-case story/control run also passed.

## Mobile uses Layered View only — 2026-11-02

Below 1000px, both sheets share the centered layered arrangement and the Split/Layered toggle is absent. As confirmed by the user, the original project sheet comes to the front while Behind story is closed. Its images and other controls remain usable. A top-left eye/Behind story button brings the story sheet forward; Hide story returns to the original sheet using the same focused button. The covered original sheet is inert only while the mobile story is open. Both sheets retain their paper treatment and equal height.

Desktop retains its existing view toggle, animation and mosaic disclosure. Its selected view is stored independently of the responsive arrangement, so resizing through mobile does not erase the desktop preference or story state. Mobile CSS starts layered before hydration and never performs the removed split-to-stacked transition. This decision supersedes the proposed mobile layout crossfade in plan 029; the desktop geometry proposal in plan 028 remains separate.

Final verification: 25 Chromium story/control cases and 29 focused unit tests passed, along with TypeScript, targeted ESLint and whitespace checks. Coverage includes the 999/1000px boundary, desktop preference retention, mobile image/lightbox access, disclosure focus and inert state, touch, reduced motion, and 320px enlarged-text reflow in both themes. Closed, open and closed-again mobile screenshots were inspected at `/tmp/mobile-layered-original-front.png`, `/tmp/mobile-layered-story-front.png` and `/tmp/mobile-layered-original-return.png`. Unrelated About-page and animation-audit changes are excluded from this commit.

## 2026-11-02 — MOSU complementary paper rows

Reference: `plans/mosu-paper-prd-argon.md`. Adapt its complementary whitespace and cotton/vellum material to the portfolio's existing controls.

- Desktop starts with two equal sheets. Layered view translates both sheets to the center while preserving their widths, heights, and top edge. The header follows the centered sheet; its text wrapping stays consistent between modes.
- Every project section uses shared intrinsic grid rows: original copy, its story note, then original media. CSS subgrid aligns both sheets without fixed content heights, DOM clones, or measurement state.
- The three story paragraphs occupy the first three sections' reserved spaces. Remaining sections retain their original copy and media. Longer text grows both sheets equally.
- Mobile has one visible paper and no view toggle. Mosaic text reveals the story in place. Original copy, images, lightboxes, and comparison media stay accessible with the story open or closed. This supersedes the earlier mobile front-sheet swapping behavior.
- Desktop movement uses reversible 600ms CSS transform transitions. Paper coating fades with the same timing. Disclosure uses a short opacity entrance. Keyboard and reduced-motion interaction stay immediate.
- Light mode uses warm cotton, alabaster vellum, static fine grain, and sepia story text; dark mode keeps the charcoal equivalent. A small edge offset makes the desktop stack visible.

Rollback checkpoint before this change: `de94b8f`.

Verification: 21 story browser tests and 10 existing detail-control browser tests; 29 focused unit tests; TypeScript; targeted ESLint; whitespace check. Browser checks cover all four projects at the desktop breakpoint, stable dimensions during travel and reversal, story/copy/media separation, retained view preference, mobile disclosure with image access, and 320px enlarged-font reflow in both themes.
