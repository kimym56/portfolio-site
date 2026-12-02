# 035 — Separate the paper toggle's icon layers on hover

- **Commit:** `5a4d6d2` plus the current working tree, including the `ProjectPapers` rename.
- **Status:** Implemented; motion-reviewed and verified on 2026-11-06. Integrated into the current working tree without a commit.
- **Severity:** LOW; selected polish, no corrective defect.
- **Category:** Missed opportunities / physicality and cohesion.
- **Estimated scope:** Two files: existing paper CSS and focused browser tests; approximately 25 CSS lines plus replacement of the existing hover assertions.
- **Dependency:** Existing 033 press/icon feedback and 034 hover behavior. This replaces only 034's face lift.

## Problem

The fixed bottom-right paper-layout button currently raises its painted face by 1px on hover. This is valid feedback, but separating the two strokes of its stacking icon can connect the feedback more closely to the paper metaphor. This is a selected visual experiment, not a claim that the existing animation is broken or that the proposal already feels better.

Purpose: acknowledge pointer hover by briefly opening the icon's two layers. The portfolio is a quiet editorial site, and this is an occasional visitor interaction. Keep one short, reversible gesture without bounce, looping, stagger, or movement of the real papers.

## Where

Repository root: `/Users/yongminkim/Development/Career/Portfolio/site`.

| File | Current lines | Ownership |
| --- | --- | --- |
| `components/project-papers.tsx` | 14–48 | Portal, stationary button, layout semantics, overlaid Lucide icons; read only |
| `components/project-papers.module.css` | 187–238 | Fixed position, 44px hit area, painted face and icon visibility |
| `components/project-papers.module.css` | 290–321 | Hover, motion gates, press, icon crossfade and paper movement |
| `tests/e2e/project-paper-tab.spec.ts` | 3–91 | Current hover/reversal and press/release checks to adapt |

The former `components/project-behind-story.tsx` and CSS file are deleted in the current working tree. Use `project-papers` and preserve that migration. Historical plans and screenshots may still reference the old paths or a removed 1.02 hover scale; neither is the current baseline.

### Current code

`components/project-papers.tsx:41`:

```tsx
<span className={styles.tabFace} aria-hidden="true">
  <Layers2 className={styles.iconLayer} size={20} strokeWidth={1.5} />
  <Columns2 className={styles.iconSplit} size={20} strokeWidth={1.5} />
</span>
```

`components/project-papers.module.css:235`:

```css
.tabFace > svg { grid-area: 1 / 1; }
.iconSplit { opacity: 0; }
.paperRail[data-story-layout="layered"] .iconLayer { opacity: 0; }
.paperRail[data-story-layout="layered"] .iconSplit { opacity: 1; }
```

`components/project-papers.module.css:294`:

```css
@media (prefers-reduced-motion: no-preference) {
  .paperRail[data-layout-animate="true"] .tabFace > svg {
    transition: opacity 160ms ease;
  }
  @media (hover: hover) and (pointer: fine) {
    .paperRail[data-reduced-motion="false"] .paperTab:not(:focus-visible) .tabFace {
      transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1),
        background-color 150ms ease, border-color 150ms ease;
    }
    .paperRail[data-reduced-motion="false"] .paperTab:hover:not(:active):not(:focus-visible) .tabFace {
      transform: translateY(-1px);
    }
    .paperRail[data-reduced-motion="false"] .paperTab:active:not(:focus-visible) .tabFace {
      transform: scale(0.97);
      transition-duration: 100ms;
      transition-timing-function: cubic-bezier(0.25, 0.46, 0.45, 0.94);
    }
  }
  /* Existing 600ms paper transitions follow; leave them unchanged. */
}
```

## Target

1. Remove only the rule translating `.tabFace` by -1px on hover. Preserve its existing transition and 0.97 press state. The face remains stationary while hovering, still compresses on pointer press, and returns to `none` on release.
2. Reuse `Layers2` unchanged. Its installed implementation, `node_modules/lucide-react/dist/esm/icons/layers-2.js`, contains exactly two direct `path` children: the upper complete sheet and the lower sheet edge. Scope selectors to `.iconLayer`; never select all SVG paths in the control. Do not edit the package, copy its paths, or replace the icon with a new illustration.
3. Add the following inside the existing nested normal-motion / fine-pointer gate, after the retained face/press rules:

```css
.paperRail[data-reduced-motion="false"] .paperTab:not(:focus-visible) .iconLayer > path {
  transition: transform 150ms cubic-bezier(0.23, 1, 0.32, 1);
}
.paperRail[data-reduced-motion="false"][data-story-layout="split"]
  .paperTab:hover:not(:active):not(:focus-visible) .iconLayer > path:first-of-type {
  transform: translateY(-1px);
}
.paperRail[data-reduced-motion="false"][data-story-layout="split"]
  .paperTab:hover:not(:active):not(:focus-visible) .iconLayer > path:last-of-type {
  transform: translateY(1px);
}
```

The translations are 1 SVG user unit each (approximately 0.83 screen CSS pixels at the existing 20px size and 24-unit viewBox). This is the proposed approximately 1px separation per layer. No horizontal movement, rotation, scale, or animated stroke geometry.

4. At rest both path transforms are `none`. Pointer leave retargets them to rest over the same 150ms. This is a brief hover release, not a panel dismissal; use one duration in both directions for continuity.
5. Pointer-down removes the layer separation while the face compresses. Clicking to layered view retains the existing 160ms opacity crossfade to `Columns2`. `Columns2` has no new movement; its existing fill feedback remains available. Returning to split view while hovered may reopen the newly visible `Layers2` paths using the same CSS rules.
6. Hover feedback must work on initial render with `data-layout-animate="false"`. That attribute owns click crossfades/paper travel, not hover eligibility. Do not gate the new path transition on it.
7. Under OS reduced motion, explicit `data-reduced-motion="true"`, coarse pointers, or `:focus-visible`, the new transforms and transitions do not apply. Retain current fill/selected/focus feedback, keyboard immediacy and mobile absence. Changing the OS or prop preference while hovered must return the paths immediately to rest.

**Why these values:** 150ms is the audit catalog's hover budget and the control's existing duration. `cubic-bezier(0.23, 1, 0.32, 1)` is the catalog's ease-out-quint and already belongs to this control. Approximately 1px per path keeps a 20px icon legible without expanding the button face. CSS transitions reverse from their current value without an animation controller.

## Conventions to follow

- Use the current CSS module and its media/data-attribute gates. There is no shared token to add for this local treatment.
- `components/theme-toggle.module.css` is the repo exemplar for child-owned hover motion with a stationary button and reduced-motion/fine-pointer gates. Copy the ownership principle, not its independent timing or press scale.
- Preserve the existing `PaperLayoutToggle` API, portal, accessible names, `aria-pressed`, `aria-controls`, 44×44px hitbox, and icon opacity ownership.
- Selecting the existing icon's two direct paths avoids custom markup. Verification must confirm the two-path structure so a future icon update cannot silently turn this into whole-icon movement.

## Steps

1. Re-read the current owner and focused tests. Preserve all unrelated dirty changes, including the ongoing ProjectPapers/content migration. Match excerpts rather than blindly applying old line numbers.
2. In `tests/e2e/project-paper-tab.spec.ts`, adapt the first hover/reversal case to inspect `svg.lucide-layers-2 > path`. Assert two paths, upper/lower local transform Y values of -1/+1, stationary face and exact unchanged button bounds. Update the press case's post-release expectation from face Y=-1 to face transform `none`.
3. Apply only the CSS target above in `components/project-papers.module.css`.
4. Reuse the existing controlled `CSSTransition` pause/seek approach for reversal, targeting the two paths instead of the face. At 50ms, values must lie strictly between rest and their endpoints. Leave and seek the reverse transition to time zero: it must begin at the captured values, then settle to `none`. Read animations from the path elements, not the SVG's opacity animation.
5. Extend those focused checks to cover hover → press → release → leave, click to layered view, return to split view, keyboard focus/activation, OS reduced motion and runtime preference changes. Verify the explicit reduced-motion prop through the existing component's browser fixture or a narrowly scoped DOM gate check; do not build a new fixture system for this CSS change.
6. Run the focused verification below, record the actual result, and inspect the final diff. Leave unrelated files untouched.

## Out of scope

- No TSX/API changes, custom SVG, new dependency, React state, event listener, timer, spring, keyframe loop, or `will-change`.
- No movement of the annotation/arrow, real papers, rail, or outer button during hover; do not restore scroll follow.
- No retiming of 100ms press, 150ms release, 160ms icon crossfade, or 600ms paper/header transitions.
- No layout, typography, icon size/stroke, shadow animation, blur, mobile behavior, or content changes.
- No installs, production builds, formatting unrelated files, commits, or restoration of deleted historical components.

## Verification

Execution results are recorded below; the original checklist remains the implementation specification.

**Static and focused regression checks**

- [ ] `npx tsc --noEmit`
- [ ] `npx eslint tests/e2e/project-paper-tab.spec.ts`
- [ ] `npx vitest run tests/unit/components/project-papers.test.tsx`
- [ ] With the existing local server available: `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000 npx playwright test tests/e2e/project-paper-tab.spec.ts --project=chromium --workers=1`. If port 3000 is unavailable, use the repo's existing Playwright web-server configuration; do not stop someone else's server.
- [ ] `git diff --check -- components/project-papers.module.css tests/e2e/project-paper-tab.spec.ts`

**Behavior**

- [ ] Initial split view, before any click: the visible Layers2 paths separate and reverse; the face and 44×44px hitbox stay fixed.
- [ ] Rapid enter/leave and direction reversals continue from current values without jumps or restarts.
- [ ] Press still compresses only the inner face to 0.97; release restores it to `none`. Icon crossfade remains 160ms for pointer clicks and immediate for keyboard/reduced-motion changes.
- [ ] Layered view shows the original Columns2 icon without new movement. Both view states keep their original accessible labels and focus behavior.
- [ ] OS and explicit reduced-motion gates, coarse pointer, keyboard focus, and runtime motion-preference changes leave the new paths stationary. Hover fill and selected/focus indications remain usable.
- [ ] Existing desktop geometry and mobile-absence assertions still pass. Do not weaken those checks to accommodate the new effect.

**Feel**

- [ ] Record native hover/leave, press and rapid reversal at 1440×900 in light and dark themes; scrub the real transitions frame by frame. The icon should gently open once and settle without bounce, flicker, clipping, or apparent line-weight change.
- [ ] Compare with `plans/paper-toggle-hover-audit-evidence/current-hover.png`, the prior live-hover screenshot. The new gesture should read as two paper layers, with the face still visually anchored.
- [ ] Check a touch device for absence of sticky hover if available. Emulation is not physical-device proof; record any untested device/browser limits.
- [ ] Reassess the small separation at normal viewing size. If it reads as a distorted icon rather than layers opening, report that outcome rather than adding larger movement or other effects outside this plan.

## Notes

All eight audit categories were considered for this focused surface. The current hover has no corrective findings: timing, stable hit area, CSS interruptibility, motion/device gates, press feedback and local ownership already fit. This selected addition still requires visual comparison; code inspection cannot establish its subjective advantage.

## Execution and review — 2026-11-06

Implemented the specified CSS rules in `components/project-papers.module.css` and adapted `tests/e2e/project-paper-tab.spec.ts`. No TSX, dependency, controller, annotation, icon geometry, or paper-timing changes. An isolated executor worked from a snapshot of the current dirty tree; integration applied only the reviewed patch and preserved a concurrent unrelated `.perspectiveLabel` removal.

| Before | After | Why |
| --- | --- | --- |
| Hover translated the painted face by -1px | Face stays stationary; Layers2 paths translate by -1/+1 SVG unit | Makes hover feedback echo the two paper layers |
| Hover reversal coverage targeted the face | Coverage targets both actual path transitions at an intermediate frame | Proves the new movement reverses from its current value |
| Press returned to the lifted face pose | Press still compresses to 0.97; release returns the face to `none` | Keeps press feedback separate from icon hover |

**Verdict: Approve.** No outstanding motion findings within this scope. [Inspected frames and full review](035-icon-hover-evidence/README.md).

Proof:

- Before the production change, the new browser regression failed with path offsets `[0, 0]` instead of `[-1, 1]`.
- All six focused Chromium cases passed in isolation and again against the integrated root server: initial hover, controlled 50ms reversal, fixed face/hitbox, press/release, split/layered return, crossfade, keyboard, OS/runtime/explicit reduced motion, both desktop widths and coarse-pointer tap behavior. Final root run: 6 passed in 9.2s.
- The existing 390px mobile paper case passed in isolation. Both current component unit cases passed in isolation and root; final root TypeScript, focused ESLint and whitespace checks passed.
- Native Ego frames at its actual 1920×910 viewport show offsets `0 → ±0.876898 → ±1` at 0/50/150ms, with face transform `none` and unchanged 44×44px bounds. Light/dark endpoints were inspected without clipping or stroke distortion. Automated desktop cases used 1000px and 1440px widths.
- A final native check of the integrated port-3000 app confirmed face `none`, path offsets `[-1, 1]`, 44×44px bounds, and return to rest on leave. Browser task space closed; the user's root server remains running.

The isolated server was stopped. No installs, production builds or commits were performed. Physical touch, other browser engines and sustained frame-rate performance were not tested; desktop touch emulation is not physical-device proof.
