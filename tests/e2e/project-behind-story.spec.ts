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
  const desktop = (page.viewportSize()?.width ?? 1280) >= 1000;
  if (desktop) {
    await expect(note).toHaveAttribute("data-story-layout", "split");
    await page.getByRole("button", { name: "Switch to layered view" }).click();
  } else {
    await expect(note).toHaveAttribute("data-story-layout", "layered");
    await expect(page.getByRole("button", { name: /^Switch to .* view$/ })).toHaveCount(0);
  }
  const summary = note.locator('button[aria-controls$="-body"]').first();
  const body = page.getByTestId("project-behind-story-body");
  await summary.scrollIntoViewIfNeeded();
  await expect(note).toHaveCount(1);
  await expect(note.getByRole("region", { name: `Behind story · ${title}` })).toBeVisible();
  if (desktop) await expect(page.getByRole("button", { name: "Switch to split view" })).toBeVisible();
  if (desktop) await expect(note.getByTestId("story-mosaic").first()).toBeVisible();
  // Settle existing page/row entrances without a fixed sleep.
  await expect.poll(() => summary.evaluate((element) => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      if (node.getAnimations().some((a) => a.playState === "running" || a.pending)) return false;
    }
    return true;
  })).toBe(true);
  return { note, summary, body };
}

test("mobile stays layered without a view toggle and desktop retains its selected view", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { note, summary, body } = await openProject(page);
  const originalImage = page.getByRole("button", { name: /View larger image:/ }).first();
  await expect(originalImage).toBeVisible();
  await originalImage.click();
  await expect(page.getByRole("dialog", { name: "Expanded project image" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(originalImage).toBeFocused();
  await summary.click();
  await expect(body).toBeVisible();
  await expect(note.getByTestId("project-story-overview")).not.toHaveAttribute("inert");
  await summary.click();
  await expect(body).toBeHidden();
  await expect(note.getByTestId("project-story-overview")).not.toHaveAttribute("inert");
  await expect(originalImage).toBeVisible();
  await expect(summary).toBeFocused();
  await summary.click();
  await page.setViewportSize({ width: 999, height: 900 });
  await expect(note).toHaveAttribute("data-story-layout", "layered");
  await expect(page.getByRole("button", { name: /^Switch to .* view$/ })).toHaveCount(0);
  await page.setViewportSize({ width: 1000, height: 900 });
  await expect(note).toHaveAttribute("data-story-layout", "split");
  await page.getByRole("button", { name: "Switch to layered view" }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(note).toHaveAttribute("data-story-layout", "layered");
  await expect(page.getByRole("button", { name: /^Switch to .* view$/ })).toHaveCount(0);
  await expect(body).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(note).toHaveAttribute("data-story-layout", "layered");
  await expect(page.getByRole("button", { name: "Switch to split view" })).toBeVisible();
});

test("keyboard opens immediately, preserves focus, and hides closed content", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const { note, summary, body } = await openProject(page);
  await expect(body).toBeHidden();
  await summary.focus();
  await page.keyboard.press("Enter");
  await expect(note).toHaveAttribute("data-revealed", "true");
  await expect(summary).toBeFocused();
  await expect(body).toBeVisible();
  await expect(body).toHaveCSS("animation-name", "none");
  await expect(body).toHaveCSS("transform", "none");
  await expect(summary).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Space");
  await expect(note).toHaveAttribute("data-revealed", "false");
  await expect(body).toBeHidden();
  await expect(summary).toBeFocused();
  await page.keyboard.press("Space");
  await expect(body).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(summary).not.toBeFocused();
});

test("clicking the visible mosaic reveals the story and retains a focused control", async ({ page }) => {
  const { note, summary, body } = await openProject(page);
  const mosaic = note.getByRole("button", { name: "Reveal Behind story from mosaic", exact: true });
  await expect(mosaic).toBeVisible();
  await expect(note.getByTestId("story-mosaic").first()).not.toHaveCSS("filter", "none");
  await expect(body).toBeHidden();
  await mosaic.click({ position: { x: 8, y: 8 } });
  await expect(body).toBeVisible();
  await expect(summary).toBeFocused();
  await expect(summary).toHaveAccessibleName("Hide story");
  await summary.click();
  await expect(mosaic).toBeVisible();
});

for (const title of ["Sellpath", "Mimesis"]) {
  test(`split-view button separates the two texts for ${title} and returns to layered view`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { note, summary, body } = await openProject(page, title);
    await summary.click();
    await page.getByRole("button", { name: "Switch to split view" }).click();
    await expect(note).toHaveAttribute("data-story-layout", "split");
    await expect(body).toBeVisible();
    const overview = note.getByTestId("project-story-overview");
    const paper = note.getByRole("region", { name: `Behind story · ${title}` });
    const boxes = await Promise.all([overview.boundingBox(), paper.boundingBox()]);
    expect(boxes[0]!.x + boxes[0]!.width).toBeLessThan(boxes[1]!.x);
    expect(Math.abs(boxes[0]!.y - boxes[1]!.y)).toBeLessThan(1);
    expect(Math.abs(boxes[0]!.height - boxes[1]!.height)).toBeLessThan(1);
    const image = await page.getByTestId("project-detail-row").first().locator("figure").boundingBox();
    expect(image!.x).toBeGreaterThanOrEqual(boxes[0]!.x);
    expect(image!.y + image!.height).toBeLessThanOrEqual(boxes[0]!.y + boxes[0]!.height);
    for (const row of await page.getByTestId("project-detail-row").all()) {
      expect(await overview.evaluate((sheet, section) => sheet.contains(section), await row.elementHandle())).toBe(true);
    }
    expect(boxes[1]!.height).toBeGreaterThan(boxes[1]!.width);
    const splitWidth = await page.getByTestId("project-detail-panel").locator("header").evaluate((el) => el.getBoundingClientRect().width);
    const originalTop = await overview.evaluate((element) => element.getBoundingClientRect().top + scrollY);
    const layered = page.getByRole("button", { name: "Switch to layered view" });
    await layered.click();
    await expect(note).toHaveAttribute("data-story-layout", "layered");
    await expect(body).toBeVisible();
    await expect(overview).toHaveCount(1);
    const layeredOverview = await overview.boundingBox();
    const layeredStory = await paper.boundingBox();
    expect(Math.abs(layeredStory!.y - layeredOverview!.y)).toBeLessThan(1);
    expect(Math.abs(layeredStory!.height - layeredOverview!.height)).toBeLessThan(1);
    expect(layeredStory!.x).toBeLessThan(layeredOverview!.x + layeredOverview!.width);
    const layeredTop = await overview.evaluate((element) => element.getBoundingClientRect().top + scrollY);
    expect(layeredTop).toBeCloseTo(originalTop, 0);
    const panel = page.getByTestId("project-detail-panel");
    const layeredBox = await panel.locator("header").boundingBox();
    expect(layeredBox!.width).toBeLessThan(splitWidth * 0.65);
    const contentCenter = await panel.evaluate((el) => {
      const rect = el.parentElement!.getBoundingClientRect();
      return rect.x + rect.width / 2;
    });
    expect(Math.abs(layeredBox!.x + layeredBox!.width / 2 - contentCenter)).toBeLessThan(2);
    const header = await panel.locator("header").boundingBox();
    expect(header!.width).toBeCloseTo(layeredBox!.width, 0);

    await expect(page.getByRole("button", { name: "Switch to split view" })).toBeFocused();
  });
}

test("view changes move the paper without scaling text and keyboard changes stay static", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const { note } = await openProject(page);
  const overview = note.getByTestId("project-story-overview");
  const split = page.getByRole("button", { name: "Switch to split view" });
  await split.focus();
  await page.keyboard.press("Enter");
  await expect(note).toHaveAttribute("data-story-layout", "split");
  await expect(overview).toHaveCSS("transform", "none");
  const [frames] = await Promise.all([
    overview.evaluate(async (element) => {
      const samples = [];
      for (let i = 0; i < 36; i++) {
        await new Promise(requestAnimationFrame);
        const transform = getComputedStyle(element).transform;
        const matrix = new DOMMatrixReadOnly(transform);
        samples.push({ transform, scaleX: matrix.a, scaleY: matrix.d });
      }
      return samples;
    }),
    page.getByRole("button", { name: "Switch to layered view" }).click(),
  ]);
  expect(frames.some((frame) => frame.transform !== "none")).toBe(true);
  for (const frame of frames) {
    expect(frame.scaleX).toBeCloseTo(1, 3);
    expect(frame.scaleY).toBeCloseTo(1, 3);
  }
  await expect.poll(() => overview.evaluate(el => el.getAnimations().every(a => a.playState !== "running"))).toBe(true);
});

test("left paper keeps the reference vellum material in split, layered, and mobile views", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  const { note } = await openProject(page);
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
  const overview = note.getByTestId("project-story-overview");
  const paper = note.getByRole("region", { name: "Behind story · Sellpath" });
  const material = (sheet = overview, pseudo = "") => sheet.evaluate((element, pseudo) => {
    const surface = getComputedStyle(element, pseudo || null);
    const grain = getComputedStyle(element, "::before");
    return {
      background: surface.backgroundImage,
      blur: surface.backdropFilter,
      opacity: surface.opacity,
      grain: grain.opacity,
      blend: grain.mixBlendMode,
    };
  }, pseudo);
  await expect(overview).toHaveCSS("z-index", "2");
  await expect(paper).toHaveCSS("z-index", "1");
  expect(await paper.evaluate(el => getComputedStyle(el, "::after").backgroundColor)).toBe("rgb(244, 241, 234)");
  await expect(note).toHaveCSS("color", "rgb(35, 33, 30)");
  await expect(paper.getByTestId("story-mosaic").first()).toHaveCSS("color", "rgb(35, 33, 30)");
  const saved = await material();
  expect(saved.background).toContain("rgba(252, 250, 246, 0.45)");
  expect(saved.background).toContain("rgba(244, 241, 235, 0.4)");
  expect(saved).toMatchObject({ blur: "blur(0.3px) contrast(0.96)", opacity: "1", grain: "0.14", blend: "soft-light" });
  await page.getByRole("button", { name: "Switch to split view" }).click();
  expect(await material()).toEqual(saved);
  await expect(paper.getByTestId("story-mosaic").first()).toHaveCSS("color", "rgb(92, 88, 82)");
  expect(await paper.evaluate(el => getComputedStyle(el, "::after").backgroundColor)).toBe("rgb(244, 241, 234)");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await material()).toEqual(saved);
  await expect(overview).toHaveCSS("z-index", "2");
  await expect(note).toHaveAttribute("data-story-layout", "layered");
  await expect(paper.getByTestId("story-mosaic").first()).toHaveCSS("color", "rgb(35, 33, 30)");
});

test("pointer entrance is finite; rapid closing cancels it; reduced motion stays static", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const { note, summary, body } = await openProject(page);
  // Capture the entrance as it starts, even on a slow test runner.
  const paragraph = body.locator("p").first();
  await paragraph.evaluate((element) => {
    element.addEventListener("animationstart", () => {
      const animation = element.getAnimations()[0];
      if (!animation) return;
      animation.pause();
      animation.currentTime = 65;
    }, { once: true });
  });
  await summary.click();
  await expect(paragraph).toHaveCSS("animation-duration", "0.22s");
  await expect(paragraph).toHaveCSS("animation-timing-function", "ease-out");
  await expect.poll(() => paragraph.evaluate((element) =>
    element.getAnimations()[0]?.playState)).toBe("paused");
  const frame = await paragraph.evaluate((element) => ({
    opacity: Number(getComputedStyle(element).opacity),
    y: new DOMMatrixReadOnly(getComputedStyle(element).transform).m42,
  }));
  expect(frame.opacity).toBeGreaterThan(0);
  expect(frame.opacity).toBeLessThan(1);
  expect(frame.y).toBe(0);
  expect(frame.y).toBeLessThan(8);
  // Resume the inspection pause before testing real user interaction.
  await paragraph.evaluate((element) => element.getAnimations().forEach((animation) => animation.play()));
  await summary.click();
  await expect(note).toHaveAttribute("data-revealed", "false");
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
    const overviewTop = await page.getByTestId("project-story-overview")
      .evaluate((el) => el.getBoundingClientRect().top);
    const storyTop = await noteRegionTop(page);
    expect(storyTop).toBeCloseTo(overviewTop, 0);
    await noteInViewport(page);
    await expect(page.getByRole("button", { name: /^Switch to .* view$/ })).toHaveCount(0);
    await expect(body).toBeVisible();
    await noteInViewport(page);
    const paperHeights = await page.getByTestId("project-behind-story").evaluate((element) => [
      element.querySelector('[data-testid="project-story-overview"]')!.getBoundingClientRect().height,
      element.querySelector('[aria-label^="Behind story"]')!.getBoundingClientRect().height,
    ]);
    expect(Math.abs(paperHeights[0] - paperHeights[1])).toBeLessThan(1);
    await page.screenshot({ path: test.info().outputPath(`story-${theme}-320.png`), fullPage: true });
  });
}

async function noteInViewport(page: Page) {
  const note = page.getByTestId("project-behind-story");
  for (const control of await note.getByRole("button").all()) {
    const box = await control.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  }
}

async function noteRegionTop(page: Page) {
  return page.getByTestId("project-behind-story").getByRole("region", { name: /^Behind story/ })
    .evaluate((el) => el.getBoundingClientRect().top);
}

test("no-media project opens and another project starts closed", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { summary, body } = await openProject(page, "Website");
  await summary.click();
  await expect(body).toBeVisible();
  await page.getByRole("button", { name: "Back to side projects" }).click();
  await page.getByTestId("project-card").getByRole("button", { name: /dsskills/i }).click();
  await expect(page.getByTestId("project-behind-story")).toHaveAttribute("data-revealed", "false");
  await page.getByRole("button", { name: "Back to side projects" }).click();
  await page.getByTestId("project-card").getByRole("button", { name: /website/i }).click();
  await expect(page.getByTestId("project-behind-story")).toHaveAttribute("data-revealed", "false");
});

test("lightbox use preserves an open story", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { note, summary } = await openProject(page);
  await summary.click();
  await page.getByRole("button", { name: "Switch to split view" }).click();
  const image = page.getByRole("button", { name: /View larger image:/ }).first();
  await image.click();
  await expect(page.getByRole("dialog", { name: "Expanded project image" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Expanded project image" })).toHaveCount(0);
  await expect(note).toHaveAttribute("data-revealed", "true");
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

for (const title of ["Sellpath", "Mimesis", "Website", "dsskills"]) {
  test(`${title} pairs notes between copy and media without moving or resizing the sheets`, async ({ page }) => {
    await page.setViewportSize({ width: 1000, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { note, summary, body } = await openProject(page, title);
    const overview = note.getByTestId("project-story-overview");
    const geometry = () => overview.evaluate(el => {
      const r = el.getBoundingClientRect();
      return { width: r.width, height: r.height, top: r.top + scrollY };
    });
    const closed = await geometry();
    await summary.click();
    expect(await geometry()).toEqual(closed);
    const positions = await note.evaluate(el => {
      const rows = [...el.querySelectorAll('[data-testid="project-detail-row"]')];
      return [...el.querySelectorAll('[data-testid="project-behind-story-body"] p')].map((paragraph, index) => {
        const copy = rows[index]?.querySelector('h3')?.parentElement;
        const media = rows[index]?.querySelector('figure');
        const r = paragraph.getBoundingClientRect();
        return { top: r.top, bottom: r.bottom, copyBottom: copy?.getBoundingClientRect().bottom, mediaTop: media?.getBoundingClientRect().top };
      });
    });
    for (const position of positions) {
      if (position.copyBottom !== undefined) expect(position.top).toBeGreaterThanOrEqual(position.copyBottom - 1);
      if (position.mediaTop !== undefined) expect(position.bottom).toBeLessThanOrEqual(position.mediaTop + 1);
    }
    await page.getByRole("button", { name: "Switch to split view" }).click();
    expect(await geometry()).toEqual(closed);
    await expect(body).toBeVisible();
    await page.getByRole("button", { name: "Switch to layered view" }).click();
    expect(await geometry()).toEqual(closed);
  });
}

test("mobile mosaic reveals in place and leaves project media usable", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const { note, summary, body } = await openProject(page);
  const mosaic = note.getByRole("button", { name: "Reveal Behind story from mosaic", exact: true });
  await mosaic.click();
  await expect(body).toBeVisible();
  await expect(summary).toBeFocused();
  const image = page.getByRole("button", { name: /View larger image:/ }).first();
  await image.click();
  await expect(page.getByRole("dialog", { name: "Expanded project image" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(image).toBeFocused();
  await expect(body).toBeVisible();
  await page.screenshot({ path: test.info().outputPath("mosu-mobile.png"), fullPage: true });
});

test("paper travel keeps geometry stable and reverses from its current position", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects");
  await page.getByTestId("project-card").getByRole("button", { name: /sellpath/i }).click();
  const note = page.getByTestId("project-behind-story");
  await expect(note).toHaveAttribute("data-story-layout", "split");
  const frames = await note.evaluate(async el => {
    const sheet = el.querySelector('[data-testid="project-story-overview"]')!;
    const toggle = document.querySelector<HTMLButtonElement>('button[aria-label="Switch to layered view"]')!;
    const sample = () => {
      const r = sheet.getBoundingClientRect();
      return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height };
    };
    const initial = sample();
    // MouseEvent.detail distinguishes pointer from keyboard in the component.
    toggle.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    const samples = [];
    let reversed = false;
    let reverseX = initial.x;
    const start = performance.now();
    while (performance.now() - start < 1000) {
      await new Promise(requestAnimationFrame);
      samples.push(sample());
      if (!reversed && performance.now() - start > 220) {
        reverseX = sample().x;
        toggle.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
        reversed = true;
      }
    }
    return { initial, samples, reverseX };
  });
  expect(frames.reverseX).toBeGreaterThan(frames.initial.x + 10);
  for (const sample of frames.samples) {
    expect(sample.width).toBeCloseTo(frames.initial.width, 1);
    expect(sample.height).toBeCloseTo(frames.initial.height, 1);
    expect(sample.y).toBeCloseTo(frames.initial.y, 1);
  }
  expect(frames.samples.at(-1)!.x).toBeCloseTo(frames.initial.x, 0);
  for (let index = 1; index < frames.samples.length; index++) {
    expect(Math.abs(frames.samples[index].x - frames.samples[index - 1].x)).toBeLessThan(80);
  }
});
