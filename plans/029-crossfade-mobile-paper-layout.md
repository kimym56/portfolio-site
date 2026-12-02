# 029 — Crossfade the mobile paper layout locally

- **Commit:** f1d907a
- **Severity:** HIGH
- **Category:** Cohesion, hierarchy & spatial consistency
- **Estimated scope:** Existing project detail/story owners, their CSS, scoped global snapshot styles and browser checks
- **Status:** Ready; source unchanged by this audit
- **Dependency:** Implement 028 first; do not restore paper layout projection

## Problem and evidence

Below 1000px, Split View has two vertical grid rows and Layered View puts both sheets in row 1. `layout="position"` projects the story between those rows using the desktop 600ms transition. On a 390×1000 viewport the story travels 2176.25px vertically. At approximately 300ms it is still about 1021px below the overview. The document simultaneously collapses from 4889px to 2702px. This leaves the foreground away from the reading position for much of the interaction.

The evidence is in [the mobile recording and measurements](028-paper-transition-evidence/README.md). No physical-device or dropped-frame claim is made.

Re-read source: `components/project-behind-story.tsx:56–58` (position-only projection) and `components/project-behind-story.module.css:23–29,56–70,93–104` (stacked rows versus shared row; two-column rule starts at 1000px). Current click ownership is `components/project-detail.tsx:556–570`.

```tsx
setAnimateLayout(
  event.detail > 0 && !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
);
setSplitStory((current) => !current);
```

## Target

Desktop keeps plan 028's deliberate 600ms horizontal movement. At widths ≤999px, switch the real layout once and crossfade only the paper stage's old/new snapshots for **150ms**, using the browser's same-document View Transition API. This is an opacity-only handoff between different layouts, with no vertical flight or scaled snapshots. Keep the header and active toggle outside the named snapshot. Use an immediate switch for keyboard, reduced motion or browsers without the API.

This native primitive supplies snapshots without cloning React content, remounting videos or building a custom animation state machine. The local Chromium and installed TypeScript DOM definitions expose `document.startViewTransition`; other engines must retain the fallback.

## Exact implementation

### Stable mobile geometry

In the ≤999px branch of `project-behind-story.module.css`:

- Reserve 0.25rem padding on each inline side of the stage, with `box-sizing: border-box`.
- Set both real paper margins to 0 in **both** modes; keep the same paper padding and minimum-height rule in both.
- Split View retains two stacked, equal fractional rows; both paper transforms are `translateX(0)`.
- Layered View puts both papers in row 1; overview translates x by -0.25rem, story by +0.25rem. Both retain the same 335px content width in the recorded 343px stage and an 8px visual registration offset. No y transform and no transform transition apply below 1000px.
- Keep top anchors and the foreground's inert/background/readability policy. Do not bring back Motion layout projection on these elements.

### Existing input owner

Extend `ProjectDetail` rather than introducing a hook/service:

1. Import `flushSync` beside the existing `createPortal` import from react-dom.
2. Keep a `ViewTransition | null` ref for the active local transition and a boolean requested-mode ref initialized to true, matching the existing default Split View. All mode input goes through the existing toggle handler. Flip the requested-mode ref synchronously on every click. Apply the **latest requested ref value** in update callbacks so rapid clicks and pending callbacks cannot commit a stale mode.
3. Read pointer/keyboard intent, live `(prefers-reduced-motion: reduce)` and `(min-width: 1000px)` on each input. Desktop animation flag is true only for allowed pointer input at ≥1000px. Native mobile snapshots must run with `animateLayout=false`, preventing a second header/coating/layout animation.
4. Skip any previous owned ViewTransition before starting another. For allowed pointer input below 1000px with API support, set `data-project-paper-transition` on document.documentElement **before capture**. Call:

```tsx
const transition = document.startViewTransition(() => {
  flushSync(() => setSplitStory(requestedSplitRef.current));
});
```

5. Store the transition ref. Handle `ready` cancellation rejection. On `finished` success or failure, clear the ref and remove the document attribute **only if this transition is still the current owner**. The attribute must survive a replacement transition's lifetime.
6. For keyboard, reduced motion or unsupported API, update the real layout immediately. Do not wait for a prior transition's animation; skipped update callbacks must still read the latest requested ref value.
7. Register a change listener on `(min-width: 1000px)` that skips an active owned transition and clears its document attribute/ref without changing the requested mode. On project unmount, run the same cleanup and remove the media-query listener. Skipped update callbacks must still read the latest requested mode. Do not lock body scroll or disable the toggle.

### Snapshot scope and CSS

Add `data-paper-stage` to the existing stage div in `project-behind-story.tsx`. No new wrapper. Put these named-snapshot rules in `app/globals.css`, scoped by the temporary root attribute and ≤999px media query so names cannot be transformed by CSS Modules and other pages are unaffected:

```css
@media (max-width: 999px) {
  html[data-project-paper-transition] { view-transition-name: none; }
  html[data-project-paper-transition] [data-paper-stage] {
    view-transition-name: project-papers;
  }
  html[data-project-paper-transition]::view-transition { pointer-events: none; }
  html[data-project-paper-transition]::view-transition-group(project-papers) {
    animation: none;
  }
  html[data-project-paper-transition]::view-transition-image-pair(project-papers) {
    isolation: isolate;
  }
  html[data-project-paper-transition]::view-transition-old(project-papers) {
    height: auto;
    animation: projectPaperFadeOut 150ms ease-out both;
  }
  html[data-project-paper-transition]::view-transition-new(project-papers) {
    height: auto;
    animation: projectPaperFadeIn 150ms ease-out both;
  }
}
@keyframes projectPaperFadeOut { from { opacity: 1; } to { opacity: 0; } }
@keyframes projectPaperFadeIn { from { opacity: 0; } to { opacity: 1; } }
```

Do not animate the snapshot group's geometry. Keep snapshot height auto and the browser's normal snapshot crossfade blending; a screenshot of differently wrapped text must not be stretched. Since stage width is unchanged, old and new snapshots retain their natural aspect ratio. The 150ms value follows the audit's short feedback/crossfade range; the user's longer desktop travel remains 600ms.

## Conventions

`ProjectDetail` already owns view state, pointer gating and runtime reduced-motion checks; extend that owner. `project-behind-story.tsx` owns story disclosure and its persistent focus ref; leave those independent. Plan 027's material coating remains the desktop treatment. Native support is progressive enhancement, with no polyfill or new dependency.

## Steps and scope

1. Complete 028 and confirm paper Motion elements have been removed.
2. Make mobile paper width/print margins mode-invariant and preserve equal row heights.
3. Add the named stage attribute, scoped global opacity styles and the native input path.
4. Add cleanup and last-request-wins handling, then verify before expanding scope.
5. Update browser tests to assert local mobile opacity handoff and stable reading position, rather than a long projected flight.

Do not remount media/content, capture the header, animate y/scale, change the top-right button, change disclosure timing, restore long blur transitions, alter the desktop 600ms movement, or touch unrelated About work.

## Verification and feel check

- [ ] At 390px and 320px in both themes, the stage width and overview top remain stable; no paper has y translation in any frame.
- [ ] Snapshots change opacity over 150ms without size/position animation. Header/toggle remain live and visually stable.
- [ ] Old/new snapshots preserve text size. Record and scrub the change at quarter speed; the new layout should appear at the existing reading anchor.
- [ ] Reveal story, change views, hide it: content state, persistent disclosure focus, equal paper heights and lightbox access are preserved.
- [ ] Click rapidly through three toggles, then reverse with keyboard: final mode matches input parity; no stale callbacks, leaked document attribute or remaining overlay.
- [ ] Navigate Back/change projects mid-transition: no leaked snapshot or locked page.
- [ ] Initial/runtime reduced motion and keyboard take the immediate branch with no snapshot animation.
- [ ] Simulate unavailable startViewTransition and verify the immediate fallback without errors.
- [ ] Test viewport resizing across 1000px mid-transition; cancel any local snapshot during cleanup/re-evaluation and keep the selected mode.
- [ ] Run the existing focused unit/story/control tests, TypeScript and lint. Inspect once on real touch hardware if available; otherwise do not claim it.
