# 027 — Crossfade the paper coating during overlap

- **Commit:** 78fdbe7
- **Severity:** MEDIUM
- **Category:** Cohesion, hierarchy & spatial consistency
- **Estimated scope:** 2 source files, approximately 30 lines, plus focused browser verification
- **Status:** Implemented inline; verified 2026-11-01

## Recon and audit scope

Next.js 16 / React 19; existing Framer Motion 12 layout projection plus CSS transitions and reveal keyframes. This focused audit covers project paper overlap, its header layout and story disclosure, not unrelated portfolio pages. Personality: restrained editorial paper. Frequency: occasional pointer toggles, instant keyboard toggles. Existing user-approved convention: 600ms `cubic-bezier(0.645, 0.045, 0.355, 1)`, position-only projection, equal-height sheets and no vertical drift. Respect those decisions.

All eight categories were applied to these surfaces. Purpose/frequency, chosen easing/duration, origin/no scaling and reversal behavior are appropriate. Performance: do not animate blur, width or height. Accessibility: preserve reduced-motion and keyboard gates and the inert covered sheet. Cohesion has the single finding below. No additional motion opportunities are recommended. The existing 260ms story entrance remains separate because it represents disclosure, not view switching.

## Problem and evidence

`components/project-behind-story.module.css:70–78` currently changes the foreground material in the same render that starts the 600ms position transition. The sheet becomes translucent at its old split position instead of settling into the stack as one coordinated change.

```css
.story { background: var(--paper); }
@supports (backdrop-filter: blur(1px)) {
  .note[data-story-layout="layered"] .story {
    background: var(--vellum);
    backdrop-filter: blur(1.25px);
  }
}
```

The geometry uses `layout="position"` and 0.6 seconds in `components/project-behind-story.tsx:46–57`. These lines were re-read during the audit. Preserve them.

## Target and conventions

Use a static vellum background and static 1.25px backdrop blur behind an opaque paper coating (`.story::after`, absolute inset 0, z-index -1, pointer-events none). Give the story its own isolated stacking context. The coating uses `background: var(--paper)` and opacity 1 in split, 0 in layered. Transition only its opacity over 600ms with `cubic-bezier(0.645, 0.045, 0.355, 1)`, matching the deliberate layout transition already used by `components/project-detail.tsx`.

Expose `data-layout-animate={animateLayout && !shouldReduceMotion}` on the note root, separate from the disclosure's `data-animate`. Apply the coating transition only under `prefers-reduced-motion: no-preference` and `data-layout-animate="true"`. Keyboard and reduced-motion toggles remain immediate. Retain opaque fallback when backdrop filtering is unsupported and suppress grain/coating pseudo-elements in forced colors. Retain the more opaque readable vellum after revealing text.

## Steps

1. Add the note's layout-motion data attribute using its existing pointer/reduced-motion inputs.
2. Add the noninteractive opaque coating and move material switching from background replacement to coating opacity.
3. Keep the backdrop filter static and never animate it.
4. Verify the coating has intermediate opacity during both view changes and retargets when reversed.
5. Run the existing project story suite, focused unit tests, TypeScript and targeted lint.

## Scope boundaries

No new dependency, timing system, bounce, rotation, paper lift, text scaling or content remount. Preserve the 600ms movement, equal paper height, 40rem centered layered width, top anchor, MOSU material palette, mosaic, media comparisons and lightbox. User-requested title-link and disclosure-label edits are a separate UI correction and must preserve focus on the persistent disclosure button.

## Verification and feel check

- Sample the coating at roughly 300ms: opacity must be strictly between 0 and 1. At rest it must match the selected mode.
- Rapidly reverse while moving: coating continues from its current opacity instead of restarting. Final state is correct.
- Keyboard and reduced-motion modes have no coating travel or delayed transition.
- Confirm both papers retain equal height, share their top position and remain horizontally centered when layered.
- Record/inspect intermediate frames at normal playback and scrub them; the material should emerge as the papers approach each other, without a new frosted-glass flash.
- Inspect desktop/mobile light/dark; physical-device feel testing remains a manual follow-up, not a claimed check.

## Execution result — 2026-11-01

Implemented the coating crossfade with native CSS opacity transitions and preserved the 600ms position-only sheet motion. The toggle handler also reads the current native reduced-motion preference at input time so a runtime preference change is honored. Keyboard toggles remain immediate.

The accompanying UI correction places each project domain beside its title and moves the same persistent reveal/hide button into the top-left label position while revealed. Focus is retained; the original label is replaced rather than duplicated.

Verified 29 focused unit tests and 18 browser cases, including coating interpolation and reversal, runtime reduced motion, equal paper geometry, keyboard focus, lightbox use and header control targets at desktop/mobile/200% reflow. TypeScript, targeted lint and whitespace checks passed. Checked all four project links at 1440px and 390px in both themes with no horizontal overflow. Recorded the transition at `/tmp/project-overlap-recording/97436f01c66e0a272e3c63fea1ba73d3.webm` and inspected extracted intermediate frames at 2.3s, 2.5s and 2.7s. Physical-device testing remains unperformed.
