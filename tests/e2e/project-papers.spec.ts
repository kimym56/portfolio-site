import { expect, test, type Page } from "@playwright/test";

async function openProject(page: Page, title = "Sellpath") {
  const id = title.toLowerCase();
  await page.goto(`/projects?project=${id}`);
  const note = page.getByTestId("project-papers");
  await expect(note).toBeVisible();
  await expect(note.getByRole("region", { name: `Design decisions · ${title === "dsskills" ? "DSSkills" : title}` })).toBeVisible();
  await expect.poll(() => note.evaluate(element => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      if (node.getAnimations().some(animation => animation.playState === "running" || animation.pending)) return false;
    }
    return element.getAnimations({ subtree: true }).every(animation => animation.playState !== "running" && !animation.pending);
  })).toBe(true);
  return { note };
}

async function enableEnhancedReadability(page: Page) {
  const dev = page.getByRole("button", { name: "Toggle dev features" });
  if (await dev.getAttribute("aria-pressed") !== "true") await dev.click();
  const panel = page.getByTestId("project-paper-controls");
  await panel.locator("summary").click();
  await panel.getByLabel("Enhanced stacked readability").check();
  await panel.locator("summary").click();
}

test("paper toggle keeps its original handwritten font and writing animation", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const { note } = await openProject(page);
  const hint = page.getByTestId("paper-toggle-note");
  const drawing = hint.locator('[data-handwriting-animate]');
  await expect(drawing).toHaveAttribute("data-handwriting-animate", "true");
  await page.getByRole("button", { name: "Switch to layered view" }).click();
  await expect(note.getByTestId("paper-reading-guide")).toHaveCount(0);
  const sample = await hint.evaluate(el => {
    const letters = [...el.querySelectorAll<HTMLElement>('[style*="--letter-delay"]')];
    const animations = letters.flatMap(letter => letter.getAnimations());
    animations.forEach(animation => animation.pause());
    const delays = animations.map(animation => Number(animation.effect!.getTiming().delay));
    animations.forEach(animation => animation.currentTime = delays[0] + 20);
    return { font: getComputedStyle(letters[0]).fontFamily, size: getComputedStyle(letters[0]).fontSize,
      first: getComputedStyle(letters[0]).clipPath, second: getComputedStyle(letters[1]).clipPath, delays };
  });
  expect(sample.font).toBe('"Bradley Hand", "Segoe Print", "Chalkboard SE", cursive');
  expect(sample.size).toBe("20px");
  expect(sample.first).not.toBe(sample.second);
  expect(sample.delays.every((delay, index, delays) => index === 0 || delay > delays[index - 1])).toBe(true);
  await page.getByRole("button", { name: "Switch to split view" }).focus();
  await page.keyboard.press("Enter");
  await expect(drawing).toHaveAttribute("data-handwriting-animate", "false");
  expect(await hint.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Switch to layered view" }).click();
  expect(await hint.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
});

for (const speed of [1, 4]) {
  test(`rear content waits for stacking then fades forward automatically at ${speed}× duration`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const { note } = await openProject(page);
    await note.evaluate((el, speed) => (el as HTMLElement).style.setProperty("--paper-motion-scale", String(speed)), speed);
    const count = await note.locator('[data-perspective-index]').count();
    const overview = note.getByTestId("project-overview");
    const before = await overview.evaluate(sheet => new Promise<{ duration: number; frontDuringTravel: number; positions: {x: number; y: number; width: number; height: number}[] }>(resolve => {
      const stage = sheet.closest('[data-testid="project-papers"]')!;
      const onTravel = (event: Event) => {
        if (event.target !== sheet || (event as TransitionEvent).propertyName !== "transform") return;
        sheet.removeEventListener("transitionrun", onTravel);
        const travel = sheet.getAnimations().find(animation => (animation as CSSTransition).transitionProperty === "transform")!;
        const transforms = stage.getAnimations({ subtree: true }).filter(animation => (animation as CSSTransition).transitionProperty === "transform");
        transforms.forEach(animation => animation.pause());
        const duration = Number(travel.effect!.getTiming().duration);
        transforms.forEach(animation => animation.currentTime = duration / 2);
        const frontDuringTravel = stage.querySelectorAll('[data-content-front="true"]').length;
        transforms.forEach(animation => animation.currentTime = duration - 0.1);
        const positions = [...stage.querySelectorAll('[data-perspective-index]')].map(row => {
          const rect = row.getBoundingClientRect();
          return {x: rect.x, y: rect.y + scrollY, width: rect.width, height: rect.height};
        });
        resolve({ duration, frontDuringTravel, positions });
      };
      sheet.addEventListener("transitionrun", onTravel);
      document.querySelector('button[aria-label="Switch to layered view"]')!.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    }));
    expect(before.duration).toBe(600 * speed);
    expect(before.frontDuringTravel).toBe(0);
    await expect(note.locator('[data-content-front="true"]')).toHaveCount(0);
    const image = note.locator('[data-perspective-index] button').first();
    await image.focus();
    const pauseAfterStacking = await note.evaluate(el => new Promise<number>(resolve => {
      let stackedAt = 0;
      const observer = new MutationObserver(() => {
        if (!el.querySelector('[data-content-front="true"]')) return;
        observer.disconnect();
        resolve(performance.now() - stackedAt);
      });
      observer.observe(el, { subtree: true, attributes: true, attributeFilter: ["data-content-front"] });
      const transforms = el.getAnimations({ subtree: true }).filter(animation => (animation as CSSTransition).transitionProperty === "transform");
      void Promise.allSettled(transforms.map(animation => animation.finished)).then(() => { stackedAt = performance.now(); });
      transforms.forEach(animation => animation.finish());
    }));
    expect(pauseAfterStacking).toBeGreaterThanOrEqual(225);
    const content = note.locator('[data-content-front="true"]');
    await expect(content).toHaveCount(count);
    await expect(image).toBeFocused();
    await expect(note.getByRole("region", { name: "Design decisions · Sellpath" })).toHaveCSS("z-index", "6");
    const samples = await content.evaluateAll(rows => rows.map(row => {
      const animations = row.getAnimations();
      animations.forEach(animation => animation.pause());
      const opacityAt = (time: number) => {
        animations.forEach(animation => animation.currentTime = time);
        return Number(getComputedStyle(row).opacity);
      };
      const start = opacityAt(0), middle = opacityAt(140), end = opacityAt(280);
      const rect = row.getBoundingClientRect();
      const result = { count: animations.length, start, middle, end, transform: getComputedStyle(row).transform,
        x: rect.x, y: rect.y + scrollY, width: rect.width, height: rect.height };
      // Release the test's paused effects before checking keyboard behavior.
      animations.forEach(animation => animation.cancel());
      return result;
    }));
    for (const [index, sample] of samples.entries()) {
      expect(sample.count).toBe(1);
      expect(sample.start).toBe(0.5);
      expect(sample.middle).toBeGreaterThan(sample.start);
      expect(sample.middle).toBeLessThan(sample.end);
      expect(sample.end).toBe(1);
      expect(sample.transform).toBe("none");
      for (const key of ["x", "y", "width", "height"] as const) expect(sample[key]).toBeCloseTo(before.positions[index][key], 0);
    }
    await expect(note.getByTestId("paper-reading-guide")).toHaveCount(0);
    await page.getByRole("button", { name: "Switch to split view" }).focus();
    await page.keyboard.press("Enter");
    await expect(note.locator('[data-content-front="false"]')).toHaveCount(count);
    await page.getByRole("button", { name: "Switch to layered view" }).focus();
    await page.keyboard.press("Enter");
    await expect(content).toHaveCount(count);
    expect(await content.evaluateAll(rows => rows.every(row => row.getAnimations().length === 0 && getComputedStyle(row).opacity === "1"))).toBe(true);
  });
}

for (const width of [1440, 390]) {
  test(`stacked content is automatic, accessible, and resets when spread out at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const { note } = await openProject(page);
    const count = await note.locator('[data-perspective-index]').count();
    if (width >= 1000) await page.getByRole("button", { name: "Switch to layered view" }).click();
    const content = note.locator('[data-content-front="true"]');
    await expect(content).toHaveCount(count);
    await expect(note.getByTestId("paper-reading-guide")).toHaveCount(0);
    await expect(note.getByRole("button", { name: /Bring.*content.*front/i })).toHaveCount(0);
    expect(await content.evaluateAll(rows => rows.every(row => row.getAnimations().length === 0 && !row.hasAttribute("aria-description")))).toBe(true);
    const image = content.getByRole("button", { name: /View larger image:/ }).first();
    if (await image.count()) {
      await image.click();
      await expect(page.getByRole("dialog", { name: "Expanded project image" })).toBeVisible();
      await page.keyboard.press("Escape");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    if (width >= 1000) await page.getByRole("button", { name: "Switch to split view" }).click();
    else await page.setViewportSize({ width: 1440, height: 1000 });
    await expect(note).toHaveAttribute("data-story-layout", "split");
    await expect(note.getByTestId("project-ux-perspective").locator('[data-content-front="false"]')).toHaveCount(count);
    await expect(content).toHaveCount(0);
    if (width >= 1000) await page.getByRole("button", { name: "Switch to layered view" }).click();
    else await page.setViewportSize({ width, height: 1000 });
    await expect(content).toHaveCount(count);
  });
}

for (const [title, expectedHeadings] of [["Sellpath", 4], ["Mimesis", 2], ["Website", 4], ["dsskills", 2]] as const) {
  for (const width of [1440, 390]) {
    test(`${title} shows project and design decisions perspectives without disclosure at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      const { note } = await openProject(page, title);
      const overview = note.getByTestId("project-overview");
      const perspective = note.getByTestId("project-ux-perspective");
      await expect(perspective.locator("h3")).toHaveCount(expectedHeadings);
      await expect(perspective.locator("p").first()).toBeVisible();
      await expect(page.getByRole("button", { name: /^(?!View larger image:).*(story|mosaic)/i })).toHaveCount(0);
      await expect(page.getByText("Behind story", { exact: true })).toHaveCount(0);
      await expect(overview.getByText("Project overview", { exact: true })).toHaveCount(1);
      if (width >= 1000) {
        const left = await overview.boundingBox();
        const right = await perspective.locator("..").boundingBox();
        expect(left!.x + left!.width).toBeLessThan(right!.x);
        expect(right!.height).toBeCloseTo(left!.height, 0);
        await page.getByRole("button", { name: "Switch to layered view" }).click();
      } else {
        await expect(page.getByRole("button", { name: /^Switch to .* view$/ })).toHaveCount(0);
      }
      // Each design decisions note must fit after its project copy/media and before the next section.
      const positions = await note.evaluate(el => {
        const rows = [...el.querySelectorAll('[data-testid="project-detail-row"]')];
        return [...el.querySelectorAll('[data-testid="project-ux-perspective"] > section')].map((section, index) => {
          const copy = rows[index]?.querySelector('h3')?.parentElement;
          const media = rows[index]?.querySelector('figure');
          const rect = section.getBoundingClientRect();
          return { top: rect.top, bottom: rect.bottom,
            copyBottom: copy?.getBoundingClientRect().bottom,
            mediaBottom: media?.getBoundingClientRect().bottom,
            nextTop: rows[index + 1]?.querySelector('h3')?.getBoundingClientRect().top };
        });
      });
      for (const position of positions) {
        if (position.copyBottom !== undefined) expect(position.top).toBeGreaterThanOrEqual(position.copyBottom - 1);
        if (position.mediaBottom !== undefined) expect(position.top).toBeGreaterThanOrEqual(position.mediaBottom - 1);
        if (position.nextTop !== undefined) expect(position.bottom).toBeLessThanOrEqual(position.nextTop + 1);
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      expect(overflow).toBe(false);
      const image = page.getByRole("button", { name: /View larger image:/ }).first();
      if (await image.count()) {
        await image.click();
        await expect(page.getByRole("dialog", { name: "Expanded project image" })).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(image).toBeFocused();
        await expect(perspective.locator("p").first()).toBeVisible();
      }
    });
  }
}

for (const theme of ["light", "dark"]) {
  test(`${theme} stacked paper composites its surface beneath crisp back-page content`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(value => localStorage.setItem("site_theme", value), theme);
    const { note } = await openProject(page);
    await enableEnhancedReadability(page);
    const surface = note.getByTestId("project-paper-surface");
    const overview = note.getByTestId("project-overview");
    const text = note.getByTestId("project-ux-perspective").locator("p").first();
    const frontLabel = overview.getByText("Project overview", { exact: true });
    const backLabel = note.getByText("Design decisions", { exact: true });
    const originalInk = await text.evaluate(el => getComputedStyle(el).color);
    await expect(surface).toHaveCSS("opacity", "0");
    await expect(note.getByTestId("project-paper-veil")).toHaveCSS("opacity", "1");
    await page.getByRole("button", { name: "Switch to layered view" }).click();
    for (const width of [1280, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await expect(surface).toHaveCSS("background-color", theme === "dark" ? "rgb(43, 42, 39)" : "rgb(244, 241, 234)");
      await expect(surface).toHaveCSS("opacity", "1");
      await expect(note.getByTestId("project-paper-veil")).toHaveCSS("opacity", "0");
      await expect(text).toHaveCSS("color", originalInk);
      await expect(overview).toHaveCSS("backdrop-filter", "none");
      await expect(frontLabel).toBeVisible();
      await expect(frontLabel).toHaveCSS("opacity", "1");
      await expect(backLabel).toHaveCSS("opacity", "0");
      await text.scrollIntoViewIfNeeded();
      const inkAboveSurface = await text.evaluate(el => {
        const surface = document.querySelector<HTMLElement>('[data-testid="project-paper-surface"]')!;
        surface.style.pointerEvents = "auto";
        const rect = el.getBoundingClientRect();
        const stack = document.elementsFromPoint(rect.left + 2, rect.top + 2);
        surface.style.removeProperty("pointer-events");
        return stack.indexOf(el) >= 0 && stack.indexOf(el) < stack.indexOf(surface);
      });
      expect(inkAboveSurface, "Paper tint and filters must paint below the back-page text").toBe(true);
    }
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.getByRole("button", { name: "Switch to split view" }).click();
    await expect(frontLabel).toHaveCSS("opacity", "1");
    await expect(backLabel).toHaveCSS("opacity", "1");
  });

  test(`${theme} papers keep design decisions readable at 320px with enlarged text`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript(value => localStorage.setItem("site_theme", value), theme);
    const { note } = await openProject(page);
    await page.evaluate(() => document.documentElement.style.fontSize = "200%");
    const perspective = note.getByTestId("project-ux-perspective");
    const boxes = await perspective.locator("p").evaluateAll(elements => elements.map(element => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, right: rect.right, clipped: element.scrollHeight > element.clientHeight + 1 };
    }));
    for (const box of boxes) {
      expect(box.left).toBeGreaterThanOrEqual(0);
      expect(box.right).toBeLessThanOrEqual(320);
      expect(box.clipped).toBe(false);
    }
  });
}

test("original vellum effects fade gradually after first contact into crisp stacked content", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const { note } = await openProject(page);
  await enableEnhancedReadability(page);
  const frames = await note.evaluate(async el => {
    const surface = el.querySelector<HTMLElement>('[data-testid="project-paper-surface"]')!;
    const veil = el.querySelector<HTMLElement>('[data-testid="project-paper-veil"]')!;
    const back = el.querySelector<HTMLElement>('section[aria-label^="Design decisions"]')!;
    document.querySelector('button[aria-label="Switch to layered view"]')!
      .dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    await new Promise(requestAnimationFrame);
    // Flush the state change before collecting the native transitions.
    getComputedStyle(veil).getPropertyValue("opacity");
    const animations = el.getAnimations({ subtree: true }).filter(animation => animation instanceof CSSTransition);
    animations.forEach(animation => animation.pause());
    const samples = [0, 16, 32, 150, 300, 500, 600].map(time => {
      animations.forEach(animation => animation.currentTime = time);
      const css = getComputedStyle(veil);
      const frontRect = veil.getBoundingClientRect();
      const backRect = back.getBoundingClientRect();
      return { time, veil: Number(css.opacity), surface: Number(getComputedStyle(surface).opacity),
        blur: Number(css.backdropFilter.match(/blur\(([\d.]+)px\)/)?.[1]),
        gap: backRect.left - frontRect.right,
        veilAboveInk: Number(css.zIndex) > Number(getComputedStyle(back).zIndex) };
    });
    animations.forEach(animation => animation.finish());
    return samples;
  });
  expect(frames[0].gap).toBeGreaterThan(0);
  expect(frames[2].gap).toBeLessThan(0);
  for (const frame of frames.slice(0, 3)) {
    expect(frame.veil).toBe(1);
    expect(frame.blur).toBe(0.3);
  }
  for (const [index, frame] of frames.entries()) {
    expect(frame.veilAboveInk).toBe(true);
    expect(frame.veil + frame.surface).toBeCloseTo(1, 3);
    if (index > 2) {
      expect(frame.veil).toBeLessThan(frames[index - 1].veil);
      expect(frame.blur).toBeLessThan(frames[index - 1].blur);
    }
  }
  expect(frames.at(-1)).toMatchObject({ veil: 0, surface: 1, blur: 0 });
  await page.getByRole("button", { name: "Switch to split view" }).click();
  await expect(note.getByTestId("project-paper-veil")).toHaveCSS("opacity", "1");
  await expect(note.getByTestId("project-paper-veil")).toHaveCSS("backdrop-filter", "blur(0.3px) contrast(0.96)");
});

test("view changes move the paper without scaling text and keyboard changes stay static", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const { note } = await openProject(page);
  await page.getByRole("button", { name: "Switch to layered view" }).click();
  const overview = note.getByTestId("project-overview");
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

test("paper travel keeps geometry stable and reverses from its current position", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects");
  await page.getByTestId("project-card").getByRole("button", { name: /sellpath/i }).click();
  const note = page.getByTestId("project-papers");
  await expect(note).toHaveAttribute("data-story-layout", "split");
  await expect.poll(() => note.evaluate(element => {
    for (let node: Element | null = element; node; node = node.parentElement) {
      if (node.getAnimations().some(animation => animation.playState === "running" || animation.pending)) return false;
    }
    return true;
  })).toBe(true);
  const frames = await note.evaluate(el => new Promise<{
    initial: { x: number; y: number; width: number; height: number };
    samples: { x: number; y: number; width: number; height: number }[];
    reverseX: number;
    reverseStartX: number;
  }>(resolve => {
    const sheet = el.querySelector('[data-testid="project-overview"]')!;
    const toggle = document.querySelector<HTMLButtonElement>('button[aria-label="Switch to layered view"]')!;
    const sample = () => {
      const r = sheet.getBoundingClientRect();
      return { x: r.x, y: r.y + scrollY, width: r.width, height: r.height };
    };
    const initial = sample();
    const samples: ReturnType<typeof sample>[] = [];
    const transformTransition = () => sheet.getAnimations().find(animation =>
      animation instanceof CSSTransition && animation.transitionProperty === "transform")!;
    const isSheetTransform = (event: Event) =>
      event.target === sheet && (event as TransitionEvent).propertyName === "transform";
    const onForwardRun = (event: Event) => {
      if (!isSheetTransform(event)) return;
      sheet.removeEventListener("transitionrun", onForwardRun);
      const forward = transformTransition();
      forward.pause();
      // Exact timeline samples avoid mistaking a delayed RAF for a position jump.
      for (const time of [0, 100, 150, 220]) {
        forward.currentTime = time;
        samples.push(sample());
      }
      const reverseX = sample().x;
      const onReverseRun = (reverseEvent: Event) => {
        if (!isSheetTransform(reverseEvent)) return;
        sheet.removeEventListener("transitionrun", onReverseRun);
        const reverse = transformTransition();
        reverse.pause();
        reverse.currentTime = 0;
        const reverseStartX = sample().x;
        const duration = Number(reverse.effect!.getTiming().duration);
        for (const progress of [0, 0.25, 0.5, 1]) {
          reverse.currentTime = duration * progress;
          samples.push(sample());
        }
        reverse.finish();
        resolve({ initial, samples, reverseX, reverseStartX });
      };
      sheet.addEventListener("transitionrun", onReverseRun);
      toggle.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    };
    sheet.addEventListener("transitionrun", onForwardRun);
    // MouseEvent.detail distinguishes pointer from keyboard in the component.
    toggle.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  }));
  expect(frames.reverseX).toBeGreaterThan(frames.initial.x + 10);
  for (const sample of frames.samples) {
    expect(sample.width).toBeCloseTo(frames.initial.width, 1);
    expect(sample.height).toBeCloseTo(frames.initial.height, 1);
    expect(sample.y).toBeCloseTo(frames.initial.y, 1);
  }
  expect(frames.reverseStartX).toBeCloseTo(frames.reverseX, 2);
  expect(frames.samples.at(-1)!.x).toBeCloseTo(frames.initial.x, 0);
  await expect(note.locator('[data-content-front="true"]')).toHaveCount(0);
});

for (const title of ["Sellpath", "Mimesis", "Website", "dsskills"]) {
  test(`${title} keeps project content above the backing paper while separating`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const { note } = await openProject(page, title);
    await page.getByRole("button", { name: "Switch to layered view" }).click();
    await expect.poll(() => note.evaluate(element => element.getAnimations({ subtree: true })
      .every(animation => animation.playState !== "running" && !animation.pending))).toBe(true);
    const frames = await note.evaluate(async el => {
      const overview = el.querySelector<HTMLElement>('[data-testid="project-overview"]')!;
      const story = el.querySelector<HTMLElement>('section[aria-label^="Design decisions"]')!;
      const initialTop = overview.getBoundingClientRect().top + scrollY;
      const samples = [];
      document.querySelector<HTMLButtonElement>('button[aria-label="Switch to split view"]')!
        .dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
      const start = performance.now();
      while (performance.now() - start < 700) {
        await new Promise(requestAnimationFrame);
        const front = overview.getBoundingClientRect();
        const back = story.getBoundingClientRect();
        const left = Math.max(front.left, back.left);
        const right = Math.min(front.right, back.right);
        if (right <= left) continue;
        // Include the non-interactive paper surfaces in the browser's paint-order probe.
        overview.style.pointerEvents = story.style.pointerEvents = "auto";
        const sheets = document.elementsFromPoint((left + right) / 2, front.top + 70)
          .filter(element => element === overview || element === story);
        overview.style.removeProperty("pointer-events");
        story.style.removeProperty("pointer-events");
        samples.push({ frontOnTop: sheets[0] === overview, top: front.top + scrollY, backTop: back.top + scrollY });
      }
      return { initialTop, samples };
    });
    expect(frames.samples.length).toBeGreaterThan(1);
    for (const frame of frames.samples) {
      expect(frame.frontOnTop, "Backing paper must stay behind project content").toBe(true);
      expect(frame.top).toBeCloseTo(frames.initialTop, 1);
      expect(frame.backTop).toBeCloseTo(frames.initialTop, 1);
    }
  });
}
