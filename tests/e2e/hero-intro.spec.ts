import { expect, test } from "@playwright/test";

async function ready(page: import("@playwright/test").Page) {
  await page.goto("/");
  const intro = page.getByRole("region", { name: "A little about me" });
  await expect(page.getByTestId("hero-motion-timer")).toBeVisible();
  await intro.evaluate(async node => { await Promise.allSettled(node.getAnimations().map(animation => animation.finished)); });
  return intro;
}

for (const width of [1440, 390, 320]) {
  test(`words respond in place without covering content at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const intro = await ready(page);
    const before = await intro.locator("p").evaluateAll(nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }));
    for (const label of ["UX and HCI", "design", "frontend development"]) {
      const word = intro.getByRole("button", { name: label, exact: true });
      await word.hover();
      await expect(word).toHaveAttribute("data-word-active", "true");
      await expect(page.locator('[role="dialog"], [popover], [aria-expanded="true"]')).toHaveCount(0);
      if (label === "frontend development") {
        await expect(word.locator("code")).toHaveText("() => render(ui)");
        await expect(word.locator("code")).toHaveCSS("opacity", "1");
        await expect(word.locator("code")).toHaveCSS("font-family", /monospace/);
      }
      expect(await intro.locator("p").evaluateAll(nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }))).toEqual(before);
      await page.mouse.move(0, 0);
      await expect(word).toHaveAttribute("data-word-active", "false");
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("inline code supports keyboard toggling and Escape without moving focus", async ({ page }) => {
  const intro = await ready(page);
  const word = intro.getByRole("button", { name: "frontend development", exact: true });
  await word.focus();
  await expect(word).toHaveAttribute("data-word-active", "true");
  await page.keyboard.press("Enter");
  await expect(word).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(word).toHaveAttribute("data-word-active", "false");
  await expect(word).toBeFocused();
});

for (const width of [390, 320]) {
  test(`touch toggles the inline code without a popup at ${width}px`, async ({ browser }) => {
    const context = await browser.newContext({ hasTouch: true, viewport: { width, height: 844 } });
    const page = await context.newPage();
    const intro = await ready(page);
    const word = intro.getByRole("button", { name: "frontend development", exact: true });
    await word.tap();
    await expect(word).toHaveAttribute("aria-pressed", "true");
    await word.tap();
    await expect(word).toHaveAttribute("data-word-active", "false");
    await expect(page.locator('[role="dialog"], [popover]')).toHaveCount(0);
    await context.close();
  });
}

test("interaction tracks dragging, returns to its slot, and supports immediate keyboard pulls", async ({ page }) => {
  const intro = await ready(page);
  const word = intro.getByRole("button", { name: "interaction", exact: true });
  const paragraph = await intro.locator("p").last().boundingBox();
  const start = (await word.boundingBox())!;
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(start.x + start.width / 2 + 32, start.y + start.height / 2 - 18, { steps: 5 });
  expect((await word.boundingBox())!.x - start.x).toBeCloseTo(32, 0);
  await page.mouse.up();
  await expect.poll(async () => Math.abs((await word.boundingBox())!.x - start.x)).toBeLessThan(.5);
  expect(await intro.locator("p").last().boundingBox()).toEqual(paragraph);
  await word.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(async () => (await word.boundingBox())!.x - start.x, { timeout: 250 }).toBeCloseTo(8, 0);
  await page.keyboard.press("Home");
  await expect.poll(async () => (await word.boundingBox())!.x - start.x, { timeout: 250 }).toBeCloseTo(0, 0);
});

test("reduced motion keeps inline effects static and release immediate", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const intro = await ready(page);
  await intro.getByRole("button", { name: "frontend development", exact: true }).hover();
  expect(await intro.locator("code").evaluate(node => node.getAnimations().length)).toBe(0);
  const word = intro.getByRole("button", { name: "interaction", exact: true });
  const start = (await word.boundingBox())!;
  await word.focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Home");
  await expect.poll(async () => (await word.boundingBox())!.x, { timeout: 250 }).toBe(start.x);
});
