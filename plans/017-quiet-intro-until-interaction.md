# 017 — Quiet the intro until interaction

- **Commit:** c0f5058 plus current dirty workspace.
- **Category:** Cohesion and hierarchy.
- **Scope:** Existing intro CSS and removal of the recently added visual-detail span.

## Problem

User says the result is messy and overdone. Five colors, two solid fills, selection handles, cursor, brackets and grip all appear at rest, competing with the paragraph. Preserve the useful interactions but reveal their visual personality when engaged.

## Current ownership

`components/hero-intro.module.css` owns word appearances. `Specimen` in `components/hero-intro.tsx` already exposes `data-open` on its root, including keyboard/touch opening. Use that state; no new React state or event handlers. `ElasticWord` already handles capture/keyboard and supplies `.elastic` and `.grip`. All hitboxes and popup positioning must remain intact.

Current `HeroIntro` includes `<span className={styles.visualDetail}>visual detail</span>`. Remove that wrapper and its `.visualDetail` rule plus the two detail tokens in both themes. Return this text to normal paragraph flow. Do not restore old files wholesale: concurrent hydration work/tests must be preserved.

## Target

1. At rest, all four interactive words use existing `var(--text)` ink, weight500, transparent backgrounds and a consistent dotted underline: `text-decoration-line: underline; text-decoration-style: dotted; text-decoration-color: var(--text-muted); text-decoration-thickness: 1px; text-underline-offset: 0.2em`. Use the existing `.phrase` owner, with no duplicative system. Keep its native button semantics, expanded hitbox, current padding and z-index. The surrounding body remains text-muted.
2. UX's `.highlight` no longer forces blue or its own decoration. When its specimen has data-open=true, use `var(--intro-ux)` and currentColor underline. Keep focus outlines blue everywhere.
3. Design: retain existing geometry/margins/line-height, but outline-color transparent, text neutral at rest. Hide ONLY `.design > i` and `.cursor` with opacity0; do not hide `.typeSample > i` inside the preview. On `[data-open="true"]`, restore purple ink, selection outline, handles and cursor; remove its dotted underline while open. No geometry changes between states.
4. Frontend: neutral at rest, existing cyan only with data-open=true. Brackets opacity0 at rest, existing .65 while open. Keep reserved bracket width to avoid shifts. Preview colors unchanged.
5. Elastic: transparent background, normal ink, dotted underline at rest. On fine-pointer hover (`@media (hover:hover) and (pointer:fine)`), `:focus-visible`, and `:active`, show existing yellow fill and black ink, remove underline and reveal grip. Use CSS only. Grip opacity0 at rest; tether remains motion-driven. Keep pointer capture, spring return, touch-action:none, positioning and reserved slot untouched.
6. Existing hint keeps its copy, but change invitation arrow stroke to `var(--text-muted)` so it does not introduce a yellow accent at rest.
7. Do not add color/opacity transitions, new motion, dependencies or test assertions that mirror CSS. Preserve previews, reduced motion, UX/demo behavior and existing motion timing. This is an appearance correction.

## Execution

Reuse isolated `/tmp/portfolio-intro-sketch`. Snapshot exact current root hashes, copy only latest owned source to isolated if changed, apply scoped edit, report diff. Review before hash-guard integration. Do not overwrite root/test concurrent edits. No separate server, installs/builds, commits or staging; keep port3000 running.

## Verification and feel

Run existing intro Chromium cases, targeted ESLint/TypeScript and whitespace checks. Two hydration cases were added concurrently and were intermittent before this change; report actual results and do not alter them to make this cosmetic task green.

Capture resting light/dark 1440/390/320px and opened design/frontend plus focused/dragged interaction. Confirm readable neutral resting state, only the active word's contextual color, discoverable dotted underlines, preserved keyboard focus and touch access, no paragraph shifts when opening previews, and no horizontal overflow. Compare resting screenshot to the prior five-accent version: the paragraph should read as one statement.

## Status

Done; reviewed scoped diff and integrated two owned files after exact baseline hash checks. Design's open-state purple outline excludes :focus-visible so keyboard focus remains blue.

Inspected actual light/dark resting desktop/mobile screenshots at1440/390/320px, plus active design, code and keyboard interaction captures under `/tmp/intro-quiet-*.png`. Computed proof confirms four matching neutral word colors and transparent fills at rest, shared dotted underlines, no horizontal overflow, distinct blue keyboard focus, and yellow only on engaged interaction. Existing pointer/keyboard/touch and live reduced-motion checks pass.

Final Chromium run:12/13 passed; all11 original layout/interaction cases passed. The previously failing normal-motion hydration check again reports server/client accessibility-ID mismatch. It was already reproduced before017 and is not changed by this cosmetic task. No tests were edited. Targeted ESLint, TypeScript and whitespace passed. Port3000 remains running; no temporary server, dependencies, commits or staging.
