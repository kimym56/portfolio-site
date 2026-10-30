# Detail Reveal Reliability Implementation Plan

> **For agentic workers:** Use superpowers:executing-plans to implement this plan task by task. Steps use checkbox syntax for tracking.

**Goal:** Keep every project detail row readable when reveal enhancement is unavailable, and reveal tall rows at their first viewport intersection.

**Architecture:** Keep the existing keyed, once-per-row React visibility tracker in `ProjectDetail`. Arm its CSS hiding rules with a panel data attribute only after the row observer has been installed successfully; use a zero-ratio intersection trigger. The comparison-video observer remains a separate owner of playback.

**Tech Stack:** Next.js 16, React 19, TypeScript, CSS Modules, native IntersectionObserver, Vitest/Testing Library, Playwright.

**Spec:** [Animation audit](animation-audit-ko-en.md), recommended improvement 1. Read this plan and the audit together; the current-source recheck below supersedes old line numbers.

- **Base commit:** `c0f5058`, plus the working tree inspected on 2026-10-05. Existing uncommitted hero work is outside this plan.
- **Severity / Category:** HIGH / Content visibility and accessibility.
- **Status:** Done; task and integration reviews approved, focused unit and Chromium checks passed.

## Global constraints

- Preserve the approved detail reveal language: 600ms, `ease`, 10px vertical travel, media delayed 120ms behind copy.
- Preserve the existing alternating layout, captions, semantic structure, first-open header stagger, image lightbox behavior, and video playback policy.
- Reduced-motion users receive fully visible rows with no stagger animation.
- Use the installed tools; add no dependency and no reusable observer service.
- Do not change hero timing. The audit's 900ms hero preservation note is stale; the current portrait dissolve is 280ms.

## Rechecked problem and ownership

`components/project-detail.tsx:99–166` returns early when `IntersectionObserver` is absent, but both row render branches at `579–584` and `603–608` still emit `data-row-visibility="hidden"`. CSS at `components/project-detail.module.css:336–351` hides their copy and media in normal-motion mode. Server HTML has the same hidden marker, so a failed enhancement can hide meaningful content.

The callback at line 119 also requires `intersectionRatio >= 0.35`. A row taller than the available observer root height divided by 0.35 cannot reach that ratio, even while the user scrolls through it. This is a geometry-dependent failure; it does not require a currently stored project to be unusually tall.

Current code:

```tsx
if (shouldReduceMotion || typeof IntersectionObserver === "undefined") {
  return;
}
// Row observer only:
if (!rowIndex || !(entry.isIntersecting && entry.intersectionRatio >= 0.35)) {
  continue;
}
// Options:
rootMargin: "0px 0px -12% 0px",
threshold: [0, 0.2, 0.35, 0.5, 0.75, 1],
```

## Task 1: Make the observer an optional enhancement

**Files:**

- Modify: `components/project-detail.tsx`, row-reveal effect only.
- Modify: `components/project-detail.module.css`, row-reveal selectors and keyboard visibility override.
- Modify: `tests/unit/components/project-detail.test.tsx`, existing observer mock and reveal tests.
- Modify: `tests/unit/style/project-motion-consistency.test.ts`, existing reveal selectors only.
- Create: `tests/e2e/project-detail-reveal.spec.ts`, browser visibility regressions.

**Interfaces:** Preserve `ProjectDetailProps`, `rowRevealKey`, row indexes, and `data-row-visibility="hidden" | "visible"`. Add a DOM-owned `data-row-reveal="enabled"` marker on the existing article, set exclusively by the observer effect. Do not render that marker as a React prop. An absent marker means readable static content, including SSR, absent browser APIs, and cleanup.

- [x] Extend the existing mock constructor to retain `IntersectionObserverInit`; extend `trigger` to accept `isIntersecting = intersectionRatio > 0`. Add a unit case that triggers a row with ratio `0.001` and expects `data-row-visibility="visible"` plus `unobserve(row)`. Assert options are `{ rootMargin: "0px", threshold: 0 }`. Keep the existing 0.7-ratio regression.
- [x] Add fallback cases by stubbing `IntersectionObserver` to `undefined`, then to a constructor that throws. Rendering must not throw and the panel must lack `data-row-reveal`. Add a reduced-motion case with `shouldReduceMotion` set: zero observers and visible row markers. Add cleanup and prop-change checks: unmount disconnects, and rerendering a different project never inherits the earlier project's revealed indexes. Retain the comparison-video test, which must still construct its own observer.
- [x] Run `npx vitest run tests/unit/components/project-detail.test.tsx` and confirm the new small-intersection and enabled-marker assertions fail before implementation. The mock verifies logic, not computed CSS visibility.
- [x] Replace only the row effect with this complete implementation. Observer setup failures leave the content static; stale deliveries after cleanup are ignored. Preserve the separate playback effect.

```tsx
useEffect(() => {
  const panel = panelRef.current;
  if (!panel) return;
  delete panel.dataset.rowReveal;
  if (shouldReduceMotion || typeof IntersectionObserver === "undefined") return;

  const detailRows = Array.from(
    panel.querySelectorAll<HTMLElement>("[data-detail-row-index]"),
  );
  if (detailRows.length === 0) return;

  let observer: IntersectionObserver | undefined;
  let disposed = false;
  try {
    observer = new IntersectionObserver((entries) => {
      if (disposed) return;
      const visibleIndexes: number[] = [];
      for (const entry of entries) {
        const rowIndex = entry.target.getAttribute("data-detail-row-index");
        if (rowIndex === null || !entry.isIntersecting) continue;
        visibleIndexes.push(Number(rowIndex));
        observer?.unobserve(entry.target);
      }
      if (visibleIndexes.length === 0) return;
      setRevealedRows((current) => {
        let changed = false;
        const next = current.key === rowRevealKey ? { ...current.visible } : {};
        for (const index of visibleIndexes) {
          if (!next[index]) {
            next[index] = true;
            changed = true;
          }
        }
        if (!changed && current.key === rowRevealKey) return current;
        return { key: rowRevealKey, visible: next };
      });
    }, { rootMargin: "0px", threshold: 0 });
    for (const row of detailRows) observer.observe(row);
    panel.dataset.rowReveal = "enabled";
  } catch {
    disposed = true;
    observer?.disconnect();
    delete panel.dataset.rowReveal;
    return;
  }
  return () => {
    disposed = true;
    observer?.disconnect();
    delete panel.dataset.rowReveal;
  };
}, [detailSectionCount, mediaCount, project.id, rowRevealKey, shouldReduceMotion]);
```

DOM ownership of one enhancement marker avoids another React state variable and an effect-driven state update merely to report API availability. The absent-API unit fixture should use `projectWithMedia`, whose videos are not comparisons: this isolates the row fallback from the unrelated comparison observer. Use the same fixture when testing constructor failure.

- [x] Qualify all three normal-motion reveal rules with the marker. Static/default CSS must have no hidden opacity or transform. Preserve the original keyframes and timing exactly:

```css
@media (prefers-reduced-motion: no-preference) {
  .panel[data-row-reveal="enabled"] .detailRow[data-row-visibility="hidden"] .detailCopy,
  .panel[data-row-reveal="enabled"] .detailRow[data-row-visibility="hidden"] .mediaCard {
    opacity: 0;
    transform: translateY(0.625rem);
  }

  .panel[data-row-reveal="enabled"] .detailRow[data-row-visibility="visible"] .detailCopy,
  .panel[data-row-reveal="enabled"] .detailRow[data-row-visibility="visible"] .mediaCard {
    animation: projectDetailRowReveal 600ms ease both;
  }

  .panel[data-row-reveal="enabled"] .detailRow[data-row-visibility="visible"] .mediaCard {
    animation-delay: 120ms;
  }

  /* Keyboard access must not land on invisible controls in pending rows. */
  .panel[data-row-reveal="enabled"] .detailRow:focus-within .detailCopy,
  .panel[data-row-reveal="enabled"] .detailRow:focus-within .mediaCard {
    animation: none;
    opacity: 1;
    transform: none;
  }
}
```

- [x] Update the existing style test patterns to require the `.panel[data-row-reveal="enabled"]` prefix for hiding and animation. Keep its exact timing, delay, keyframe, and reduced-motion assertions. Follow the existing data-attribute convention in `components/project-grid.tsx`; keep the new marker owned by the effect because it describes a browser capability, not project data.
- [x] Add two Playwright cases using `/projects` and the Sellpath button. For absent-observer fallback, call `page.addInitScript(() => { Object.defineProperty(window, "IntersectionObserver", { value: undefined, configurable: true }); })` before navigation, open Sellpath, and scroll each row into view. After the existing parent entrance completes, assert copy and media have computed `opacity: "1"` and `transform: "none"`, and the panel has no enabled marker.
- [x] For the tall-row browser case, set viewport to 390×600 and install a real observer subclass before navigation. Its `observe(target)` should set `minHeight = "3000px"` when `target.matches('[data-detail-row-index]')`, then call `super.observe(target)`. Open Sellpath, use `scrollIntoViewIfNeeded()` on a row, and expect its marker to become visible even though its intersection ratio cannot reach 0.35. After the animation, expect its copy opacity to reach 1. Do not add a fixture project to production data.
- [x] Run `npx vitest run tests/unit/components/project-detail.test.tsx tests/unit/style/project-motion-consistency.test.ts`, then `npx playwright test tests/e2e/project-detail-reveal.spec.ts tests/e2e/projects-filter.spec.ts --project=chromium`. Run targeted ESLint on changed source/test files. Confirm all newly added cases pass.
- [x] Review only this task's diff and commit its named files if executing with commits. Do not stage other working-tree changes.

## Behavior and feel checks

### Concrete unit regression

Add this inside the existing `ProjectDetail` describe block after extending its mock constructor with `options?: IntersectionObserverInit` and assigning `this.options = options`. The existing imports and fixture supply everything else.

```tsx
it("reveals tall rows at their first small intersection", async () => {
  render(
    <ProjectDetail project={projectWithMedia} backLabel="Back to work projects"
      visitLabel="Visit project" onBack={vi.fn()} />,
  );
  const panel = screen.getByTestId("project-detail-panel");
  const row = screen.getAllByTestId("project-detail-row")[0];
  expect(panel).toHaveAttribute("data-row-reveal", "enabled");
  expect(mockIntersectionObservers[0].options).toEqual({
    rootMargin: "0px", threshold: 0,
  });
  mockIntersectionObservers[0].trigger(row, 0.001);
  await waitFor(() => expect(row).toHaveAttribute("data-row-visibility", "visible"));
  expect(mockIntersectionObservers[0].unobserve).toHaveBeenCalledWith(row);
});

it("leaves the row enhancement unarmed without IntersectionObserver", () => {
  vi.stubGlobal("IntersectionObserver", undefined);
  render(
    <ProjectDetail project={projectWithMedia} backLabel="Back to work projects"
      visitLabel="Visit project" onBack={vi.fn()} />,
  );
  expect(screen.getByTestId("project-detail-panel"))
    .not.toHaveAttribute("data-row-reveal");
});
```

- [ ] With normal motion at 1440px and 390px widths, scroll through text-only and image rows. Copy enters over 600ms, media begins 120ms later, and a row does not replay when scrolling back.
- [ ] Toggle reduced motion while detail is open: all rows remain readable. Return to normal motion and verify already revealed rows do not become hidden again.
- [ ] Tab to an image trigger in a pending row: its content becomes visible immediately. Confirm no invisible focused target remains.
- [ ] Disable JavaScript and inspect the server response or a directly rendered `ProjectDetail` with styles: the component's default row CSS is readable. The in-page detail navigation itself requires JavaScript; this plan does not add no-JavaScript navigation.
- [ ] Record the first detail open and scrub it. Confirm arming the enhancement does not cause a visible flash before the established parent entrance. This behavior requires a browser feel check; source inspection cannot prove paint ordering.

## Out of scope

Comparison playback thresholds, video controls/posters, lightbox entrance/exit animation, general reveal architecture, hero files, and unrelated failing tests.

## Verification status

Source paths and selectors were re-read on 2026-10-05 before drafting. Implementation subsequently passed 19 focused unit checks, seven Chromium cases, and targeted ESLint. A first-open recording and paint samples showed no arming flash in the sampled Chromium run; a JavaScript-disabled static-detail check confirmed readable CSS fallback.

Two implementation refinements supersede the original example above: a persistent row focus marker prevents animation replay on blur, and a native reduced-motion listener finishes decorative reveals for the current row key. A ref remembers a key that completed or skipped reveals under reduced motion, so restoring normal motion cannot briefly hide the content. A different project key can initialize normally. Both refinements passed task review with regression evidence.

The existing project-filter static-on-reopen browser assertion and TypeScript errors in unrelated browser-test files remain outside this task. No commit or staging was performed; changes are in the current workspace.
