import { expect, test } from "@playwright/test";

for (const theme of ["light", "dark"]) {
  test(`${theme} paper button keeps the same surface across hover and layout changes`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/projects?project=sellpath");
    await page.evaluate(theme => { document.documentElement.dataset.theme = theme; }, theme);
    const toggle = page.getByRole("button", { name: "Switch to layered view" });
    const face = page.locator('button[aria-controls$="-stage"] > span').first();
    const colors = () => face.evaluate(el => {
      const style = getComputedStyle(el);
      return { background: style.backgroundColor, border: style.borderColor, shadow: style.boxShadow };
    });
    const ink = () => face.evaluate(el => getComputedStyle(el).color);
    const settle = () => expect.poll(() => face.evaluate(el => {
      getComputedStyle(el).getPropertyValue("border-color");
      return el.getAnimations().every(animation => animation.playState !== "running" && !animation.pending);
    })).toBe(true);
    await page.mouse.move(100, 100);
    await settle();
    const split = await colors();
    const splitInk = await ink();
    await toggle.hover();
    await settle();
    expect(await colors()).toEqual(split);
    expect(await ink()).not.toBe(splitInk);
    await page.mouse.move(100, 100);
    await settle();
    expect(await colors()).toEqual(split);

    await toggle.click();
    const splitToggle = page.getByRole("button", { name: "Switch to split view" });
    await page.mouse.move(100, 100);
    await settle();
    const selected = await colors();
    expect(selected).toEqual(split);
    const selectedInk = await ink();
    await splitToggle.hover();
    await settle();
    expect(await colors()).toEqual(selected);
    expect(await ink()).not.toBe(selectedInk);

    await page.emulateMedia({ reducedMotion: "reduce" });
    await splitToggle.click();
    await page.mouse.move(100, 100);
    await settle();
    const reduced = await colors();
    const reducedInk = await ink();
    await toggle.hover();
    await settle();
    expect(await colors()).toEqual(reduced);
    expect(await ink()).not.toBe(reducedInk);
    await expect(face).toHaveCSS("transform", "none");
    const paths = toggle.locator("svg.lucide-layers-2 > path");
    await expect(paths.nth(0)).toHaveCSS("transform", "none");
    await expect(paths.nth(1)).toHaveCSS("transform", "none");
    await page.mouse.move(100, 100);
    await settle();
    await page.keyboard.press("Tab");
    await toggle.focus();
    await toggle.hover();
    expect(await colors()).toEqual(reduced);
    await expect(toggle).toHaveCSS("outline-style", "solid");
    await expect(face).toHaveCSS("transition-duration", "0s");
  });
}

test("paper toggle hover separates icon layers and reverses without moving the face or hitbox", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects?project=sellpath");
  const toggle = page.getByRole("button", { name: "Switch to layered view" });
  await expect(toggle).toBeVisible();
  const initial = await toggle.boundingBox();
  const face = toggle.locator("span").first();
  const paths = toggle.locator("svg.lucide-layers-2 > path");
  await expect(paths).toHaveCount(2);
  await expect(toggle.locator("..")).toHaveAttribute("data-layout-animate", "false");
  const offsets = () => paths.evaluateAll(elements => elements.map(el => new DOMMatrix(getComputedStyle(el).transform).f));
  await toggle.hover();
  await expect.poll(offsets).toEqual([-1, 1]);
  await expect(face).toHaveCSS("transform", "none");
  expect(await toggle.boundingBox()).toEqual(initial);
  await page.mouse.move(100, 100);
  await expect(paths.nth(0)).toHaveCSS("transform", "none");
  await expect(paths.nth(1)).toHaveCSS("transform", "none");

  const pauseTransforms = (time: number, finish = false) => paths.evaluateAll((elements, { time, finish }) =>
    Promise.all(elements.map(el => new Promise<{ start: number; end: number }>(resolve => {
      const sample = () => new DOMMatrix(getComputedStyle(el).transform).f;
      sample();
      const onRun = (event: Event) => {
        if ((event as TransitionEvent).propertyName !== "transform") return;
        el.removeEventListener("transitionrun", onRun);
        const animation = el.getAnimations().find(animation =>
          animation instanceof CSSTransition && animation.transitionProperty === "transform")!;
        animation.pause();
        animation.currentTime = time;
        const start = sample();
        if (finish) animation.finish();
        resolve({ start, end: sample() });
      };
      el.addEventListener("transitionrun", onRun);
    }))), { time, finish });
  const entering = pauseTransforms(50);
  await toggle.hover();
  const midpoints = await entering;
  expect(midpoints[0].start).toBeGreaterThan(-1);
  expect(midpoints[0].start).toBeLessThan(0);
  expect(midpoints[1].start).toBeGreaterThan(0);
  expect(midpoints[1].start).toBeLessThan(1);
  const leaving = pauseTransforms(0, true);
  await page.mouse.move(100, 100);
  const reverse = await leaving;
  reverse.forEach((sample, index) => {
    expect(sample.start).toBeCloseTo(midpoints[index].start, 2);
    expect(sample.end).toBe(0);
  });
  expect(await toggle.boundingBox()).toEqual(initial);

  await page.keyboard.press("Tab");
  await toggle.focus();
  await toggle.hover();
  await expect(paths.nth(0)).toHaveCSS("transform", "none");
  await expect(paths.nth(1)).toHaveCSS("transform", "none");
  await toggle.evaluate(button => button.blur());
  await expect.poll(offsets).toEqual([-1, 1]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(paths.nth(0)).toHaveCSS("transform", "none");
  await expect(paths.nth(1)).toHaveCSS("transform", "none");
  await expect(paths.nth(0)).toHaveCSS("transition-duration", "0s");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect.poll(offsets).toEqual([-1, 1]);
  await toggle.evaluate(button => { button.parentElement!.dataset.reducedMotion = "true"; });
  await expect(paths.nth(0)).toHaveCSS("transform", "none");
  await expect(paths.nth(1)).toHaveCSS("transform", "none");
  await expect(paths.nth(0)).toHaveCSS("transition-duration", "0s");
});

test("paper toggle compresses only its inner surface during a pointer press", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects?project=sellpath");
  const toggle = page.getByRole("button", { name: "Switch to layered view" });
  await expect(toggle).toBeVisible();
  const initial = await toggle.boundingBox();
  const face = page.locator('button[aria-controls$="-stage"] > span').first();
  const paths = page.locator('button[aria-controls$="-stage"] svg.lucide-layers-2 > path');
  await toggle.hover();
  await expect.poll(() => paths.evaluateAll(elements => elements.map(el => new DOMMatrix(getComputedStyle(el).transform).f))).toEqual([-1, 1]);
  await page.mouse.move(initial!.x + 22, initial!.y + 22);
  await page.mouse.down();
  await expect.poll(() => face.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(0.97, 2);
  expect(await toggle.boundingBox()).toEqual(initial);
  await expect(paths.nth(0)).toHaveCSS("transform", "none");
  await expect(paths.nth(1)).toHaveCSS("transform", "none");
  await page.mouse.up();
  await expect.poll(() => face.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(1, 2);
  await expect(face).toHaveCSS("transform", "none");
  const splitToggle = page.getByRole("button", { name: "Switch to split view" });
  expect(await splitToggle.boundingBox()).toEqual(initial);
  await expect(splitToggle.locator("svg.lucide-columns-2")).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
  await expect(splitToggle.locator("svg.lucide-columns-2")).toHaveCSS("filter", "blur(0px)");
  await expect(paths.nth(0)).toHaveCSS("transform", "none");
  await splitToggle.click();
  await expect.poll(() => paths.evaluateAll(elements => elements.map(el => new DOMMatrix(getComputedStyle(el).transform).f))).toEqual([-1, 1]);
  await page.mouse.move(100, 100);
  await expect(face).toHaveCSS("transform", "none");
  await toggle.click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.mouse.move(initial!.x + 22, initial!.y + 22);
  await page.mouse.down();
  await expect(face).toHaveCSS("transform", "none");
  await page.mouse.up();
  const reducedIcons = page.locator('button[aria-controls$="-stage"] svg');
  await expect(reducedIcons.nth(0)).toHaveCSS("opacity", "1");
  await expect(reducedIcons.nth(1)).toHaveCSS("opacity", "0");
  await expect(reducedIcons.nth(0)).toHaveCSS("transition-duration", "0s");
  await expect(reducedIcons.nth(0)).toHaveCSS("filter", "blur(0px)");
});

test("paper toggle blends icons with scale and blur, reverses continuously, and keeps keyboard changes immediate", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects?project=sellpath");
  const toggle = page.getByRole("button", { name: "Switch to layered view" });
  await expect(toggle).toBeVisible();
  const pauseSwap = (layout: string, midpoint: boolean) => page.locator('button[aria-controls$="-stage"]').evaluate((button, { layout, midpoint }) => new Promise<{
    durations: number[]; states: { opacity: number; scale: number; blur: number }[];
  }>(resolve => {
    const rail = button.parentElement!;
    const icons = [...button.querySelectorAll("svg")];
    icons.forEach(icon => getComputedStyle(icon).getPropertyValue("transform"));
    const observer = new MutationObserver(() => {
      if (rail.getAttribute("data-story-layout") !== layout) return;
      observer.disconnect();
      const animations = icons.flatMap(icon => icon.getAnimations().filter(animation =>
        animation instanceof CSSTransition && ["opacity", "transform", "filter"].includes(animation.transitionProperty)));
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = midpoint ? Number(animation.effect!.getTiming().duration) / 2 : 0;
      }
      resolve({ durations: animations.map(animation => Number(animation.effect!.getTiming().duration)),
        states: icons.map(icon => {
          const style = getComputedStyle(icon);
          return { opacity: Number(style.opacity), scale: new DOMMatrix(style.transform).a,
            blur: Number.parseFloat(style.filter.match(/blur\(([^)]+)\)/)?.[1] ?? "0") };
        }) });
    });
    observer.observe(rail, { attributes: true, attributeFilter: ["data-story-layout"] });
  }), { layout, midpoint });
  const firstSwap = pauseSwap("layered", true);
  await toggle.click();
  const midpoint = await firstSwap;
  expect(midpoint.durations).toHaveLength(6);
  for (const duration of midpoint.durations) expect(duration).toBe(250);
  for (const state of midpoint.states) {
    expect(state.opacity).toBeGreaterThan(0);
    expect(state.opacity).toBeLessThan(1);
    expect(state.scale).toBeGreaterThan(0.25);
    expect(state.scale).toBeLessThan(1);
    expect(state.blur).toBeGreaterThan(0);
    expect(state.blur).toBeLessThan(2);
  }
  const splitToggle = page.getByRole("button", { name: "Switch to split view" });
  const reverseSwap = pauseSwap("split", false);
  await splitToggle.click();
  const reverseStart = await reverseSwap;
  reverseStart.states.forEach((state, index) => {
    expect(state.opacity).toBeCloseTo(midpoint.states[index].opacity, 2);
    expect(state.scale).toBeCloseTo(midpoint.states[index].scale, 2);
    expect(state.blur).toBeCloseTo(midpoint.states[index].blur, 2);
  });
  await toggle.evaluate(button => button.querySelectorAll("svg").forEach(icon => icon.getAnimations().forEach(animation => animation.finish())));
  await page.keyboard.press("Tab");
  await toggle.focus();
  await page.keyboard.down("Space");
  await expect(toggle.locator("span").first()).toHaveCSS("transform", "none");
  await page.keyboard.up("Space");
  await expect(page.getByRole("button", { name: "Switch to split view" })).toBeFocused();
  const icons = page.getByRole("button", { name: "Switch to split view" }).locator("svg");
  await expect(icons.nth(0)).toHaveCSS("opacity", "0");
  await expect(icons.nth(1)).toHaveCSS("opacity", "1");
  await expect(icons.nth(0)).toHaveCSS("transition-duration", "0s");
  await expect(icons.nth(1)).toHaveCSS("filter", "blur(0px)");
  expect(await icons.nth(1).evaluate(icon => new DOMMatrix(getComputedStyle(icon).transform).a)).toBe(1);
});

for (const width of [1000, 1440]) {
  test(`paper toggle stays fixed at the viewport bottom-right at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/projects?project=sellpath");
    const note = page.getByTestId("project-papers");
    const toggle = page.getByRole("button", { name: "Switch to layered view" });
    await expect(toggle).toBeVisible();
    const readPosition = () => toggle.evaluate(button => {
      const rect = button.getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height,
        right: document.documentElement.clientWidth - rect.right, bottom: innerHeight - rect.bottom };
    });
    await expect.poll(async () => (await readPosition()).right).toBeCloseTo(16, 0);
    const initial = await readPosition();
    expect(initial.bottom).toBeCloseTo(16, 0);
    expect(initial.width).toBe(44);
    expect(initial.height).toBe(44);
    const hint = page.getByTestId("paper-toggle-note");
    await expect(hint).toContainText("Try stacking them");
    await expect(hint.locator("svg")).toBeVisible();
    const hintBox = await hint.boundingBox();
    expect(hintBox!.x).toBeGreaterThanOrEqual(0);
    expect(hintBox!.x + hintBox!.width).toBeLessThan(initial.x);
    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: "instant" }));
    expect(await readPosition()).toEqual(initial);
    await toggle.hover();
    await expect(toggle.locator("span").first()).toHaveCSS("transition-duration", "0.15s, 0.15s, 0.15s, 0.15s");
    await expect.poll(() => toggle.locator("span").first().evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(1, 2);
    await toggle.click();
    await expect(note).toHaveAttribute("data-story-layout", "layered");
    await expect(hint).toContainText("Spread them out");
    await expect(hint.locator("svg")).toBeVisible();
    const positions = await page.getByRole("button", { name: "Switch to split view" }).evaluate(async button => {
      const samples = [];
      for (let frame = 0; frame < 12; frame++) {
        await new Promise(requestAnimationFrame);
        const rect = button.getBoundingClientRect();
        samples.push({ x: rect.x, y: rect.y });
      }
      return samples;
    });
    for (const position of positions) expect(position).toEqual({ x: initial.x, y: initial.y });
    const splitToggle = page.getByRole("button", { name: "Switch to split view" });
    await splitToggle.focus();
    await page.keyboard.press("Space");
    await expect(note).toHaveAttribute("data-story-layout", "split");
    expect(await readPosition()).toEqual(initial);
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    expect(await readPosition()).toEqual(initial);
    await page.getByRole("button", { name: "Back to work projects" }).click();
    await expect(page.getByRole("button", { name: /^Switch to .* view$/ })).toHaveCount(0);
  });
}

test.describe("coarse-pointer paper toggle", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 1440, height: 900 } });

  test("touch input keeps icon layers still and can toggle the papers", async ({ page }) => {
    await page.goto("/projects?project=sellpath");
    expect(await page.evaluate(() => matchMedia("(hover: hover) and (pointer: fine)").matches)).toBe(false);
    const toggle = page.getByRole("button", { name: "Switch to layered view" });
    const face = toggle.locator("span").first();
    const colors = () => face.evaluate(el => {
      const style = getComputedStyle(el);
      return { background: style.backgroundColor, border: style.borderColor, shadow: style.boxShadow, ink: style.color };
    });
    const rest = await colors();
    await toggle.hover();
    expect(await colors()).toEqual(rest);
    await expect(face).toHaveCSS("transition-duration", "0s");
    await expect(face).toHaveCSS("transform", "none");
    const paths = toggle.locator("svg.lucide-layers-2 > path");
    await expect(paths.nth(0)).toHaveCSS("transform", "none");
    await expect(paths.nth(1)).toHaveCSS("transform", "none");
    await expect(paths.nth(0)).toHaveCSS("transition-duration", "0s");
    await toggle.tap();
    await expect(page.getByRole("button", { name: "Switch to split view" })).toHaveAttribute("aria-pressed", "true");
  });
});
