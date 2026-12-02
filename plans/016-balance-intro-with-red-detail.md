# 016 — Balance the intro with red visual detail

User requests a red area to balance the current meaningful word colors. Extend the current intro with a static vermilion annotation on `visual detail`: a reference to red-pen design review and refinement. This is a contextual design choice, not universal color psychology.

## Scope and invariants

Only `components/hero-intro.tsx` and `components/hero-intro.module.css`. Wrap the existing literal `visual detail` in one plain span, class `visualDetail`. Add two locally owned role tokens for its fill/ink. Suggested light fill `#C83B32` with white ink; dark fill `#ED7868` with `#151514` ink. Check actual contrast and adjust only if needed to meet 4.5:1.

Use a compact inline annotation: font-weight 500, padding 0.02em 0.14em, slightly uneven border radius (0.15em 0.3em 0.2em 0.12em). Keep this short phrase together with `white-space: nowrap`; first screenshot review found a split red area at desktop width. Its roughly 94–107px width fits the narrowest 320px layout. Retain box-decoration-break clone and its WebKit equivalent. No button, pointer cursor, tooltip, new motion, or extra tab stop. Preserve all four existing interactive words and their hitboxes, themes, focus, reduced motion and gesture math. No dependencies, new tests of fixed colors, build, commits, staging or unrelated edits.

## Execution and proof

Reuse isolated `/tmp/portfolio-intro-sketch`; snapshot root source hashes before editing. Send scoped diff for review before hash-guard root integration. Use the existing 11 intro Chromium tests on root port3000 after integration, targeted ESLint, TypeScript, whitespace check; inspect desktop/mobile at320/390/1440 and light/dark screenshots for natural wrapping and readable contrast. Existing original port3000 stays running. No separate server is necessary if the isolated diff is reviewed before integration and screenshots run against root.

## Status

Done; integrated after exact baseline hash checks. Light contrast 5.09:1; dark contrast 6.52:1. Actual desktop/mobile screenshots at 1440/390/320px in both themes show one red phrase with no horizontal overflow. HTML color explanation updated and its red dark-preview toggle verified. TypeScript, targeted ESLint and whitespace checks passed.

The original 11 intro cases passed before the one-property wrapping polish. During verification, the test file gained two hydration cases from concurrent workspace work (not modified by this task). Final expanded runs each passed 12/13: one reported a hydration ID mismatch in normal motion; the rerun passed that case but failed the reduced-motion hydration case's hover-open assertion. All 11 original interaction/layout cases passed after the final CSS change in both runs. This task does not claim a clean expanded suite or modify those concurrent tests. Port3000 remains running; no temporary server was started.
