# Animation improvement plans

## Project paper overlap — 2026-10-31

| Order | Plan | Status | Dependency |
| --- | --- | --- | --- |
| 27 | [Crossfade the paper coating during overlap](027-crossfade-project-paper-overlap.md) | Done; verified inline | Existing MOSU papers, equal heights and user-approved 600ms transition |

Current About photo treatment: **plain 500ms CSS crossfade, no blur or zoom.** The user reported that the shared blur/haze hurts their eyes, so that treatment was removed along with its animation controller and extra wrappers. Sharp captions, preloaded images, instant keyboard changes, and the reduced-motion 120ms fade remain. [025](025-unify-about-photo-memory-dissolve.md) records the superseded experiment and current comfort revision; do not restore its historical shared-blur target.

| Order | Plan | Status | Dependency |
| --- | --- | --- | --- |
| 25 | [Unify the About photo memory dissolve](025-unify-about-photo-memory-dissolve.md) | Superseded by plain crossfade comfort revision | Existing About image layers; preserves completed 023 and unrelated work |

Current UX/HCI transition follow-up: [024 — Smooth the word-to-shape handoff](024-smooth-ux-word-shape-handoff.md). **Implemented; user subsequently requested slower, more visible motion.** Current refinement uses8px travel, a gentler curve,420ms shape settling and a580ms input/feedback sequence; it supersedes the earlier fast2px handoff. The illustration and keyboard/reduced-motion behavior are preserved. Prior verification and current timing details are recorded in024.

| Order | Plan | Status | Dependency |
| --- | --- | --- | --- |
| 24 | [Smooth the UX word-to-shape handoff](024-smooth-ux-word-shape-handoff.md) | Done; reviewed and verified | Current inline human/interface SVG; no earlier unimplemented plans |

Optional next-time considerations: [Portfolio animation ideas](animation-ideas.md).

Current intro direction: [018 — Small visual signature](018-give-intro-a-small-signature.md). **Done; reviewed and verified.** Soft tilted marker on interaction and subdued selection outline on design at rest; other colors appear while engaged. Desktop/mobile light/dark inspected, contrast verified and11/11 layout/interaction cases passed. Existing hydration issue remains documented in017.

Prior restrained direction: [017 — Quiet until interaction](017-quiet-intro-until-interaction.md). **Refined by018 after user found it too plain.** Its interaction behavior and quieter overall palette are preserved.

Red balance follow-up: [016 — Red visual detail](016-balance-intro-with-red-detail.md). **Superseded by017 after user found the combined decoration excessive.**

Color references: [015 — Map intro colors to meaning](015-map-intro-colors-to-meaning.md). **Contextual palette retained in017's active states.** Focus blue for UX/HCI, Figma purple for design, React cyan for frontend, and Motion-inspired yellow for interaction. The earlier [HTML color explanation](previews/word-color-meanings-page.html) documents the historical full palette, including the subsequently removed red addition.

UX/HCI follow-up: [014 — UX interaction and palette comparison](014-complete-ux-interaction-and-compare-palettes.md). **UX demo done; palette proposals superseded by 015.** Earlier candidate previews remain as historical comparisons.

Current home intro follow-up: [013 — Interactive design sketch](013-make-home-intro-an-interactive-sketch.md). **Done; reviewed and verified in Chromium.** Replaces the initial intro effects with a tilting design specimen, code-to-interface preview and elastic word. Final 9 intro browser cases, 12 focused unit tests, TypeScript, targeted lint and whitespace passed; existing hero motion and character work preserved. No dependency on earlier plans.

| Order | Plan | Status | Dependency |
| --- | --- | --- | --- |
| 1 | [Start the first hero handoff sooner](001-start-first-hero-handoff-sooner.md) | Done | None |
| 2 | [Give the hero role words time to arrive](002-slow-hero-role-word-stagger.md) | Done | Implemented after 001 |
| 3 | [Make detail reveals fail open](003-make-detail-reveals-fail-open.md) | Done; reviewed and verified | None; highest priority |
| 4 | [Gate hover motion on inner content](004-gate-hover-motion-on-inner-content.md) | Done; reviewed and verified | None |
| 5 | [Separate slides-link hover transform](005-separate-slides-link-hover-transform.md) | Done; reviewed and verified | None; use the same gate as 004 |
| 6 | [Enlarge detail-control hit areas](006-enlarge-detail-control-hit-areas.md) | Done; reviewed and verified | After 003; both edit the detail component test |
| 7 | [Use clip-path for media comparisons](007-use-clip-path-for-media-comparisons.md) | Done; reviewed and verified | Preserve completed 003–006 behavior |
| 8 | [Slow the comparison hover reveal](008-slow-comparison-hover-reveal.md) | Done; reviewed, manual preview inspected | After 007 and the decorative divider; supersedes its 220ms duration |
| 9 | [Match the reference hero letter wave](009-match-reference-hero-letter-wave.md) | Superseded; user rejected similarity | Engineering checks passed, but visual target was wrong; use 010 |
| 10 | [Correct the hero letter turnover](010-correct-hero-letter-turnover.md) | Implemented; reference frames reviewed, verified in Chromium | Supersedes 009; preserve current hero playback and layout |

Plans 001 and 002 were implemented in the current uncommitted hero-motion work. Previously reported validation: focused hero tests and Chromium hero/home checks passed; the repository-wide unit suite had six existing style failures, and two project-filter tests timed out only during a concurrent full run and passed when rerun alone. These results were not rerun during the 2026-10-05 planning pass.

## Animation audit implementation sequence — 2026-10-05

Source: [English/Korean audit](animation-audit-ko-en.md). The preimplementation source recheck confirmed all four recommended issues at commit `c0f5058` plus the then-current working tree. Plans 003–006 are now implemented in the workspace, with task reviews and a final integration review approved. All subagents used the requested `gpt-6.1-sol` model at medium reasoning. No dependency on the older hero plans.

| Audit item | Recheck evidence | Implementation |
| --- | --- | --- |
| Invisible detail content | `project-detail.tsx:99–166,579–608`: missing-API early return, hidden row defaults, 35% ratio requirement; `project-detail.module.css:336–351`: hidden CSS | 003 |
| Ungated hover movement | `theme-toggle.module.css:13–19`; `project-grid.module.css:49–59,131–134,206–210` | 004 |
| Slides entrance/hover conflict | `projects-page-content.tsx:20`; `globals.css:246–264,297–319`: filled animation and hover both own anchor transform | 005 |
| Small Back/Close targets | `project-detail.module.css:7–20,240–258`; `globals.css:16`: 24px rhythm token; no expanded hitboxes | 006 |

The audit's optional additions still remain available as proposals: the lightbox mounts/unmounts immediately (`project-detail.tsx:620–659`), and comparison videos have no explicit playback control or poster (`375–405`, `425–459`). Plans 003–006 cover the recommended fixes; optional additions require separate product decisions and are not prerequisites.

The old 900ms hero preservation note is outdated: `components/hero-split.tsx:90` now uses a 280ms portrait fade, with the new role sequence in the uncommitted work. Preserve that current behavior. The deliberate 600ms editorial reveal timings remain unchanged in these plans.

### Final verification — 2026-10-05

The combined focused Vitest run passed **31 tests across seven files**. Targeted ESLint and `git diff --check` passed.

The combined Chromium run passed **all 25 new cases** in `project-detail-reveal.spec.ts`, `hover-motion.spec.ts`, `slides-link-motion.spec.ts`, and `project-detail-controls.spec.ts`. It also ran the existing `projects-filter.spec.ts`, whose final static-on-reopen assertion still fails: unchanged `ProjectFilter.handleProjectSelect` always marks detail entry as animated. That pre-existing behavior is outside these four fixes.

Browser command: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/project-detail-reveal.spec.ts tests/e2e/hover-motion.spec.ts tests/e2e/slides-link-motion.spec.ts tests/e2e/project-detail-controls.spec.ts tests/e2e/projects-filter.spec.ts --project=chromium --workers=2`. The existing development server was reused and left running.

Final typechecking reports exactly the five baseline diagnostics in `tests/e2e/inner-pages-vertical-grid.spec.ts` and `tests/e2e/projects-toggle-gap.spec.ts`; no new diagnostics remain. A new controls test fixture error was corrected by using `contextOptions.reducedMotion`, then all three affected normal/reduced/touch browser cases and targeted lint passed again. The combined verification is therefore green for the new work; the repository's typecheck and the combined browser command still exit nonzero for the documented baseline failures.

The touched stale style assertions were corrected to accept equivalent `10px` and `0.625rem` values. Production reveal timing was preserved. The complete suite, other browser engines, and a production build were not run.

Desktop/mobile normal and reduced-motion behavior, stationary bounds, real expanded-area hit testing, focus/scroll restoration, transform ownership during the actual slides entrance, and short/tall-row visibility were checked in Chromium. Touch used emulation; 200% reflow used half-sized CSS viewports. Physical touch hardware and native browser zoom were not tested. The detail entrance had a recording, screenshots, and frame samples; hover/control feel was checked with automated CSS and interaction assertions.

Pre-existing tracked dirty files were verified unchanged by content hashes. No commits, staging, dependency changes, or optional lightbox/playback additions were made.

## Comparison clip-path implementation — 2026-10-05

[Plan 007](007-use-clip-path-for-media-comparisons.md) replaces expanding comparison panes with fixed full-frame visuals and one animated Original mask. Stable half-width pointer targets allow direct midpoint switching. Reduced motion selects instantly; touch remains split. Task and final integration reviews approved with no blocking findings.

Verification: **24/24 Chromium cases**, a final **7/7 comparison rerun**, **4/4 focused comparison units**, targeted lint and whitespace checks passed. The prescribed unit run passed **31/32**; the existing intro-hiding selector assertion was reproduced against the saved baseline and preserved. Typecheck remains at the same five baseline diagnostics.

Recorded desktop/narrow cycles and inspected fixed geometry, labels, rounding and an odd 359px seam. Chromium only; touch was emulated, WebKit/physical devices were unavailable. Unrelated initial files were verified unchanged. Changes are uncommitted and the existing server remains running. See plan 007 for commands, evidence and limits.

## Comparison timing follow-up — 2026-10-05

[Plan 008](008-slow-comparison-hover-reveal.md) changes mask movement, divider movement and divider fade from 220ms to 300ms. Existing curves, hover selection and motion/pointer gates remain intact. It supersedes only plan 007's duration requirement.

Motion review approved. Manual Chromium recording/runtime inspection confirms 0.3s durations, aligned divider/mask during reversal, instant reduced-motion selection and a static touch-emulated split. Existing unit/browser duration assertions were updated, but automated suites, typecheck and builds were not rerun for this follow-up. Earlier test results above describe their original execution, rather than validation of this new delta. Unrelated initial files remain unchanged; whitespace checks passed. Work is uncommitted.

| 11 | [Match Linear mobile menu content fade](011-match-linear-mobile-menu-fade.md) | Superseded by 012; incomplete reference interpretation | Preserve current mobile dialog; no dependency on hero plans |

Plan 011 fades only the mobile menu content with a native CSS `@starting-style` opacity transition, 180ms `ease`, matching the inspected Linear reference. The header remains opaque. No dialog lifecycle or close animation was added. Verification passed: 6 Chromium navigation cases, 10 focused header/style unit tests, targeted ESLint, TypeScript, and `git diff --check`. The normal/reduced-motion checks scrub the actual transition and repeat opening after closing mid-fade. Captured 0/45/90/180ms frames under `/tmp/mobile-menu-linear-<time>ms.png`; measured body opacity was 0/0.408511/0.802403/1, header opacity 1 throughout, transform `none`. Reused the existing server on port 3000 because 4101 was unavailable. Physical-device touch feel and other browser engines remain unverified.

| 12 | [Complete Linear mobile menu motion](012-complete-linear-mobile-menu-motion.md) | Done; verified in Chromium | Corrects 011: include translucent surface fade and two-bar icon morph |

Plan 012 makes the fading body own the 80% background and static 20px backdrop blur, with transparent dialog/backdrop and a steady header. The 16px two-bar icon morphs over 160ms with `cubic-bezier(0.25, 0.46, 0.45, 0.94)`; reduced motion selects the final icon immediately while keeping the surface fade. Native dialog lifecycle and unrelated navigation press styles are preserved.

Verification: 8/8 focused Chromium navigation cases, 10/10 header/style unit tests, targeted ESLint, TypeScript, and `git diff --check` passed. New checks failed before implementation for missing surface and SVG morph, then passed; actual animations were scrubbed for opening/reverse icon states and normal/reduced motion. Contact baseline below the header exactly matched the t0 surface screenshot byte for byte. Inspected `/tmp/mobile-menu-complete-{0,45,180}ms.png`; additional 80/90/160ms frames show intermediate icon transforms and fade. Existing port3000 development server was reused. Physical-device touch feel and other browser engines remain unverified.

Final closing-reference follow-up: menu button and Escape now fade the surface out over 180ms while the bars reverse over 160ms. One local closing state and a cleanup-owned timer retain native modal/scroll lock until exit completes. Reopening cancels the timer and retargets opacity from its current value; navigation and desktop resize still close immediately. Scrubbed actual closing opacity at 0/45/90/180ms: 1/0.591489/0.197597/0. The exit frames are `/tmp/mobile-menu-close-{0,45,80,90,160,180}ms.png`; focus restoration after exit was verified. Mobile dev/grid/theme controls are right-aligned per the user's follow-up, with desktop placement preserved. Final verification passed 9/9 browser cases (including partial-entrance reversal, reopen timer cancellation, reduced motion, and footer alignment at 320/390/768px), 10/10 focused units, ESLint, TypeScript, and whitespace checks.


## About chapter presentation — 2026-10-24

Previous direction: one fullscreen story/photo stage with a shared timeline. Plans 019–022 are **superseded by 023, not implemented**. Baseline: commit `c0f5058` plus the current uncommitted About work. Preserve all unrelated working-tree edits.

| Order | Plan | Status | Dependency |
| --- | --- | --- | --- |
| 19 | [Present About as one chapter stage](019-present-about-as-one-chapter-stage.md) | Superseded by 023 | None |
| 20 | [Preserve outgoing story continuity](020-preserve-outgoing-story-transition.md) | Superseded by 023 | 019 |
| 21 | [Align chapter motion with navigation](021-align-chapter-motion-with-navigation.md) | Superseded by 023 | 020 |
| 22 | [Collect skills once as chapters finish](022-collect-only-newly-earned-skills.md) | Superseded by 023 | 019–021 |

Historical sequence only; do not execute 019–022. All four touch the same About component and stylesheet. Plan 019 defines the visual layout; 020 and 021 fix the handoff; 022 finishes the skill sequence. Each plan contains current-code excerpts, exact timings, scope limits and verification steps. The audit/planning pass changed no application source and ran no builds or test suites.

## About continuous reading — 2026-10-24

Current approved direction: complete concise story on the left, synchronized photos on the right, phrase-level bold emphasis in place of the pipeline, and skill copies moving from related text into reserved bottom slots.

| Order | Plan | Status | Dependency |
| --- | --- | --- | --- |
| 23 | [Read About as a continuous story](023-read-about-as-a-continuous-story.md) | Done; reviewed and verified | Replaces 019–022 |

Implemented 023 and integrated its task-owned files into the primary workspace. Continuous prose, phrase emphasis, synchronized photos and reserved skill transfers are complete. Verification: 14 focused unit tests, 16 unique browser cases, TypeScript and targeted lint passed; five fullscreen cases passed again on the primary preview. Independent motion/accessibility review approved. Changes remain uncommitted; native 200% browser zoom and physical touch are unverified. See the plan for evidence and screenshots.

Follow-up to 023: user requested **character-by-character** reading emphasis. Implemented with paused native character timelines and retained bold text for completed passages. Character progression/pause/reset and five viewport cases passed, alongside 11 focused unit tests, TypeScript and lint.

Current 023 reading treatment: **temporary character color sweep**, superseding accumulated bold. Text stays regular weight, read characters return to body color, and source technology names remain accented only during transfer. Single-layer text restores natural spacing/copying. Verified 11 unit tests, seven browser cases, TypeScript and lint.

Latest 023 treatment (2026-10-25): automatic **word-by-word opacity reveal** matching the user-selected Motion example, with time replacing scroll. This supersedes the character color sweep. Words fade from15% to100% opacity and remain regular weight; reduced motion is fully visible. Verified11 unit tests, seven browser cases, TypeScript and lint.

023 interactive-word follow-up: five working native popover previews now accompany the story highlights (flow editor, pointer target, greeting prototype, call demo and spring toy). Reading pauses during exploration.24 browser cases and11 focused unit tests passed, plus TypeScript/lint and independent motion/accessibility review. See the plan for details and screenshots.
