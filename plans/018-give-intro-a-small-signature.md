# 018 — Give the intro a small visual signature

- **Commit:** c0f5058 plus current dirty workspace.
- **Scope:** `components/hero-intro.module.css` only.
- **Authorization:** User finds017 too boring and asks for some taste. Keep its restraint while making two purposeful resting details visible.

## Target and reason

The draggable `interaction` gets the primary soft marker stroke. `design` gets a secondary, quieter selection outline. UX/frontend stay neutral with their current underlines and reveal contextual color when engaged. This avoids returning to five equally vivid accents or flattening every word into the same link style.

Current `.elastic` uses `background:none`, `.design` has `outline:1px solid transparent`, `.design > i, .cursor` have opacity0. Reuse those owners and existing data-open states; no new markup/state/motion.

1. Add `--intro-motion-rest:#F4E2A0` and `--intro-design-rest:#C8B3E7` to light intro tokens; dark overrides `#6B571C` and `#68577F` respectively.
2. Give `.elastic` at rest `background:linear-gradient(176deg,transparent 28%,var(--intro-motion-rest) 30%,var(--intro-motion-rest) 82%,transparent 84%)` and `text-decoration-line:none`. Keep neutral `var(--text)` from phrase. This tilted stripe references a hand-marked note without changing the button transform or full word fill. Existing engaged rules still replace the gradient with vivid Motion-yellow/black. Keep grip hidden at rest; tether behavior untouched.
3. Give `.design` at rest a1px outline in `--intro-design-rest`, neutral ink and no dotted underline. Show its four existing corner handles at opacity.55, with outlines using the muted rest token. Cursor remains opacity0 at rest. On data-open=true, restore handles opacity1 and saturated `--intro-design` outlines, existing purple text/outline and cursor. Do not change `.typeSample > i` inside the popup. Existing keyboard focus must remain blue; do not increase selector specificity over `.phrase:focus-visible`.
4. Keep everything else exactly as017: plain visual detail, neutral UX/frontend idle, contextual open colors, blue focus rings, yellow engaged interaction, muted hint. No red, extra decorations, entrance/loop animation or new timing.

## Invariants

Do not change geometry, text, font size, line heights, hitboxes, z-index, popup placement, pointer capture, spring math, keyboard/touch logic, reduced motion, tests or unrelated work. CSS-only within existing ownership; no new library/dependencies, commits/staging/build/server. Native gradient is static; no animated paint.

## Execution and review

Reuse isolated `/tmp/portfolio-intro-sketch`, snapshot current exact root hashes and copy latest owned CSS if necessary. Send scoped diff for review; integrate only CSS after review and matching baseline. Existing original port3000 stays running. Root handles final checks.

## Verification

Inspect resting and engaged desktop/mobile light/dark screenshots at1440/390/320px. The marker should be one focal detail with the outline subordinate. Check actual ink contrast over the darkest part of the marker, no overflow or geometry shift, preserved keyboard blue outline and engaged yellow fill. Existing11 layout/interaction Chromium cases are sufficient for CSS-only task; the two additional hydration checks have documented baseline failures and do not need repeated cosmetic-task runs. TypeScript/ESLint unnecessary for unchanged TSX; whitespace proof required.

## Status

Done; CSS-only diff reviewed and integrated after exact baseline hash match. Root CSS hash `c024185a3d0c02e8cee762919f1a77520863d531af9b038ce62940ad082c61ae`.

Verified11/11 original Chromium intro layout/interaction cases, including touch, keyboard, drag recapture and live reduced motion. Resting light/dark screenshots inspected at1440/390/320px (`/tmp/intro-signature-*.png`): soft marker is primary, pale outline secondary, no overflow. Actual text contrast over marker is13.32:1 light and6.23:1 dark. Focus proof confirms blue design outline; engaged interaction replaces gradient with existing yellow fill. Whitespace passed. TSX/tests unchanged; no new typecheck/lint needed. The previously documented hydration cases were excluded from this CSS-only proof, not fixed or declared passing. Port3000 remains running.
