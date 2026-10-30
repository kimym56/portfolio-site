# Project Behind Story Implementation Plan

> **Current interaction:** The user subsequently rejected the plain foldout and requested the original mosaic and separate view button. The [mosaic correction](../../../plans/behind-story-mosaic-correction.md) records the implemented replacement. This plan and its original execution record remain as history.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Execution completed inline at the user’s request; see the execution record below.

**Goal:** Give each current project a clearly labeled, accessible behind-story note that unfolds beneath its first detail text block with restrained vellum styling and motion.

**Architecture:** Store optional story content on `ProjectItem` and render one `ProjectBehindStory` inside the first detail row’s text column, in both existing rendering branches. Native `details` / `summary` owns disclosure state and keyboard behavior; a local React flag selects pointer-only entrance animation without duplicating the open state. CSS Modules own the material treatment and reduced-motion fallback.

**Tech Stack:** Existing Next.js 16.1.6, React 19.2.3, TypeScript, CSS Modules, Vitest/Testing Library, and Playwright Chromium. No new dependencies.

**Spec:** [Behind-story design research](../../../plans/behind-story-design-research.md). This is exploratory research rather than an approved implementation specification; the concrete decisions below select its recommended foldout direction for execution review. [Korean research translation](../../../plans/behind-story-design-research.ko.md).

## Global Constraints

These requirements are quoted directly from the research and apply to every task:

- “Keep the image visible and the original description readable.”
- “Start with one story per project.”
- “Render no empty invitation where no story exists.”
- “The story should be selectable text.”
- “Keep story state independent of media comparisons and image lightboxes.”
- “Changing projects should start the next project with its own closed note.”
- “Keyboard activation should be immediate, consistent with the existing keyboard reveal behavior.”
- “Hover is never required.”
- “Use a visible focus ring and a comfortable target of at least 44px in each dimension.”
- “Verify body text contrast of at least 4.5:1 against the actual composited background in both themes.”
- “Keep the existing row entrance animation on its current wrapper and the note animation on a separate inner element so they do not compete for the same transform.”
- “Do not include this in the initial version: the foldout already lets visitors read the original text and story together.” This refers to the optional “Read together” mode.

---

## Decisions and behavior to preserve

The current flow is `PROJECTS` → `ProjectFilter` → keyed `ProjectDetail` → text/media rows. `ProjectFilter` already resets the subtree by project ID, so a second project-switch reset mechanism is unnecessary. `ProjectDetail` has two render branches: projects with media and projects without it. Both need the same insertion immediately after `renderSectionBody(section)` when `index === 0`.

Desktop rows become equal-width columns at 860px. Text and media alternate sides; the note follows the text. On mobile it appears before the image. Desktop media geometry stays fixed while the row can grow; on mobile the image moves down. The existing row observer, 600ms entrance, media comparisons, and lightbox retain their current ownership.

Concrete choices for version one:

| Question | Decision |
| --- | --- |
| Disclosure primitive | Uncontrolled native `details`, with the native `open` attribute as the only source of open state. |
| Placement | Once per project, after the first detail section’s body, inside `.detailCopy`; support both rendering branches. |
| Project scope | Visible label includes the project title: `Behind the project · Mimesis`, avoiding confusion with its first individual study. |
| Content | Teaser plus three plain-text paragraphs: Constraint, Decision, Reflection. Draft wording below uses existing project descriptions; it does not assert unrecorded failures, metrics, or personal anecdotes. |
| Motion | Pointer/touch opening: 260ms, 8px upward settling, opacity, `cubic-bezier(0.25, 1, 0.5, 1)`. Keyboard and reduced motion: immediate. |
| Closing | Immediate native collapse. The research makes a closing fade conditional on a clean lifecycle; adding timers or controlled open state is not justified here. |
| Rapid activation | Close immediately cancels the entrance; a fresh open starts one fresh entrance. Never queue work or disable the summary. |
| Layout growth | Native document reflow happens immediately. No height tween in this version. Validate the actual visual result before considering one. |
| Surface | Theme-derived 94% surface color, thin rule, small radius, one quiet offset edge. No blur, grain, pixel mosaic, drag gesture, modal, or layout-mode switch in this version. |
| Focus | Remains on the summary. The same summary closes the note; there is no separate inner close button. |
| Reduced-motion updates | CSS media query disables animation immediately if the OS preference changes; also honor the existing `shouldReduceMotion` prop. |

### Workspace and content boundaries

The working tree already contains substantial unrelated changes, including the detail renderer and its tests. Before execution, record `git status --short` and the existing diffs of files to be edited. Follow `superpowers:using-git-worktrees` if isolation is needed; a clean checkout of HEAD alone would omit the current layout and behavior this plan relies on. Do not reset, stash, overwrite, or stage unrelated changes. Commit checkpoints below apply only to owned changes; in this shared dirty tree, leave them uncommitted if they cannot be isolated safely.

The four copy blocks in Task 1 are proposed drafts for this plan, not newly verified personal recollections. Implementers can build and verify the complete feature with these source-grounded drafts. Before public release, have the author review their wording; if a story is withheld, omit its optional field and therefore its invitation. Do not substitute the research’s open questions as finished stories. Do not describe every project as complete if any story is omitted.

## File map

| File | Responsibility |
| --- | --- |
| Modify `lib/projects.ts` | Export `ProjectBehindStoryContent`, add optional `ProjectItem.behindStory`, and add the four content drafts. |
| Create `components/project-behind-story.tsx` | Native disclosure markup, accessible project-specific name, and animation-input flag. |
| Create `components/project-behind-story.module.css` | Vellum surface, focus/hover states, native open-state presentation, pointer entrance, and reduced motion. |
| Modify `components/project-detail.tsx` | Insert the component once in either row-rendering branch. |
| Modify `components/project-detail.module.css` | Constrain implicit grid tracks so the note and existing copy reflow at enlarged text sizes. |
| Modify `tests/unit/lib/projects.test.ts` | Check current projects have meaningful story fields. |
| Modify `tests/unit/components/project-detail.test.tsx` | Verify placement, absence, media-side support, and no-media integration. |
| Create `tests/e2e/project-behind-story.spec.ts` | Verify native behavior, motion, focus, geometry, theme/mobile reflow, reset, and lightbox independence in a real browser. |
| Update this plan after execution | Record actual commands, results, screenshots, copy status, and remaining limitations. |

No route, global theme, dependency, filter, or media schema changes are needed. Execution required a small correction to the current detail grid CSS, documented below. Do not consolidate the two existing rendering branches as part of this feature.

## Task 1: Add the story content contract and source-grounded drafts

**Files:** Modify `lib/projects.ts` and `tests/unit/lib/projects.test.ts`.

**Interfaces:**
- Consumes: existing `ProjectItem` and `PROJECTS` in `lib/projects.ts`.
- Produces: exported `ProjectBehindStoryContent` and `ProjectItem.behindStory?: ProjectBehindStoryContent` for Task 2. Field names are exactly `teaser`, `constraint`, `decision`, `reflection`.

- [x] **Step 1: Add the failing content check inside the existing `describe("PROJECTS")`.**

```ts
it("provides complete behind-story drafts for the current projects", () => {
  for (const project of PROJECTS) {
    expect(project).toHaveProperty("behindStory");
    const story = Reflect.get(project, "behindStory") as
      | Record<string, unknown>
      | undefined;
    for (const field of ["teaser", "constraint", "decision", "reflection"]) {
      expect(typeof story?.[field]).toBe("string");
      expect(String(story?.[field] ?? "").trim().length).toBeGreaterThan(20);
    }
  }
});
```

The reflection access allows the test to run before the type is extended. This assertion checks authored completeness; it does not hard-code the final copy or impose an artificial word limit on future stories.

- [x] **Step 2: Run `npx vitest run tests/unit/lib/projects.test.ts`.** Expect the new check to fail on missing `behindStory`; record unrelated failures separately.

- [x] **Step 3: Add the type and optional field.**

```ts
export interface ProjectBehindStoryContent {
  teaser: string;
  constraint: string;
  decision: string;
  reflection: string;
}
```

Inside the existing `ProjectItem` interface add:

```ts
behindStory?: ProjectBehindStoryContent;
```

- [x] **Step 4: Add the following `behindStory` property to each corresponding object in `PROJECTS`.** Preserve all existing fields and wording. These paragraphs are derived from each project’s existing `details` and, for Mimesis, `detailSections`.

Sellpath:

```ts
behindStory: {
  teaser: "Making room for customer context while a conversation is still happening.",
  constraint: "The Activity Modal brings customer context into an active sales conversation. Analytics, chat, calls, transcription, and reply suggestions share the same working environment, so the interface has to make dense information readable while updates continue to arrive.",
  decision: "My frontend work focused on the Activity Modal and related workflow surfaces, including engagement and sentiment visualization, chat, and real-time communication. Responsive structure and state updates were part of the same problem: keeping useful context available during the conversation.",
  reflection: "The central design tension is attention. Customer information has to be easy to consult without competing with the live exchange. That is the connection between the layout work and the WebSocket, WebRTC, and speech-to-text behavior described in this project.",
},
```

Mimesis:

```ts
behindStory: {
  teaser: "Recreating a reference means deciding what its behavior should become on the web.",
  constraint: "The references span page curls, expressive typography, and audio-driven particles. Each has its own interaction and rendering requirements, so translating their visual character into the browser involves more than reproducing a single animation timeline.",
  decision: "I used R3F for the page-curl and wiper studies, browser audio analysis for the particle study, and Framer Motion for staggered text. The implementations also introduce ways to explore the behavior, including draggable corners and editable text with click-driven previews.",
  reflection: "These studies connect visual fidelity with the capabilities of the platform. The audio example makes that relationship concrete: its particles respond to analyzed browser output rather than directly extracted YouTube audio. The reference guides the result, while browser behavior shapes the implementation.",
},
```

DSSkills:

```ts
behindStory: {
  teaser: "A generated component needs a workflow that makes the result easy to inspect.",
  constraint: "The playground combines a component choice, agent-skill selection, and generated output. Users need enough context to choose the skills they want and enough visibility afterward to judge whether the generated component is useful for their design-system work.",
  decision: "I connected skill descriptions and GitHub star counts with the selection flow, then paired generation with an instant preview, visible code, and persistent history. The workflow keeps selection, inspection, comparison, and reuse within the same environment.",
  reflection: "The important connection is between generation and evaluation. A preview exposes the interface, code exposes the output, and history supports comparison. Together, those surfaces make the generated result something users can inspect and apply, rather than an answer they have to accept without context.",
},
```

Website:

```ts
behindStory: {
  teaser: "The portfolio itself is a study in how much motion a clear story needs.",
  constraint: "The site brings together an introduction, experience, project filtering, and detailed case studies. It needs to support quick scanning while leaving room for closer reading, with navigation and transitions that keep the relationship between those views clear.",
  decision: "I focused on information hierarchy, compact project cards, editorial detail layouts, and reusable content structures. Motion supports orientation between views, while separating project copy from UI components makes the portfolio easier to update as the work changes.",
  reflection: "The same balance appears throughout the site: enough detail to communicate the work, with a clear path through it. Keeping content and interaction concerns separate supports that balance, because the story can evolve without requiring a new interaction for every edit.",
},
```

- [x] **Step 5: Run the same unit command; require the new test and previously passing cases to pass.** Review the drafts against the source again: no invented dates, client outcomes, rejected alternatives, or user-test findings.
- [x] **Step 6: Record a review/commit checkpoint.** Suggested commit: `feat: add project behind-story content`. Stage only the additions owned by this task if committing.

## Task 2: Build and integrate the native vellum disclosure

**Files:** Create `components/project-behind-story.tsx` and `components/project-behind-story.module.css`; modify `components/project-detail.tsx` and `tests/unit/components/project-detail.test.tsx`.

**Interfaces:**
- Consumes: `ProjectBehindStoryContent`, `ProjectItem.behindStory`, and the existing `ProjectDetail.shouldReduceMotion?: boolean`.
- Produces: `ProjectBehindStory({ projectTitle, story, shouldReduceMotion? })`, one native `details[data-testid="project-behind-story"]`, and one body with `data-testid="project-behind-story-body"`. The summary’s accessible name is `Behind the project · ${projectTitle}`.

- [x] **Step 1: Add integration tests inside the existing `describe("ProjectDetail")`.** Reuse its existing `projectWithMedia`, mocks, and imports. Add this local fixture above the describe block:

```ts
const behindStoryFixture = {
  teaser: "How customer context fits inside a live conversation.",
  constraint: "Dense customer information needs a clear reading order.",
  decision: "Keep the supporting explanation beside the relevant media.",
  reflection: "The interaction should make the reasoning easier to read.",
};
```

Add these tests:

```tsx
it.each(["left", "right", "none"] as const)(
  "places one project story in the first text block with %s media",
  (side) => {
    const project: ProjectItem = {
      ...projectWithMedia,
      behindStory: behindStoryFixture,
      media: side === "none" ? undefined : projectWithMedia.media,
      mediaStartSide: side === "none" ? undefined : side,
    };
    render(<ProjectDetail project={project} backLabel="Back"
      visitLabel="Visit" onBack={vi.fn()} shouldReduceMotion />);
    const note = screen.getByTestId("project-behind-story");
    const rows = screen.getAllByTestId("project-detail-row");
    expect(rows[0]).toContainElement(note);
    expect(note.closest("figure")).toBeNull();
    expect(note.parentElement).toContainElement(screen.getByText("Sellpath overview"));
    expect(screen.getAllByTestId("project-behind-story")).toHaveLength(1);
    expect(note).not.toHaveAttribute("open");
    expect(note.querySelector("summary")).toHaveAccessibleName("Behind the project · Sellpath");
    expect(note).toHaveAttribute("data-reduced-motion", "true");
  },
);

it("omits the story invitation when no story is authored", () => {
  render(<ProjectDetail project={projectWithMedia} backLabel="Back"
    visitLabel="Visit" onBack={vi.fn()} />);
  expect(screen.queryByTestId("project-behind-story")).not.toBeInTheDocument();
});
```

Native keyboard/visibility behavior is tested in Playwright in Task 3, where browser behavior is authoritative; do not emulate it by manually setting `open` in JSDOM.

- [x] **Step 2: Run `npx vitest run tests/unit/components/project-detail.test.tsx`.** Expect the new presence checks to fail because the component is not rendered. Record the pre-existing suite result separately.

- [x] **Step 3: Create the component with this implementation.**

```tsx
"use client";

import { useId, useState } from "react";
import type { ProjectBehindStoryContent } from "@/lib/projects";
import styles from "./project-behind-story.module.css";

interface ProjectBehindStoryProps {
  projectTitle: string;
  story: ProjectBehindStoryContent;
  shouldReduceMotion?: boolean;
}

export function ProjectBehindStory({
  projectTitle,
  story,
  shouldReduceMotion = false,
}: ProjectBehindStoryProps) {
  const id = useId();
  const [animateEntry, setAnimateEntry] = useState(false);
  return (
    <details
      className={styles.note}
      data-testid="project-behind-story"
      data-animate={animateEntry && !shouldReduceMotion}
      data-reduced-motion={shouldReduceMotion}
    >
      <summary
        className={styles.summary}
        aria-labelledby={`${id}-label`}
        aria-describedby={`${id}-teaser`}
        onClick={(event) => setAnimateEntry(event.detail > 0)}
      >
        <span className={styles.label} id={`${id}-label`}>
          Behind the project · {projectTitle}
        </span>
        <span className={styles.teaser} id={`${id}-teaser`}>{story.teaser}</span>
        <span className={styles.action} aria-hidden="true">
          <span className={styles.openAction}>Read story ↗</span>
          <span className={styles.closeAction}>Hide story ↑</span>
        </span>
      </summary>
      <div className={styles.body} data-testid="project-behind-story-body">
        <section><h4>Constraint</h4><p>{story.constraint}</p></section>
        <section><h4>Decision</h4><p>{story.decision}</p></section>
        <section><h4>Reflection</h4><p>{story.reflection}</p></section>
      </div>
    </details>
  );
}
```

`event.detail === 0` is the conservative non-pointer path, including native keyboard and synthetic assistive activation. It affects decoration only. Do not prevent the default click, set a `role` on summary, add a separate `aria-expanded` state, or control `open` from React. Closed content stays natively hidden, and the disclosure still works without this handler. `useId` prevents duplicated IDs if a fixture renders several instances.

- [x] **Step 4: Create the CSS Module.**

```css
.note {
  margin-top: var(--rhythm-step);
  border: 1px solid var(--border);
  border-radius: 0.25rem;
  background: var(--surface);
  background: color-mix(in srgb, var(--surface) 94%, transparent);
  color: var(--text);
  box-shadow: 0 4px 0 -1px var(--surface-soft);
}

.summary {
  position: relative;
  display: grid;
  gap: 0.375rem;
  min-width: 44px;
  min-height: 44px;
  padding: 0.75rem 1rem;
  cursor: pointer;
  list-style: none;
}

.summary::-webkit-details-marker { display: none; }
.summary::marker { content: ""; }
.summary::after {
  content: "";
  position: absolute;
  inset: auto 0.5rem -4px;
  height: 4px;
  background: var(--surface-soft);
  pointer-events: none;
}

.summary:focus-visible {
  outline: 2px solid var(--text);
  outline-offset: 4px;
}

.label { font-weight: 600; }
.teaser { color: var(--text-muted); }
.action { color: var(--text); font-size: 0.875rem; }
.closeAction { display: none; }
.note[open] .openAction { display: none; }
.note[open] .closeAction { display: inline; }

.body {
  display: grid;
  gap: var(--rhythm-step);
  padding: var(--rhythm-step) 1rem;
  border-top: 1px solid var(--border);
  opacity: 1;
  transform: none;
  overflow-wrap: anywhere;
}
.body h4 { margin-bottom: 0.375rem; font-size: 0.875rem; }
.body p { line-height: var(--rhythm-step); }

@media (hover: hover) and (pointer: fine) {
  .summary:hover .action { text-decoration: underline; text-underline-offset: 3px; }
}

@media (prefers-reduced-motion: no-preference) {
  .note[data-animate="true"][open] .body {
    animation: storyEnter 260ms cubic-bezier(0.25, 1, 0.5, 1);
  }
}

@media (prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine) {
  .note[data-reduced-motion="false"] .summary::after {
    transition: transform 140ms ease;
  }
  .note[data-reduced-motion="false"] .summary:hover::after {
    transform: translateY(2px);
  }
}

@keyframes storyEnter {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: none; }
}

@media (prefers-reduced-motion: reduce) {
  .body { animation: none; transform: none; opacity: 1; }
  .summary::after { transition: none; transform: none; }
}

@media (forced-colors: active) {
  .note { background: Canvas; border-color: CanvasText; box-shadow: none; }
  .summary::after { display: none; }
}
```

The body’s resting state is visible. The native disclosure, rather than an opacity trick, hides it when closed. The edge stays within the horizontal bounds of the text column. Theme colors are already defined globally; do not add duplicate light/dark palettes. Use the same font as the surrounding text and keep all paragraphs in normal flow.

- [x] **Step 5: Import and insert the component in both detail-rendering branches.**

Add the import to `components/project-detail.tsx`:

```tsx
import { ProjectBehindStory } from "@/components/project-behind-story";
```

Immediately after **each** of the two `{renderSectionBody(section)}` occurrences inside `.detailCopy`, insert:

```tsx
{index === 0 && project.behindStory ? (
  <ProjectBehindStory
    projectTitle={project.title}
    story={project.behindStory}
    shouldReduceMotion={shouldReduceMotion}
  />
) : null}
```

Do not attach this to the header summary, the media figure, every detail row, or `defaultDetailSections`; Mimesis uses custom sections. Leave the existing project key in `ProjectFilter` intact.

- [x] **Step 6: Run `npx vitest run tests/unit/lib/projects.test.ts tests/unit/components/project-detail.test.tsx`.** Require the new cases to pass and compare other results to the recorded baseline. Do not weaken existing assertions to accommodate unrelated failures.
- [x] **Step 7: Record a review/commit checkpoint.** Suggested commit: `feat: add vellum project story disclosure`. Verify both rendering branches and the no-story path before committing only owned changes.

## Task 3: Prove native interaction, motion, and layout in the browser

**Files:** Create `tests/e2e/project-behind-story.spec.ts`; update the execution record at the bottom of this plan. Fix feature-owned failures in the Task 2 files as needed.

**Interfaces:**
- Consumes: the two test IDs and summary name from Task 2; existing project-card buttons, `Side Projects`, `Back to work projects`, `Back to side projects`, `View larger image: …`, and `Expanded project image` controls.
- Produces: repeatable browser checks and recorded visual evidence. No new production interface.

- [x] **Step 1: Add this browser test file.** Browser assertions check actual native behavior instead of relying on CSS source-string tests.

```ts
import { expect, test, type Page } from "@playwright/test";

async function openProject(page: Page, title = "Sellpath") {
  await page.goto("/projects");
  if (title !== "Sellpath") {
    await page.getByRole("button", { name: "Side Projects" }).click();
  }
  await page.getByTestId("project-card").getByRole("button", {
    name: new RegExp(title, "i"),
  }).click();
  const note = page.getByTestId("project-behind-story");
  const summary = note.locator("summary");
  const body = page.getByTestId("project-behind-story-body");
  await summary.scrollIntoViewIfNeeded();
  await expect(note).toHaveCount(1);
  await expect(summary).toHaveAccessibleName(`Behind the project · ${title}`);
  // Settle existing page/row entrances without a fixed sleep.
  await expect.poll(() => summary.evaluate((element) => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      if (node.getAnimations().some((a) => a.playState === "running" || a.pending)) return false;
    }
    return true;
  })).toBe(true);
  return { note, summary, body };
}

test("keyboard opens immediately, preserves focus, and hides closed content", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const { note, summary, body } = await openProject(page);
  await expect(body).toBeHidden();
  await expect(note.getByRole("heading", { name: "Constraint" })).toHaveCount(0);
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(note).toHaveAttribute("open", "");
  await expect(summary).toBeFocused();
  await expect(body).toBeVisible();
  await expect(body).toHaveCSS("animation-name", "none");
  await expect(body).toHaveCSS("transform", "none");
  await expect(summary).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Space");
  await expect(note).not.toHaveAttribute("open");
  await expect(body).toBeHidden();
  await expect(summary).toBeFocused();
  await page.keyboard.press("Space");
  await expect(body).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(summary).not.toBeFocused();
});

test("pointer entrance is finite; rapid closing cancels it; reduced motion stays static", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const { note, summary, body } = await openProject(page);
  // Capture the entrance as it starts, even on a slow test runner.
  await body.evaluate((element) => {
    element.addEventListener("animationstart", () => {
      const animation = element.getAnimations()[0];
      if (!animation) return;
      animation.pause();
      animation.currentTime = 65;
    }, { once: true });
  });
  await summary.click();
  await expect(body).toHaveCSS("animation-duration", "0.26s");
  await expect(body).toHaveCSS("animation-timing-function", "cubic-bezier(0.25, 1, 0.5, 1)");
  await expect.poll(() => body.evaluate((element) =>
    element.getAnimations()[0]?.playState)).toBe("paused");
  const frame = await body.evaluate((element) => ({
    opacity: Number(getComputedStyle(element).opacity),
    y: new DOMMatrixReadOnly(getComputedStyle(element).transform).m42,
  }));
  expect(frame.opacity).toBeGreaterThan(0);
  expect(frame.opacity).toBeLessThan(1);
  expect(frame.y).toBeGreaterThan(0);
  expect(frame.y).toBeLessThan(8);
  await summary.click();
  await expect(note).not.toHaveAttribute("open");
  await expect(body).toBeHidden();
  await summary.click();
  await expect(body).toBeVisible();
  await expect.poll(() => body.evaluate((el) =>
    el.getAnimations().every((a) => a.playState === "finished"))).toBe(true);
  await expect(body).toHaveCSS("opacity", "1");
  await expect(body).toHaveCSS("transform", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(body).toHaveCSS("animation-name", "none");
  await summary.click();
  await summary.click();
  await expect(body).toHaveCSS("animation-name", "none");
  await expect(body).toHaveCSS("transform", "none");
});

for (const title of ["Sellpath", "Mimesis"]) {
  test(`desktop media stays fixed with ${title} story open`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { summary, body } = await openProject(page, title);
    const row = page.getByTestId("project-detail-row").first();
    const geometry = () => row.locator("figure").first().evaluate((element) => {
      const r = element.getBoundingClientRect();
      return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height };
    });
    const before = await geometry();
    await summary.click();
    await expect(body).toBeVisible();
    const after = await geometry();
    for (const key of ["x", "y", "width", "height"] as const) {
      expect(after[key]).toBeCloseTo(before[key], 1);
    }
    await expect(row.locator("h3")).toBeVisible();
  });
}

for (const theme of ["light", "dark"]) {
  test(`${theme} theme reflows at 320px with enlarged text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((value) => localStorage.setItem("site_theme", value), theme);
    const { summary, body } = await openProject(page);
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    await summary.click();
    await expect(body).toBeVisible();
    const measure = await body.evaluate((element) => {
      const box = element.getBoundingClientRect();
      return {
        left: box.left, right: box.right, viewport: innerWidth,
        clipped: element.scrollHeight > element.clientHeight + 1,
        overflow: getComputedStyle(element).overflowY,
      };
    });
    expect(measure.left).toBeGreaterThanOrEqual(0);
    expect(measure.right).toBeLessThanOrEqual(measure.viewport);
    expect(measure.clipped).toBe(false);
    expect(measure.overflow).toBe("visible");
    const target = await summary.boundingBox();
    expect(target!.width).toBeGreaterThanOrEqual(44);
    expect(target!.height).toBeGreaterThanOrEqual(44);
    const imageTop = await page.getByTestId("project-detail-row").first()
      .locator("figure").evaluate((el) => el.getBoundingClientRect().top);
    const storyBottom = await body.evaluate((el) => el.getBoundingClientRect().bottom);
    expect(imageTop).toBeGreaterThanOrEqual(storyBottom);
    await page.screenshot({ path: test.info().outputPath(`story-${theme}-320.png`), fullPage: true });
  });
}

test("no-media project opens and another project starts closed", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { summary, body } = await openProject(page, "Website");
  await summary.click();
  await expect(body).toBeVisible();
  await page.getByRole("button", { name: "Back to side projects" }).click();
  await page.getByTestId("project-card").getByRole("button", { name: /dsskills/i }).click();
  await expect(page.getByTestId("project-behind-story")).not.toHaveAttribute("open");
  await page.getByRole("button", { name: "Back to side projects" }).click();
  await page.getByTestId("project-card").getByRole("button", { name: /website/i }).click();
  await expect(page.getByTestId("project-behind-story")).not.toHaveAttribute("open");
});

test("lightbox use preserves an open story", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { note, summary } = await openProject(page);
  await summary.click();
  const image = page.getByRole("button", { name: /View larger image:/ }).first();
  await image.click();
  await expect(page.getByRole("dialog", { name: "Expanded project image" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Expanded project image" })).toHaveCount(0);
  await expect(note).toHaveAttribute("open", "");
  await expect(image).toBeFocused();
});

test.describe("touch disclosure", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  test("opens and closes with a single tap each", async ({ page }) => {
    const { summary, body } = await openProject(page);
    await summary.tap();
    await expect(body).toBeVisible();
    await summary.tap();
    await expect(body).toBeHidden();
  });
});
```

- [x] **Step 2: Run the focused browser file and resolve feature-owned failures.** The new tests should fail against the pre-feature baseline if regression proof is needed; use a separate safe snapshot, never revert the user’s shared files to demonstrate red.

```bash
npx playwright test tests/e2e/project-behind-story.spec.ts --project=chromium --workers=1
```

By default the repository starts a dev server on port 4100. If the existing Next dev server should be reused, first identify and verify its address, then set `PLAYWRIGHT_BASE_URL` to that address; do not assume it is port 3000 or start a competing server against the same `.next` directory.

- [x] **Step 3: Inspect actual visual and accessibility behavior.** Record desktop light/dark and mobile light/dark screenshots, and scrub the pointer entrance at 0, 65, 130, and 260ms using the browser Animations API. Check a long paragraph, the offset edge, readable line lengths, and whether immediate row growth feels acceptable. Native closing must remove the content immediately even during a paused entrance. Check both collapsed and expanded states with the browser accessibility tree and VoiceOver where available; the summary should announce its project-specific name and expanded state, and closed story headings must be absent.

Check the actual composited text/background contrast with the browser’s accessibility inspector in both themes; require at least 4.5:1 for paragraphs, teaser, and labels. If the translucent background fails, increase its opacity up to 100% while retaining the edge treatment. Also inspect forced-colors focus/borders, 200% browser zoom, a real touch device if available, and a preference change during an entrance. The 320px enlarged-root-font test is a reflow check, not a substitute for native browser zoom or physical-device testing. Report unavailable checks explicitly.

- [x] **Step 4: Run the small regression set plus static checks.**

```bash
npx vitest run tests/unit/lib/projects.test.ts tests/unit/components/project-detail.test.tsx tests/unit/components/project-filter.test.tsx
npx playwright test tests/e2e/project-behind-story.spec.ts tests/e2e/project-detail-reveal.spec.ts tests/e2e/project-comparison-clip.spec.ts tests/e2e/project-detail-controls.spec.ts --project=chromium --workers=1
npx eslint components/project-behind-story.tsx components/project-detail.tsx lib/projects.ts tests/unit/lib/projects.test.ts tests/unit/components/project-detail.test.tsx tests/e2e/project-behind-story.spec.ts
npx tsc --noEmit
git diff --check
```

Record baseline failures before assigning them to this feature. Existing failures mentioned in old plans are historical observations, not proof of the current baseline. `git diff --check` does not inspect untracked files: inspect whitespace in newly created files too. Do not run every browser or the full repository test suite unless a failure or additional change justifies it.

- [x] **Step 5: Complete a scope review and final checkpoint.** Confirm that all four current projects have a note; optional absence works; the label remains project-level on Mimesis; no implementation claim depends on unreviewed invented history; and the final patch contains only the listed feature files. Suggested commit: `test: verify project story disclosure behavior`. Run `superpowers:verification-before-completion` before claiming completion.

## Coverage and material omissions

| Research requirement | Plan coverage |
| --- | --- |
| One story per project; data separate from UI | Task 1 schema/drafts, Task 2 first-row insertion |
| Native disclosure, hidden closed content, focus and touch access | Task 2 primitive, Task 3 keyboard/touch/browser-tree checks |
| Both media sides and projects without media | Task 2 parameterized integration checks, Task 3 desktop/no-media checks |
| Original text stays readable; desktop image stays in place | Task 2 insertion, Task 3 geometry and visual review |
| Theme-derived vellum appearance and contrast | Task 2 CSS, Task 3 theme/contrast inspection |
| Pointer motion, keyboard/reduced static behavior, rapid reversals | Task 2 input flag/CSS, Task 3 motion test and manual preference-change check |
| Existing media comparison, lightbox, and row reveal independence | Task 3 lightbox case and focused regression set |
| No empty invitation or duplicated stories | Task 2 presence/absence tests |
| Teaser and useful process content | Task 1 copy drafts and author review before public release |
| Optional mosaic, margin annotations, split/overlap comparison | Intentionally outside version one, as allowed by the recommended research direction |
| Comparing two visual prototypes and visitor testing | Follow-up design validation if requested; this implementation plan selects the recommended foldout and does not claim comparative usability evidence |

## Execution record

Implemented inline on 2026-10-30 after the user requested execution and a rollback checkpoint.

- **Rollback checkpoint:** `4c9b124` (`chore: checkpoint portfolio before behind-story implementation`). Captures the pre-feature source, required assets, and plans. Local `.gemini/`, generated `output/`, and Python caches were left outside the checkpoint. No push or deployment was performed.
- **Baseline:** 32/32 focused unit tests passed before implementation. The new content test failed on missing story content; the three new integration cases failed on missing disclosure markup before implementation. Content and integration subsequently passed.
- **Final focused units:** 37/37 passed across `projects.test.ts`, `project-detail.test.tsx`, and `project-filter.test.tsx`. The final run was repeated after resuming the interrupted session.
- **New browser coverage:** 9/9 passed in Chromium using `PLAYWRIGHT_BASE_URL=http://127.0.0.1:3000`. Covers keyboard and touch, hidden closed content, finite pointer entrance, reduced motion, both desktop media positions, both themes at 320px with enlarged text, no-media projects, reopening/reset, and lightbox independence.
- **Existing browser regression coverage:** The first three-file run passed 22/24 cases. One failed while creating a browser page; another missed an existing native comparison transition under load. Both failed cases passed when rerun alone (2/2), without changing comparison code or those tests. The initial combined run is not represented as green.
- **Wider unit coverage:** 48/49 passed when the two detail style suites were included. The sole failure is the older shared-intro CSS source assertion at `tests/unit/style/project-detail-media-layout.test.ts:139`. Its test, `app/globals.css`, and the relevant filter CSS are unchanged from the checkpoint. Evaluating that assertion against checkpoint CSS also returns false. It was left intact rather than altered for this feature.
- **Static verification:** Targeted ESLint, `npx tsc --noEmit`, and whitespace checks passed. The full repository suite and a production build were not run.
- **Responsive correction:** The 320px/200%-root-font browser check exposed implicit grid columns expanding to minimum content width. Removing the new note still reproduced the expansion. Added `minmax(0, 1fr)` tracks and zero minimum widths at the owning detail grids; both theme reflow checks now pass. Desktop media geometry remains unchanged.
- **Test harness correction:** The motion test resumes its deliberate Animations API pause before exercising real rapid close/reopen behavior. Native details may retain a paused descendant animation while its subtree is skipped; an artificial inspection pause must not be mistaken for user-visible stuck motion.
- **Visual/motion evidence:** Inspected desktop/light and mobile/dark captures and the unfolding note. Screenshots exist at `/tmp/behind-story-closed.png`, `/tmp/behind-story-open.png`, `/tmp/behind-story-{light,dark}-{1440,390}.png`, and `/tmp/behind-story-frame-{0,65,130,260}.png`. These temporary artifacts are not committed. At 0/65/130/260ms, opacity was 0/0.68859/0.934096/1 and vertical offset was 8/2.49128/0.527233/0px. Switching reduced motion on during the sampled entrance immediately produced opacity 1, no animation, and no transform.
- **Accessibility evidence:** Chromium exposes a focusable native disclosure with the project-specific name and expanded state. Keyboard opening is static and retains focus; closed headings are excluded from accessible queries. Forced-colors keyboard focus has a solid visible outline. Contrast against the measured composited paper is 17.20:1 for light body/labels, 7.93:1 for the light teaser, 15.13:1 for dark body/labels, and 9.72:1 for the dark teaser.
- **Copy status:** All four projects use the source-grounded drafts from this plan. They remain proposed editorial wording for the author to refine; no personal anecdotes, outcomes, or user-test findings were invented.
- **Limits:** Browser checks used Chromium; touch and reduced motion were emulated. VoiceOver, physical touch devices, native browser zoom, other browser engines, comparative prototypes, and visitor testing were not performed. The enlarged-root-font check does not claim native zoom coverage. No independent subagent review was used; execution remained inline as requested.
- **Scope:** Other work appeared concurrently in the about-page source, its tests, and plan index. Those changes were not included in the behind-story feature commit. The existing dev server was reused and left running.
