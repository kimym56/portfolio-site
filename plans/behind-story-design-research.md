# Behind the project: interaction and motion research

Date: 2026-10-30  
Status: Design exploration and recommendation; not an implementation specification.

## Recommendation

**Your first idea is the stronger starting point: reveal the story on demand. Refine it into a labeled vellum annotation that unfolds below the project text.** Keep the image visible and the original description readable. Use a small concealed fragment as an optional visual invitation, with a clear “Behind the project” label.

The strongest alternative is a **foldout process note**: a translucent sheet tucked beneath the text, with a visible edge and a short, readable teaser. Clicking unfolds the note into normal page flow. The paper overlaps the surrounding margin slightly, while its paragraphs have their own reading space.

This preserves the layered editorial character without making visitors decipher overlapping paragraphs. A separate split/overlap mode is worth adding only when two pieces of content benefit from direct comparison.

The central distinction: **layer the surfaces; give each readable text block its own space.** The design can feel like vellum without reproducing all the limitations of physical translucent paper.

## Current site and constraints

This analysis is based on the current working-tree source, including existing uncommitted changes. It is not a visual audit of a running prototype.

| Existing behavior | Consequence for this idea |
| --- | --- |
| Detail rows pair text and media, with equal columns from 860px and alternating media sides. | Keep the story attached to its text column; do not assume text is always on the left. |
| Narrow layouts put copy before media. | The story should expand inline and remain usable with a single tap. |
| Some projects have no media. | The disclosure must also work as a simple text annotation. |
| Warm neutral colors, thin rules, a 24px rhythm, and light/dark themes already exist. | Paper edges and quiet typography fit better than saturated glass or a new visual language. |
| Detail rows already reveal over 600ms, with media delayed by 120ms. | Add motion only on an explicit story interaction; avoid another automatic entrance sequence. |
| Mimesis already compares “Original” and implementation media. | Label the new content “Overview” / “Behind the project” if modes are needed. “Original” would be ambiguous. |
| Image lightboxes already provide a separate reading surface for media. | A short story can stay in the page; another modal would introduce competing behavior. |

Relevant source: [project renderer](../components/project-detail.tsx), [detail styles](../components/project-detail.module.css), [project content and types](../lib/projects.ts), [theme and rhythm](../app/globals.css), and [installed dependencies](../package.json).

Assumptions: “mosaic text” means intentionally obscured or pixelated text that becomes readable on activation. “Two horizontal menus” means two labeled content surfaces shown together before being stacked. If it means two shallow tabs instead, that is a lighter variant of option B below.

## Comparing the two ideas and alternatives

These are design judgments for this portfolio, not measured usability results.

| Direction | Strength | Main drawback | Best use | Verdict |
| --- | --- | --- | --- | --- |
| A. Mosaic reveal, then optional split view | Preserves initial hierarchy; gives curious readers a discovery moment | Obscured text can look disabled, private, or unfinished; extra layout toggle may be unnecessary | Short personal stories after a clear project summary | Better of your two starting ideas |
| B. Two visible panels, then overlap | Makes the dual narrative obvious; the merge can be memorable | Competes with the existing text/image split; merging readable paragraphs makes reading worse | Comparing a sketch and outcome, or two aligned visual states | Use selectively, not as the default for every project |
| C. Vellum foldout note | Clear invitation, editorial character, image stays visible; original and story can both be read | More restrained; opening adds page height | One meaningful behind story per project | Recommended default |
| D. Margin annotations | Connects a decision to the exact sentence or detail it explains | Many markers can fragment reading | Several very short, specific process notes | Good later variation if content calls for it |

### A. How to improve the mosaic idea

Place the invitation below the description, with a readable label and teaser. Conceal only a small decorative fragment, rather than the entire paragraph or essential project information. The teaser should explain the reward: a constraint, an abandoned direction, or a surprising decision.

On activation, reveal the complete story in one action. Avoid making the reader reveal each line, scratch away a mask, or wait through a letter-by-letter decoding sequence. The story should be selectable text.

Mosaic is a stronger aesthetic signal than vellum: it suggests censorship, secrecy, or digital decoding. Soft diffusion suggests paper. Choose the material language intentionally; combining pixel blocks, blur, paper grain, and a page curl would dilute it.

### B. When split-to-overlap is actually better

This direction becomes strong when the overlap teaches something: a wireframe aligning with a final screen, an early composition aligning with the final layout, or an annotation sheet identifying changes in an image.

For two paragraphs, the overlap mainly changes presentation and reduces legibility. If using two tabs, keep their labels legible and display one reading surface at a time; the inactive sheet can remain visible as an offset edge.

There is also a layout cost: the page already has copy and media. Adding overview and story as separate columns creates three reading regions, or requires moving the media. That is a substantial change for a small optional story.

## Searched references and what to borrow

The references below were searched and their linked pages opened on the date above. Print descriptions and tutorial explanations were reviewed; live animation demos were not recorded or benchmarked. They support the principles and visual metaphors, not a claim that this exact interaction has been validated.

| Reference | Observed idea | Application to this portfolio |
| --- | --- | --- |
| [Interrobang — Vellum Overlay](https://www.interrobangdesign.com/vellum-overlay) | A translucent booklet cover combines two photographs into a third composition; opening separates them. | The closest match to your split/overlap idea. Use overlap when the combined image communicates something new. |
| [Romello Goodman — Revelations](https://www.romellogoodman.com/works/revelations) | Plotted drawings on vellum accumulate through the pages beneath. | Borrow faint traces, a visible paper edge, and the sense that earlier thinking remains beneath the result. |
| [Codrops — Preview to Full Content Page Transition](https://tympanus.net/codrops/2021/04/07/preview-to-full-content-page-transition/) | An editorial excerpt transitions into a full article. | Preserve a recognizable relationship between the small invitation and expanded story. Its full-page choreography is larger than this feature needs. |
| [Nielsen Norman Group — Progressive Disclosure](https://www.nngroup.com/articles/progressive-disclosure/) | Secondary information is available on request; the route to it needs a clear label. | Keep role, contribution, and outcome readable. Reveal supporting process detail through an obvious invitation. |
| [Emil Kowalski — You Don’t Need Animations](https://emilkowal.ski/ui/you-dont-need-animations) | Motion should serve a purpose and account for interaction frequency. | Use one unfolding gesture to explain where the story lives; keep repeated toggles responsive. |

Useful queries for continuing visual research:

- `vellum overlay editorial booklet design`
- `tracing paper annotation portfolio`
- `translucent interleaf book design`
- `editorial margin notes interaction`
- `preview to full content transition Codrops`
- `wireframe final design overlay comparison`

“Vellum” alone often finds the book-formatting application. Adding “translucent paper,” “interleaf,” or “booklet cover” produces more relevant material references. The inspiration terms describe related approaches, rather than one standardized interaction pattern.

## Proposed experience: a foldout process note

### Closed

Keep the current project text and image. Below the first substantive text block, place one project-level invitation:

> Behind the project ↗  
> A short, readable sentence about the decision this story explains.

The invitation sits along the edge of a faint paper strip. A second edge offset by roughly 4–6px gives it depth. An optional concealed fragment sits beside the readable teaser; it is decorative, not the only clue that the surface is interactive.

Start with one story per project. For Mimesis, explicitly label it as project-level context so it is not mistaken for commentary on the first individual study. Add per-study notes only if separate stories are actually available.

### Open

Activation expands the paper beneath the copy. The original description stays readable above it; the related image retains its dimensions and position in the row. A small paper edge can overlap blank margin by about 8px, but neither surface covers text or controls.

The row grows if the note is taller than its neighboring image. Subsequent rows move down naturally. There is no nested scrollbar, fixed-height crop, background dimming, or requirement to drag a sheet.

```text
DESKTOP — CLOSED                    DESKTOP — OPEN

Overview          Project image     Overview          Project image
Description       ┌───────────┐     Description       ┌───────────┐
                  │           │                       │           │
Behind the        │           │     Behind the        │           │
project ↗         └───────────┘     project  [Hide]    └───────────┘
Readable teaser                     ┌──────────────┐
 ── paper edge                      │ Constraint   │
                                    │ Decision     │
                                    │ Reflection   │
                                    └──────────────┘
```

The diagram shows a text-left row; the treatment follows the text on alternating rows too. The rectangle indicates the sheet boundary, not a heavy visible border.

### Mobile

Use the same disclosure in this order: original copy, story invitation, expanded story, media. The image will move downward when the note opens; preserving its desktop position is not a mobile requirement.

Remove sideways travel and protruding edges that could cause horizontal overflow. Keep comfortable padding and normal document scrolling. One tap opens; one tap closes. Hover is never required.

### Optional “Read together” mode

Do not include this in the initial version: the foldout already lets visitors read the original text and story together.

If later stories become substantial and readers need direct comparison, a secondary “Read together” action could create two labeled columns across the full row: Overview and Behind the project. The media then occupies a separate full-width row beneath. “Return to layered view” restores the earlier arrangement.

This is useful only when both text columns retain comfortable widths. On narrow screens, use vertically stacked reading. Do not squeeze three columns into the existing layout. Switching presentation must preserve the open story, logical reading order, focus, and a single accessible copy of each passage.

## Material and typography

- Start from the existing warm neutral theme. A light paper surface around 92–96% opacity is a tuning range, not a guarantee of legibility.
- Let translucency show at the edge and empty margin. Keep the paragraph’s background sufficiently solid that neighboring content cannot interfere with reading.
- Use a 1px quiet rule, a restrained shadow, and one offset edge. Keep corners small; avoid a large floating glass-card appearance.
- Reuse current body typography and rhythm. Distinguish the note through a small label and hierarchy, rather than a new display font.
- Begin without grain. If the surface needs more character, use a static, very faint texture and recheck readability; never animate noise.
- In dark mode, use a charcoal paper tone derived from the existing surface colors. Avoid a bright white sheet or luminous glass edge.

`backdrop-filter` changes what is behind a translucent element; it does not make the foreground text itself blurry. Start with background color and edges, then add a small static backdrop blur only if it helps. Provide an opaque fallback. See [MDN’s backdrop-filter documentation](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter).

## Motion direction

The purpose of motion is to show that additional context has unfolded from the invitation. These are proposed starting values, to tune against real copy and the existing page; they have not been visually validated.

| Interaction | Normal motion | Reduced motion |
| --- | --- | --- |
| Hover invitation | Inner paper edge shifts 2px over 140ms; trigger stays still | Color or border change only |
| Open note | Content enters with opacity and 6–8px vertical travel over 240–280ms | Immediate open; no travel or resizing animation |
| Close note | Short 140–180ms fade before collapse, if lifecycle supports it cleanly | Immediate close |
| Concealed decorative fragment | Fade the cover as the note opens; no per-character animation | Remove cover immediately |
| Optional future split/stack | One coordinated 280–320ms layout transition | Immediate layout change |

Use a restrained ease-out such as `cubic-bezier(0.25, 1, 0.5, 1)` for unfolding. A repeated open/close must respond immediately and reverse or finish cleanly. Do not queue animations or disable the trigger while motion runs. Keyboard activation should be immediate, consistent with the existing keyboard reveal behavior.

The simplest baseline lets document flow expand immediately and animates only the inner sheet’s opacity and position. This means following rows move immediately. If that feels abrupt with real content, evaluate a short local height transition; do not describe height animation as compositor-only or apply layout animation across the whole project list. [web.dev’s animation guide](https://web.dev/articles/animations-guide) explains why transform and opacity are the preferred starting properties.

Avoid springs with visible overshoot, rotating readable paragraphs, 3D page curls, automatic reveals, ongoing shimmer, and character-by-character story entrances. One short unfolding action is enough. Keep the existing row entrance animation on its current wrapper and the note animation on a separate inner element so they do not compete for the same transform.

## Content that makes the interaction worthwhile

Aim initially for roughly 100–180 words per project. This is an editorial target, not a hard crop. A behind story should reveal reasoning that the overview does not already provide:

1. **Constraint:** What made this project difficult or unusual?
2. **Decision:** What did you try, change, or choose—and why?
3. **Reflection:** What did you learn, or what would you approach differently?

Keep critical contribution and outcome information in the visible overview. Do not hide the strongest evidence of your work behind an optional interaction.

Candidate story prompts based on current project descriptions—not verified anecdotes or finished copy:

| Project | Possible story to develop |
| --- | --- |
| Sellpath | How did live communication change the way you prioritized dense customer context? |
| Mimesis | Which reference was hardest to translate into browser behavior, and what compromise taught you the most? |
| DSSkills | What did you learn while shaping the skill-building workflow, and which early assumption changed? |
| Website | Which motion treatment did you remove or simplify after seeing it in context? |

“Behind the project” is the clearest English label. “Process notes” sounds more editorial. “Behind the scenes” is more conversational. Use one label consistently across projects.

## Accessibility and implementation fit

Use an ordinary disclosure. Native `details` / `summary` is the first implementation candidate; choose a button-controlled region only if the needed animation lifecycle cannot be handled cleanly with native disclosure. A custom button needs an accessible name, `aria-expanded`, and a relationship to its content. Enter and Space toggle the disclosure. See the [WAI disclosure pattern](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/).

The closed story must actually be hidden from keyboard navigation and assistive technology, not merely blurred or set to zero opacity. Decorative mosaic fragments should be hidden from assistive technology. A public story concealed by styling is not private information.

Keep focus on the disclosure trigger when opening. If a separate close action inside the note is used, return focus to the trigger before hiding its focused descendant. Avoid modal semantics and focus trapping for this inline content. Use a visible focus ring and a comfortable target of at least 44px in each dimension.

Verify body text contrast of at least 4.5:1 against the actual composited background in both themes. Transparency makes the underlying content relevant to the result. Test at increased text size and narrow viewports. See [WCAG contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

The existing architecture can own this without a new library:

- Keep each story with its project in `lib/projects.ts`, as optional authored content. Render no empty invitation where no story exists.
- Render the note through the project detail flow, including projects without media. Keep content scope project-level rather than duplicating it into every row.
- If extracted, a small story component should own only disclosure behavior and its paper styling; `ProjectDetail` still owns placement.
- Use CSS for the default treatment. The installed `framer-motion` dependency is available if a later split/stack layout transition justifies it; do not add GSAP or WebGL for this feature.
- Keep story state independent of media comparisons and image lightboxes. Changing projects should start the next project with its own closed note.

## What to validate before choosing the final treatment

Compare the recommended foldout with a clearly labeled mosaic reveal using the same real story. Assess whether visitors notice the invitation, understand what it contains, can read comfortably, and can return to the project without losing their place. These are proposed evaluation questions; no user testing has been conducted.

For a future implementation, check desktop and mobile layouts, both alternating row directions, a project without media, both themes, keyboard operation, reduced motion, increased text size, and rapid open/close reversals. Inspect that existing media comparison, lightbox, and row reveal behavior remains independent.

The first version should contain one clear invitation, one short story, and one restrained unfold. Reserve split/overlap for a story whose visual evidence makes the comparison useful.

## MOSU menu reference — 2026-10-31

The user selected MOSU Seoul's physical layered menu as the reference for the implemented two-paper presentation. A [September 2026 visit](https://mania.kr/g2/bbs/board.php?bo_table=freetalk&wr_id=15192433) includes a [close-up of the combined food and wine sheets](https://cdn.mania.kr/nbamania/file/2609/freetalk_15192433_20260911172520_3c5b634141d1ea2d.jpg): the two lists register vertically through translucent paper. The visible material is pale, matte-looking, and minimally decorated, with fine cut edges and ample space between entries. The photographs do not establish the exact paper stock or weight.

An [earlier menu photograph](https://seoulshopper.com/blogs/restaurants/mosu-3-star-michelin) and [MOSU's official 2024 menu PDF](https://cdn.data.mosuseoul.com/Dinner-20240728141332.pdf) also show restrained typography and plain, unframed pages.

Applied to the portfolio: neutral off-white stock, a thin translucent foreground, subtle static grain, fine outer edges, shallow contact shadows, generous paragraph spacing, and an 8px horizontal offset. Removed the decorative inset frames and broad warm gradients. Reduce diffusion to 1.25px so the layer reads as thin paper; increase foreground opacity after reveal for readable paragraphs. This adapts the material and registration rather than reproducing MOSU's logo, menu text, or dish/pairing content structure. Existing project typography, centered overlap, stable vertical anchor, mosaic, and motion behavior remain in place. Dark mode uses an analogous muted charcoal paper.

## MOSU material comparison — 2026-11-03

Revisited English and Korean image-search results with ego-browser and inspected two source photographs: [SEOULSHOPPER's wine sheet close-up](https://cdn.shopify.com/s/files/1/0609/9376/5551/files/mosu-seoul-michelin-3star-korean-restaurant-itaewon_7.jpg?v=1693208443) and [The Edit's October 2024 layered menu photograph](https://the-edit.co.kr/wp-content/uploads/2024/11/IMG_2098.jpg) from [its visit report](https://the-edit.co.kr/72834).

The backing sheet has sparse visible flecks and a warm ivory tone; the translucent sheet appears smoother and milkier, with fine cut edges. Applied this distinction with ivory backing (`#f3f1e9`), a smoother vellum tint, a tiny repeating SVG fiber pattern on the backing, quieter edge highlights, and warm gray story ink (`#62584e`). The palette interprets the material rather than copying the photographs' lighting. Existing geometry, disclosure, and motion remain intact.
