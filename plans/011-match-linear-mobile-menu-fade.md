# 011 — Match Linear's mobile menu content fade

- **Commit:** c0f5058 plus the existing uncommitted mobile navigation work
- **Severity:** MEDIUM
- **Category:** Cohesion, hierarchy & spatial consistency; interruptibility
- **Estimated scope:** Header component, its CSS module, focused browser test

## Problem

The current menu fades the complete native dialog, including its duplicated header, using a steep 180ms ease-out curve. This makes the header flash and the actual menu entrance almost imperceptible. The requested reference is Linear's live mobile menu, inspected at 390×844 on 2026-10-22: `.TZTsQG_mobileMenuContent` fades opacity 0→1 over 180ms with CSS `ease` (cubic-bezier(0.25, 0.1, 0.25, 1)); its computed transform is `none`. It does not slide down. The live reference is evidence and takes precedence over generic advice to add a transform to entrances.

## Where

| File | Lines at planning | What's there |
| --- | --- | --- |
| `components/site-header.module.css` | 195–204 | Whole-dialog 180ms keyframe fade with cubic-bezier(0.16, 1, 0.3, 1) |
| `components/site-header.tsx` | 194–220 | Conditional mobile top row, navigation and controls inside native dialog |
| `components/site-header.tsx` | 44–60 | showModal/close effect, desktop media-query cleanup |

### Current code

```css
@media (prefers-reduced-motion: no-preference) {
  .mobileMenu[open] {
    animation: mobileMenuEnter 180ms cubic-bezier(0.16, 1, 0.3, 1);
  }
}
@keyframes mobileMenuEnter {
  from { opacity: 0; }
  to { opacity: 1; }
}
```

## Target

Keep the fullscreen surface and mobileTop fully opaque at all times. Wrap only mobileNav and mobileControls in a flex column `.mobileBody` which fills the remaining dialog height. Fade this body from opacity 0 to 1 over **180ms ease**, with **no delay, no transform, no item stagger**. Use CSS transitions with `@starting-style`, rather than a restartable keyframe, if browser verification confirms native showModal and conditional mounting trigger it correctly. Native WAAPI on that one wrapper is a fallback only if the CSS path fails in the actual browser. No new dependencies.

The exact duration and curve come from the inspected Linear reference; the audit catalog explicitly uses `ease` for opacity. Under reduced motion keep the same opacity-only transition: nothing travels or scales. Keep header/icon layout stable. Opening is the requested scope; preserve immediate close behavior rather than adding a delayed exit state machine.

Suggested structure and styles:

```css
.mobileBody {
  display: flex;
  flex: 1;
  flex-direction: column;
  opacity: 1;
  transition: opacity 180ms ease;
}
@starting-style {
  .mobileMenu[open] .mobileBody { opacity: 0; }
}
```

## Conventions to follow

- `components/theme-toggle.module.css` already uses local CSS opacity transitions and `ease`; follow that style rather than introducing global motion tokens for one effect.
- Preserve existing `.mobileControls { margin-top: auto; }` footer alignment and the shared header grid.
- Preserve native dialog semantics, automatic focus restoration, focus containment, Escape, scroll lock, route cookie handling, same-route close, and desktop resize close.

## Steps

1. Re-read current header and test; preserve all unrelated uncommitted work.
2. Extend `tests/e2e/mobile-navigation.spec.ts` with a deterministic animation check that fails against the current whole-dialog fade. On opening, inspect/pause the body's actual Animation via Web Animations API and scrub opacity at start/mid/end. Verify header remains opaque, dialog stays fullscreen, transform stays none. Check the same under reduced motion and repeated close/reopen. Do not rely on a screenshot taken after 180ms to prove animation exists.
3. Wrap navigation/controls only, replace whole-dialog keyframes with the content transition, keep immediate close and existing lifecycle.
4. Run focused browser tests, header unit/style tests, eslint and TypeScript. Review the exact diff for unnecessary changes.
5. Capture early/middle/settled frames, inspect them, and mark this plan's status in README after verification.

## Out of scope

- No desktop motion changes, hero changes, whole-site audit, new libraries, sliding sheet, full-screen translation, decorative link stagger, or close animation state machine.
- Do not discard any existing uncommitted changes.

## Verification

- `PLAYWRIGHT_BASE_URL=http://127.0.0.1:4101 npx playwright test tests/e2e/mobile-navigation.spec.ts --workers=1` (existing local server; otherwise start a dedicated server).
- `npx vitest run tests/unit/components/site-header.test.tsx tests/unit/style/header-width-alignment.test.ts tests/unit/style/header-and-footer-style-updates.test.ts`
- `npx eslint components/site-header.tsx tests/e2e/mobile-navigation.spec.ts`
- `npx tsc --noEmit` and `git diff --check`.
- Verify 320, 390, 768px mobile and 1440px desktop, Escape/close/link navigation/focus restoration, no page movement, and desktop resize cleanup.
- Pause and scrub actual transition at 0, 45, 90 and 180ms; header stays steady and menu content fades as one group. Compare reference behavior and local frames; motion must not be so steep it looks instant.
- Reduced motion: opacity still transitions, all transforms remain none.
- Rapidly close/reopen: no stale overlay, missing content, or pending animation from the previous dialog.
- Physical-device touch feel cannot be confirmed in headless Chromium; report that limit rather than claim it.

## Scoped audit result

Purpose/frequency: occasional portfolio navigation, fade gives state continuity. Easing: current curve is too front-loaded for the inspected reference. Origin: fullscreen fade needs no scaling origin. Interruptibility: use one native transition, remove keyframes. Performance: opacity only passes. Accessibility: native modal and >=48px controls pass; reduced-motion opacity remains meaningful. Cohesion: header must stay steady while body enters. Missed opportunities: none beyond the explicitly requested matching fade.
