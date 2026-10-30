# Behind-story mosaic and view controls

Date: 2026-10-30

This correction supersedes the interaction chosen in the [initial implementation plan](../docs/superpowers/plans/2026-10-30-project-behind-story.md). The user rejected the plain foldout because it omitted the mosaic and separate view button from the original request.

## Corrected behavior

- Each project's first description remains readable. Its behind story starts as a visibly mosaicked preview on a paper-like surface below the description.
- Clicking the mosaic reveals the story. A separate, visible **Reveal story** button performs the same action and becomes **Hide story** once revealed.
- A visible **Split view** button separates the original description and behind story into two columns on desktop. The image occupies a full-width row below them. The control becomes **Layered view**, which restores the offset paper arrangement beneath the description beside the image.
- Narrow screens stack the two text surfaces in both modes, preserving the controls without horizontal overflow.
- Changing view preserves the revealed state and retains a single copy of the original description. Changing projects resets the story and layout.
- Pointer actions use a short 260ms paper/reveal entrance. Keyboard and reduced-motion actions remain static. Mosaic activation transfers focus to the persistent reveal/hide control before removing the mosaic button.

## Ownership

`ProjectBehindStory` owns the reveal and view state. It receives the original description as children, so the same description moves between arrangements without duplication. `ProjectDetail` continues to own the media and row placement. Its CSS responds to the split state at the desktop breakpoint to place media below both text columns.

The mosaic is an intentional visual mask made of small blocks based on the story's word lengths. Its decoration is excluded from assistive technology. The actual story paragraphs remain hidden until revealed and become selectable text after revealing. This is a presentation effect for public content, not a privacy mechanism.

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
