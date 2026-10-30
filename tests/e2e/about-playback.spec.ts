import { expect, test, type Page } from "@playwright/test";

async function selectChapter(page: Page, index: number) {
  await page.getByRole("list", { name: "Experiences" }).locator("button[aria-description]:not([data-photo-word])").first().focus();
  await page.keyboard.press("Home");
  for (let next = 0; next < index; next++) await page.keyboard.press("ArrowRight");
}
async function toggleStory(page: Page) {
  await page.getByRole("list", { name: "Experiences" }).click({ position: { x: 2, y: 2 } });
}

test("ten real reading holds finish, collect stable slots, pause and replay", async ({ page }) => {
  test.setTimeout(45000);
  await page.goto("/about");
  const story = page.getByRole("region", { name: "My story" });
  await expect(story).toHaveAttribute("data-running", "true");
  await expect(story).toHaveAttribute("data-reading-beat", "1", { timeout: 5000 });
  await toggleStory(page);
  await page.waitForTimeout(800);
  await expect(story).toHaveAttribute("data-reading-beat", "1");
  await toggleStory(page);
  await expect(story).toHaveAttribute("data-complete", "true", { timeout: 30000 });
  await expect(page.locator('[data-skill][aria-hidden="false"]')).toHaveCount(14);
  await expect(page.locator('[data-skill-flight]')).toHaveCount(0);
  await toggleStory(page);
  await expect(story).toHaveAttribute("data-reading-beat", "0");
  await expect(page.locator('[data-skill][aria-hidden="false"]')).toHaveCount(0);
});

test("hidden document and reduced motion pause without losing explicit choice", async ({ page }) => {
  await page.goto("/about");
  const story = page.getByRole("region", { name: "My story" });
  await expect(story).toHaveAttribute("data-running", "true");
  await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" }); document.dispatchEvent(new Event("visibilitychange")); });
  await expect(story).toHaveAttribute("data-running", "false");
  await page.waitForTimeout(3000);
  await expect(story).toHaveAttribute("data-reading-beat", "0");
  await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" }); document.dispatchEvent(new Event("visibilitychange")); });
  await expect(story).toHaveAttribute("data-running", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(story).toHaveAttribute("data-running", "false");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.getByRole("list", { name: "Experiences" })).toHaveAttribute("title", "Resume story");
});

for (const [width, height] of [[1440, 900], [1280, 720], [820, 1000], [390, 844], [320, 740]]) {
  test(`complete story and collection fit with stable words at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    await page.evaluate(() => document.fonts.ready);
    const words = page.locator('[data-beat] > span > span');
    const before = await words.evaluateAll(nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }));
    await page.getByRole("button", { name: /Today, I explore/ }).press("Enter");
    await page.waitForTimeout(150);
    const after = await words.evaluateAll(nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }));
    expect(after).toEqual(before);
    await expect(page.locator('[data-skill][aria-hidden="false"]')).toHaveCount(14);
    if (width > 768) expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const stack = await page.getByRole("group", { name: "Tech stack" }).boundingBox();
    const text = (await page.getByRole("list", { name: "Experiences" }).boundingBox())!;
    expect(stack!.x).toBeCloseTo(text.x, 0);
    expect(stack!.width).toBeCloseTo(text.width, 0);
    expect(stack!.y).toBeGreaterThanOrEqual(text.y + text.height);
    expect(stack!.y - text.y - text.height).toBeLessThan(20);
    await expect(page.getByText("Collected along the way")).toHaveCount(0);
    const chips = await page.locator("[data-skill]").evaluateAll(nodes => nodes.map(node => {
      const rect = node.getBoundingClientRect();
      return { x: rect.x, y: rect.y, right: rect.right };
    }));
    expect(new Set(chips.map(chip => chip.y)).size).toBeGreaterThan(1);
    for (const chip of chips) {
      expect(chip.x).toBeGreaterThanOrEqual(stack!.x);
      expect(chip.right).toBeLessThanOrEqual(stack!.x + stack!.width + 1);
    }
    if (width <= 768) {
      const photo = (await page.locator("figure").boundingBox())!;
      expect(photo.y).toBeGreaterThanOrEqual(stack!.y + stack!.height);
    }
    const footer = await page.locator("footer").boundingBox();
    expect(stack!.y + stack!.height).toBeLessThanOrEqual(footer!.y);
    await page.screenshot({ path: `output/visualizations/about-continuous-${width}.png`, fullPage: true, animations: "disabled" });
  });
}

for (const width of [320, 390, 768]) {
  test(`mobile story and photograph stack without clipping at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    await page.evaluate(() => document.fonts.ready);
    const story = page.getByRole("list", { name: "Experiences" });
    const visual = page.locator("figure");
    const storyBox = (await story.boundingBox())!;
    const visualBox = (await visual.boundingBox())!;
    expect(visualBox.y).toBeGreaterThanOrEqual(storyBox.y + storyBox.height);
    expect(visualBox.width).toBeCloseTo(storyBox.width, 0);
    expect(visualBox.width).toBeGreaterThan(width * 0.8);
    const imageBox = (await visual.locator("img").first().boundingBox())!;
    expect(imageBox.width / imageBox.height).toBeCloseTo(4 / 3, 1);
    await selectChapter(page, 1);
    await expect(visual.getByRole("img")).toHaveAttribute("src", /profile3/);
    await page.getByRole("button", { name: /Today, I explore/ }).press("Enter");
    await expect(page.locator('[data-skill][aria-hidden="false"]')).toHaveCount(14);
    const stack = page.getByRole("group", { name: "Tech stack" });
    await stack.scrollIntoViewIfNeeded();
    const stackBox = (await stack.boundingBox())!;
    const footerBox = (await page.locator("footer").boundingBox())!;
    expect(stackBox.y + stackBox.height).toBeLessThanOrEqual(footerBox.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `/tmp/about-fixed-${width}.png`, fullPage: true, animations: "disabled" });
  });
}

test("transfers freeze with playback and settle cleanly on resize and selection", async ({ page }) => {
  await page.goto("/about");
  await selectChapter(page, 0);
  await toggleStory(page);
  const flight = page.locator('[data-skill-flight="UX research"]');
  await flight.waitFor({ state: "attached", timeout: 6500 });
  await toggleStory(page);
  const pausedTime = await flight.evaluate(node => node.getAnimations()[0].currentTime);
  await page.waitForTimeout(150);
  expect(await flight.evaluate(node => node.getAnimations()[0].currentTime)).toBe(pausedTime);
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(page.locator('[data-skill-flight]')).toHaveCount(0);
  await expect(page.locator('[data-skill="UX research"]')).toBeVisible();
  await selectChapter(page, 2);
  await toggleStory(page);
  await page.locator('[data-skill-flight="React"]').waitFor({ state: "attached", timeout: 6500 });
  await selectChapter(page, 0);
  await expect(page.locator('[data-skill-flight]')).toHaveCount(0);
  await expect(page.locator('[data-skill="React"]')).toBeVisible();
  await page.waitForTimeout(700);
  await expect(page.getByRole("region", { name: "My story" })).toHaveAttribute("data-reading-beat", "0");
});


test("reference word reveal runs without scrolling, pauses, and stays regular weight", async ({ page }) => {
  await page.goto("/about");
  const story = page.getByRole("region", { name: "My story" });
  await expect(story).toHaveAttribute("data-running", "true");
  const words = page.locator('[data-beat="0"] [data-reading-word]');
  const opacity = () => words.evaluateAll(nodes => nodes.map(node => Number(getComputedStyle(node).opacity)));
  await expect.poll(async () => (await opacity()).filter(value => value > .9).length).toBeGreaterThan(0);
  await toggleStory(page);
  const paused = await opacity();
  expect(paused.at(-1)).toBe(.15);
  expect(paused.some(value => value > .9)).toBe(true);
  const before = await page.locator('[data-beat="0"]').boundingBox();
  await page.waitForTimeout(300);
  expect(await opacity()).toEqual(paused);
  await toggleStory(page);
  await expect(story).toHaveAttribute("data-reading-beat", "1", { timeout: 5000 });
  expect((await opacity()).every(value => value === 1)).toBe(true);
  expect(await page.locator('[data-beat="0"]').boundingBox()).toEqual(before);
  expect(await words.evaluateAll(nodes => nodes.every(node => getComputedStyle(node).fontWeight === "400"))).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await selectChapter(page, 0);
  expect((await opacity()).every(value => value === .15)).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect((await opacity()).every(value => value === 1)).toBe(true);
  expect(await words.evaluateAll(nodes => nodes.every(node => node.getAnimations().length === 0))).toBe(true);
  const copied = await page.locator('ol[aria-label="Experiences"] > li').first().evaluate(node => {
    const range = document.createRange(); range.selectNodeContents(node);
    const selection = window.getSelection()!; selection.removeAllRanges(); selection.addRange(range);
    return selection.toString();
  });
  expect(copied).toBe("I studied Computer Science at Yonsei University, discovered UX research and interaction design through a UX club, and joined the HCI lab, exploring how people interact through data analysis.");
});
