import { expect, test } from "@playwright/test";

test("paper toggle hover lifts only the inner card and reverses from its current transform", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects?project=sellpath");
  const toggle = page.getByRole("button", { name: "Switch to layered view" });
  await expect(toggle).toBeVisible();
  const initial = await toggle.boundingBox();
  const face = toggle.locator("span").first();
  await toggle.hover();
  await expect.poll(() => face.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(1.02, 2);
  await expect.poll(() => face.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).f)).toBeCloseTo(-1, 1);
  expect(await toggle.boundingBox()).toEqual(initial);
  await page.mouse.move(100, 100);
  await expect(face).toHaveCSS("transform", "none");

  const pauseTransform = (time: number, finish = false) => face.evaluate((el, { time, finish }) => new Promise<{
    start: { scale: number; y: number }; end: { scale: number; y: number };
  }>(resolve => {
    const sample = () => {
      const transform = new DOMMatrix(getComputedStyle(el).transform);
      return { scale: transform.a, y: transform.f };
    };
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
  }), { time, finish });
  const entering = pauseTransform(50);
  await toggle.hover();
  const midpoint = (await entering).start;
  expect(midpoint.scale).toBeGreaterThan(1);
  expect(midpoint.scale).toBeLessThan(1.02);
  expect(midpoint.y).toBeGreaterThan(-1);
  expect(midpoint.y).toBeLessThan(0);
  const leaving = pauseTransform(0, true);
  await page.mouse.move(100, 100);
  const reverse = await leaving;
  expect(reverse.start.scale).toBeCloseTo(midpoint.scale, 3);
  expect(reverse.start.y).toBeCloseTo(midpoint.y, 2);
  expect(reverse.end).toEqual({ scale: 1, y: 0 });
  expect(await toggle.boundingBox()).toEqual(initial);
  await page.keyboard.press("Tab");
  await toggle.focus();
  await toggle.hover();
  await expect(face).toHaveCSS("transform", "none");
  await toggle.evaluate(button => button.blur());
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.mouse.move(100, 100);
  await toggle.hover();
  await expect(face).toHaveCSS("transform", "none");
});

test("paper toggle compresses only its inner surface during a pointer press", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects?project=sellpath");
  const toggle = page.getByRole("button", { name: "Switch to layered view" });
  await expect(toggle).toBeVisible();
  const initial = await toggle.boundingBox();
  const face = page.locator('button[aria-controls$="-stage"] > span').first();
  await page.mouse.move(initial!.x + 22, initial!.y + 22);
  await page.mouse.down();
  await expect.poll(() => face.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(0.97, 2);
  expect(await toggle.boundingBox()).toEqual(initial);
  await page.mouse.up();
  await expect.poll(() => face.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(1.02, 2);
  expect(await page.getByRole("button", { name: "Switch to split view" }).boundingBox()).toEqual(initial);
  await page.mouse.move(100, 100);
  await expect(face).toHaveCSS("transform", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.mouse.move(initial!.x + 22, initial!.y + 22);
  await page.mouse.down();
  await expect(face).toHaveCSS("transform", "none");
  await page.mouse.up();
  const reducedIcons = page.locator('button[aria-controls$="-stage"] svg');
  await expect(reducedIcons.nth(0)).toHaveCSS("opacity", "1");
  await expect(reducedIcons.nth(1)).toHaveCSS("opacity", "0");
  await expect(reducedIcons.nth(0)).toHaveCSS("transition-duration", "0s");
});

test("paper toggle crossfades icons from their current opacity and keeps keyboard changes immediate", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects?project=sellpath");
  const toggle = page.getByRole("button", { name: "Switch to layered view" });
  await expect(toggle).toBeVisible();
  const pauseSwap = (layout: string, midpoint: boolean) => page.locator('button[aria-controls$="-stage"]').evaluate((button, { layout, midpoint }) => new Promise<{
    duration: number; opacities: number[];
  }>(resolve => {
    const rail = button.parentElement!;
    const icons = [...button.querySelectorAll("svg")];
    icons.forEach(icon => getComputedStyle(icon).opacity);
    const observer = new MutationObserver(() => {
      if (rail.getAttribute("data-story-layout") !== layout) return;
      observer.disconnect();
      const animations = icons.map(icon => icon.getAnimations().find(animation =>
        animation instanceof CSSTransition && animation.transitionProperty === "opacity"));
      for (const animation of animations) {
        if (!animation) continue;
        animation.pause();
        animation.currentTime = midpoint ? Number(animation.effect!.getTiming().duration) / 2 : 0;
      }
      resolve({ duration: Number(animations[0]?.effect!.getTiming().duration ?? 0),
        opacities: icons.map(icon => Number(getComputedStyle(icon).opacity)) });
    });
    observer.observe(rail, { attributes: true, attributeFilter: ["data-story-layout"] });
  }), { layout, midpoint });
  const firstSwap = pauseSwap("layered", true);
  await toggle.click();
  const midpoint = await firstSwap;
  expect(midpoint.duration).toBe(160);
  for (const opacity of midpoint.opacities) {
    expect(opacity).toBeGreaterThan(0);
    expect(opacity).toBeLessThan(1);
  }
  const splitToggle = page.getByRole("button", { name: "Switch to split view" });
  const reverseSwap = pauseSwap("split", false);
  await splitToggle.click();
  const reverseStart = await reverseSwap;
  reverseStart.opacities.forEach((opacity, index) => expect(opacity).toBeCloseTo(midpoint.opacities[index], 2));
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
});

for (const width of [1000, 1440]) {
  test(`paper toggle stays fixed at the viewport bottom-right at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/projects?project=sellpath");
    const note = page.getByTestId("project-behind-story");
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
    await expect(hint.getByText("Layer the", { exact: true })).toBeVisible();
    const hintBox = await hint.boundingBox();
    expect(hintBox!.x).toBeGreaterThanOrEqual(0);
    expect(hintBox!.x + hintBox!.width).toBeLessThan(initial.x);
    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: "instant" }));
    expect(await readPosition()).toEqual(initial);
    await toggle.hover();
    await expect(toggle.locator("span").first()).toHaveCSS("transition-duration", "0.15s");
    await expect.poll(() => toggle.locator("span").first().evaluate(el => new DOMMatrix(getComputedStyle(el).transform).a)).toBeCloseTo(1.02, 2);
    await toggle.click();
    await expect(note).toHaveAttribute("data-story-layout", "layered");
    await expect(hint.getByText("Separate the", { exact: true })).toBeVisible();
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
