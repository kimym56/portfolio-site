# Portfolio interaction, motion, and content ideas

Saved: 2026-10-15. Based on the source inspection from 2026-10-13.
Updated: 2026-10-16 with the homepage introduction idea and its references.

These are optional ideas to consider next time, not committed implementation tasks. The portfolio already has hero transitions, page reveals, a spring-driven project indicator, and lightbox transitions. The original inspection identified two small feedback opportunities; the additional concepts below reflect the owner's broader direction for the site.

**Design direction:** this is a personal portfolio, so there is room for more expressive, interactive effects that show personality and craft. Explore signature lettering, navigation feedback, and interactive project storytelling. Keep navigation immediate, text readable, and each experience usable with touch, keyboard, and reduced motion.

## 1. Image preview press feedback

- [ ] Consider whether pressing a project image needs a visible acknowledgement.
- [ ] If useful, add the press treatment and verify the checks below.

**Location:** [project-detail.module.css](../components/project-detail.module.css), `.mediaImageButton` and its child image; [project-detail.tsx](../components/project-detail.tsx), standalone image preview trigger.

**Observed behavior:** the button uses a zoom cursor but has no visual press response. This action is occasional, and feedback could connect the press with opening the larger preview.

**Proposed values:**

| Property | Value |
| --- | --- |
| Target | Image inside the button; keep the button stationary |
| Press | `scale(1)` → `scale(0.98)` on `:active` |
| Release | Return to `scale(1)` |
| Duration | `120ms` in both directions |
| Easing | `cubic-bezier(0.25, 1, 0.5, 1)` |
| Transform origin | `50% 50%` |
| Reduced motion | Disable the transform and its transition; open the preview immediately |

**Consider before adopting:** a quick click may open the lightbox before the press effect is noticeable. Do not delay opening to finish the animation. Keep it only if it provides useful feedback without distracting from the image.

**Acceptance checks:**

- [ ] The button's hit target and layout remain stationary.
- [ ] The effect works on pointer press and touch without depending on hover.
- [ ] Keyboard activation, focus visibility, and lightbox close/focus restoration still work.
- [ ] Reduced motion produces no image scaling.

## 2. Contact icon press feedback

- [ ] Consider whether contact links would benefit from matching the theme button's press response.
- [ ] If useful, add the press treatment and verify the checks below.

**Location:** [globals.css](../app/globals.css), `.contact-link` and `.contact-icon`; [contact-page-content.tsx](../components/contact-page-content.tsx).

**Observed behavior:** contact links change color on hover but have no press treatment. Visitors usually activate these only once per visit, so a brief acknowledgement fits their frequency.

**Proposed values:**

| Property | Value |
| --- | --- |
| Target | `.contact-icon` only; keep the address and link stationary |
| Press | `scale(1)` → `scale(0.92)` on `.contact-link:active` |
| Release | Return to `scale(1)` |
| Duration | `120ms` in both directions |
| Easing | `cubic-bezier(0.25, 1, 0.5, 1)` |
| Transform origin | `50% 50%` |
| Reduced motion | Disable scaling; use an immediate active color state |

These values reuse the existing [theme button](../components/theme-toggle.module.css) press vocabulary.

**Consider before adopting:** the link already takes visitors to their destination immediately. Skip this idea if the icon response is barely noticeable or adds no useful feedback. Avoid extra hover travel, rotation, or bouncing.

**Acceptance checks:**

- [ ] Email addresses and profile URLs do not move.
- [ ] Press feedback works on touch and does not delay navigation.
- [ ] Keyboard activation and visible focus remain intact.
- [ ] Reduced motion produces no icon scaling and retains immediate color feedback.

## 3. “YMKim” as an animated signature

- [ ] Explore replacing the header's plain “YMKim” wordmark with an autograph-style signature.
- [ ] Make the lettering appear as though someone is actually signing it, following a believable pen stroke order rather than revealing the entire word at once.

**Location:** [site-header.tsx](../components/site-header.tsx) and [site-header.module.css](../components/site-header.module.css), the home-link wordmark.

**Intent:** make the site feel personally authored, with a recognizable signature as part of its identity.

**Consider before adopting:**

- Choose a legible signature design and define its stroke order before choosing animation timing. An SVG path drawing is a candidate to investigate.
- Decide whether signing happens only on the first visit or can be replayed intentionally. Avoid restarting it on every route change or incidental hover.
- Keep the home link usable throughout; reserve the final signature's space so the header does not shift.
- Give the link an accessible name and show the complete static signature under reduced motion.

The lettering, timing, easing, and replay trigger are still exploratory and should be chosen after seeing a prototype.

## 4. Top navigation hover and focus effects

- [ ] Explore a more expressive response on hover and keyboard focus for the top navigation.
- [ ] Reconsider the earlier text-weight-only recommendation in light of the portfolio's desired personality.

**Location:** [site-header.module.css](../components/site-header.module.css), `.navLink`.

**Intent:** show which link the visitor is interacting with and give the header a distinct visual identity.

**Consider before adopting:**

- Compare a small underline or accent reveal with the current weight change before choosing a treatment.
- Keep the current-page indicator distinguishable from hover and focus; preserve `aria-current` and a clearly visible keyboard focus indicator.
- Keep link bounds and label positions stable, and allow navigation immediately.
- Use hover effects only where hover is supported. Touch and reduced motion should receive clear, immediate feedback.

The visual treatment and motion values remain open; preview them alongside the signature so the header feels coherent.

## 5. Project “behind the story” through overlapping sheets

- [ ] Add a behind-the-scenes story for each project: why it was made, key decisions, constraints, experiments, and what was learned.
- [ ] Explore presenting the project and its story as two paper-like sheets whose overlap explains their relationship.
- [ ] Research the MOSU reference later before settling the interaction.

**Reference to investigate:** MOSU, the Korean Michelin restaurant. As described by the owner, its course menu and wine menu are two paper menus; overlapping them explains which pairings work well. This description has not yet been independently checked.

**Portfolio interpretation to explore:** one sheet presents the project or final outcome, and the other carries its behind-the-scenes story. Their overlap could connect a specific result with the decision, experiment, or tradeoff behind it. The relationship between the sheets is the core idea to preserve.

**Consider before adopting:**

- Study how the actual menus overlap, align, and communicate pairings; do not assume a drag gesture or a particular reveal mechanism yet.
- Choose one project with a strong story to prototype first, then decide whether the presentation fits the others.
- Decide what belongs on each sheet and what the overlap reveals. Keep essential project information available without requiring visitors to discover the interaction.
- Provide a clear way to open and read the full story on mobile and with a keyboard. Dragging or hover must not be the only way to access it.
- Keep story text readable and selectable; reduced motion should expose the same relationships without animated paper movement.

The reference details, content structure, interaction, and motion values are deliberately left for later research and prototyping.

## 6. A personal introduction beneath “I am … engineer”

- [ ] Add a short introduction on the homepage, directly below the rotating “I am … engineer” title.
- [ ] Give visitors a reason to keep exploring: what matters to me, how I approach building things, or the experience that led me here.
- [ ] Draft original copy grounded in my actual experience before deciding its typography or motion.

**Location:** [hero-split.tsx](../components/hero-split.tsx), the homepage hero copy; [site-copy.ts](../lib/site-copy.ts), the homepage wording.

**Intent:** let the role title introduce what I do, then let the supporting text reveal the person and thinking behind it. The introduction should create curiosity about the projects and their behind-the-scenes stories.

**Inspiration, text reviewed on 2026-10-16:**

| Reference | What to draw from it |
| --- | --- |
| [bendd.me](https://bendd.me/) — “인터페이스는 당신의 의도를 이해했다는 신호를 보냅니다.” | A clear belief about interfaces, followed by concrete details about feedback, timing, accessibility, and craft. Explore opening with a personal point of view. |
| [James Chugh — Journey](https://www.jameschugh.com/journey), the “I started as a mechanical engineer…” introduction | A conversational account of how curiosity changed the author's direction. Explore a short personal journey that makes the person behind the work memorable. |

**Consider before adopting:**

- Compare a belief-led opening with a journey-led opening, or combine a brief personal turning point with what I care about now. Borrow the storytelling approach and write in my own voice.
- Start with two or three short sentences. Use a specific motivation or experience rather than a generic claim such as being passionate about technology.
- Choose the language and tone to suit the intended audience. The Korean and English references are inspiration; they do not settle the site's copy language.
- Keep the supporting text stable while the engineer roles rotate, so visitors can finish reading it.
- Check its placement relative to the existing name line and portrait on desktop and mobile; preserve a clear reading order and space around the title.
- Consider typographic emphasis on a meaningful phrase only after the wording works. Any reveal should leave the complete text accessible and readable with reduced motion.

Final wording, placement details, typography, and any accompanying motion remain open. The reference text was read; its visual effects were not inspected.

## Earlier recommendations to retain or reconsider

| Candidate | Gate that rejects more motion | Reason |
| --- | --- | --- |
| Another hero entrance sequence | Purpose | Existing role turnover and portrait changes already direct attention. |
| Navigation motion that only decorates or delays a click | Function | Hover and focus effects are now an explicit exploration; choose feedback that keeps navigation immediate. |
| Additional project category effects | Function | The shared spring indicator already communicates selection. |
| Bouncing or individually staggered tech stack chips | Function | The chips are information to scan, rather than controls needing feedback. |
| More paragraph or word reveals in case studies | Function | Additional reveals would interrupt reading. |

## Next-time decision checklist

- [ ] Recheck current source: some ideas may already be implemented by then.
- [ ] Choose a small feedback improvement or one expressive concept to preview first; reuse existing CSS and motion tools where they fit.
- [ ] Research the MOSU menus before designing the overlapping project/story sheets.
- [ ] Draft the homepage introduction from real motivations or experiences, using the two references for storytelling direction.
- [ ] Check desktop, touch, keyboard, and reduced motion.
- [ ] Record a quick press and release; scrub the frames if the timing or scale feels unclear.
- [ ] Keep only effects that improve feedback and allow the action to happen immediately.

The original inspection was source-based; browser preview was unavailable. The signature, navigation, and overlapping-sheet concepts were added at the owner's request. Their visual feel and the MOSU reference have not been verified, and this document makes no implementation or test-pass claims.
