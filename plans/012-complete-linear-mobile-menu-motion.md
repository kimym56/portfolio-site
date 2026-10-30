# 012 — Complete Linear mobile menu surface and icon motion

- **Commit:** c0f5058 plus current uncommitted work
- **Severity:** MEDIUM
- **Category:** Cohesion / physicality
- **Scope:** site-header component/CSS and mobile navigation browser tests
- **Supersedes:** 011's incomplete reference interpretation; preserve its 180ms ease content transition.

## Verified diagnosis

The user rejected 011's result as different. A fresh live inspection of linear.app at 390×844 on 2026-10-22 included SVG animations (the earlier inspection incorrectly filtered to HTMLElement and missed these):

- Mobile content is fixed **below** its header (top65px), fills remaining viewport; background rgba(11,11,11,0.8), backdrop-filter blur(20px). The ENTIRE content surface including background fades opacity0→1 for180ms ease, rather than instantly replacing the underlying page and fading only links.
- The icon is SVG16×16, two rects x1 y7.5 width14 height1 rx0.5. Initially transform translateY(-3.5px) and translateY(3.5px); opens to rotate(45deg)/rotate(-45deg), transform-origin center,160ms cubic-bezier(0.25,0.46,0.45,0.94). No three-bar icon or discrete Menu/X swap.

Current source re-read: site-header.module.css:138–161 makes dialog/background and backdrop solid var(--bg); lines179–185 animate only mobileBody opacity. site-header.tsx:165–176 uses Lucide Menu in original header; lines200–209 render separate Lucide X in dialog. The existing native dialog lifecycle owns focus containment/restore and must stay.

## Target and implementation

1. Keep fullscreen native dialog, transparent background and transparent native ::backdrop. Remove dialog's outer padding and put the shared layout-padding onto mobileTop and mobileBody. Keep mobileTop steady at --shell-height with the logo left and 48px toggle right. Header top row may have var(--bg) background to preserve its contrast.
2. mobileBody fills the remaining viewport and owns the surface: background color-mix(in srgb, var(--bg) 80%, transparent), backdrop-filter blur(20px); keep opacity180ms ease + @starting-style opacity0. Apply horizontal padding and safe-area bottom padding inside mobileBody. This way page is visible beneath at t0 and the translucent blurred panel fades over it. Do NOT animate blur, layout, height, or translate the whole screen. Keep links/control positioning unchanged as far as this surface ownership permits.
3. Replace both Lucide menu/close icons with the same small two-rect SVG markup or one tiny local helper (not a new file/dependency). Exact16px SVG/viewBox16 dimensions and rect coordinates above; inherited currentColor. Both shapes use transform-origin:center (SVG view-box center, not individual fill-box center),160ms cubic-bezier(0.25,0.46,0.45,0.94) transition on transform only. Original header's icon state is menuOpen; dialog's close icon is open. @starting-style provides closed rect transforms on mounting the dialog icon, so its opening morph is actually visible. When dialog closes, the original header icon should transition from open state back to closed. No delayed close state machine unless real browser verification proves necessary.
4. Under prefers-reduced-motion:reduce, icon transforms take final state immediately (transition:none); surface keeps opacity fade. No movement in reduced-motion.
5. Preserve native focus, Escape, route cookies, link click, grid/dev/theme controls, desktop layout, scroll lock, same-route closure and resize cleanup.

## Conventions

Use local CSS module like theme-toggle.module.css. No new dependencies or animation system. Animation easing values above are inspected reference evidence; the160ms curve is the audit catalog's ease-out-quad. Existing180ms ease transition remains appropriate for opacity. Avoid global changes.

## Tests and feel verification

Extend tests/e2e/mobile-navigation.spec.ts BEFORE implementation; prove red against current source for missing icon morph and transparent surface.

- Scrub actual animations for surface0/45/90/180ms and SVG rect0/80/160ms. Verify surface includes background with alpha0.8 and blur20px, dialog/backdrop transparent, header remains opaque. A baseline screenshot versus t0 clipped below header should show the underlying page unchanged; settled frame should show the menu surface.
- Under no-preference, actual rect transforms progress from translated bars to diagonal X and both have160ms ease-out-quad. Under reduce icon has no transform animation but reaches X.
- Inspect screenshots at early/mid/settled with visible underlying page (contact or home) and compare with reference /tmp/linear-motion-start.png if still available. Make sure this is visibly more than a link-only fade.
- Repeated close/reopen and close-mid-fade must preserve input/focus and no stale overlay. Test original header reverse icon animation on close.
- Existing 320/390/768 mobile and1440 desktop navigation cases remain passing.
- Run PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/mobile-navigation.spec.ts --workers=1 (existing server), focused header/style unit tests, targeted ESLint, npx tsc --noEmit and git diff --check.
- Physical-device feel remains a limit if only Chromium emulation available; say so.

## Boundaries

Only header/CSS, focused browser test, and plans README status. Preserve all unrelated dirty work. Root advisor stays read-only on source; executor implements. No build/dependency/commit needed.

## Additional live reference evidence — closing

After opening Linear and clicking screen coordinate363,32 (the portal intercepts the header locator), document.getAnimations() reveals content opacity1→0 for180ms ease, and both rects rotate±45deg→translateY±3.5px for160ms ease-out-quad. Therefore extend scope to match **both** open and close. This evidence supersedes the immediate-close restriction above. Preserve native modal/focus/scroll lock through exit, then close it. Keep content mounted until exit completes; handle Escape through same close path, route/resize cleanup safely, no stale timeout after reopen/unmount. Prefer one local closing state and CSS transitions to unnecessary animation framework. A native CSS discrete exit is also acceptable if content remains mounted and browser support is verified. Test actual reverse opacity and icon intermediate frames, rapid open-close-open, reduced motion and keyboard/focus restoration. Do not delay navigation for180ms just to play an exit; navigation/desktop resize may close immediately.

## User steering — mobile controls alignment

Right-align the existing dev/grid/theme control group inside the mobile menu (mobileControls justify-content:flex-end). Preserve all desktop positions. Verify the theme button reaches the menu's right padding and dev/grid sit immediately before it. This is part of the current task alongside motion verification.
