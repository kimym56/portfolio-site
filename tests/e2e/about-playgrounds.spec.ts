import { expect, test } from "@playwright/test";

for (const width of [1440, 390, 320]) {
  test(`personal photo words stay selected without shifting the story at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    await page.evaluate(() => document.fonts.ready);
    const story = page.getByRole("list", { name: "Experiences" });
    const image = page.locator("figure").getByRole("img");
    const caption = page.locator("#about-story-photo > span[data-image-state='active']");
    const before = await story.boundingBox();
    for (const [label, photo, note] of [
      ["San Francisco", "profile3", "2023, San Francisco"],
      ["exploring beyond the city", "profile2", "2023, California"],
      ["Sellpath", "sellpath", "2024–2026, Sellpath"],
      ["Yonsei University", "yonsei", "2020–2023, Yonsei University"],
      ["Today", "profile1", "2026, Seoul"],
    ]) {
      const word = page.getByRole("button", { name: `Show photo: ${label}`, exact: true });
      await word.hover();
      await expect(word).toHaveAttribute("aria-pressed", "true");
      await expect(image).toHaveAttribute("src", new RegExp(photo));
      await expect(caption).toHaveText(note);
      await expect(caption).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      await expect(caption).toHaveCSS("border-top-width", "0px");
      expect(await story.boundingBox()).toEqual(before);
      await page.mouse.move(0, 0);
      await expect(word).toHaveAttribute("aria-pressed", "true");
      await expect(image).toHaveAttribute("src", new RegExp(photo));
    }
    await expect(story.locator("li[data-chapter-index]")).toHaveCount(4);
    await expect(story.locator("li[data-chapter-index]").first()).toContainText("UX club");
    await expect(story.locator("li[data-chapter-index]").first()).toContainText("HCI lab");
    await expect(story).not.toContainText(/gaze|point|cursor/i);
    await expect(page.locator('[role="dialog"], [popover], video')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `/tmp/about-personal-${width}.png`, fullPage: true, animations: "disabled" });
  });
}

test("a hovered photo stays until the next automatic change, then playback includes both San Francisco images and Today", async ({ page }) => {
  test.setTimeout(35000);
  await page.goto("/about");
  const history = page.getByRole("region", { name: "My story" });
  const image = page.locator("figure").getByRole("img");
  const word = page.getByRole("button", { name: "Show photo: Sellpath" });
  await word.hover();
  await expect(image).toHaveAttribute("src", /sellpath/);
  await page.mouse.move(0, 0);
  await expect(image).toHaveAttribute("src", /sellpath/);
  await expect(history).toHaveAttribute("data-reading-beat", "1", { timeout: 5000 });
  await expect(image).toHaveAttribute("src", /sellpath/);
  await expect(history).toHaveAttribute("data-reading-beat", "3", { timeout: 9000 });
  await expect(image).toHaveAttribute("src", /profile3/);
  await expect(word).toHaveAttribute("aria-pressed", "false");
  await expect(history).toHaveAttribute("data-reading-beat", "5", { timeout: 9000 });
  await expect(image).toHaveAttribute("src", /profile2/);
  await expect(history).toHaveAttribute("data-reading-beat", "6", { timeout: 5000 });
  await expect(image).toHaveAttribute("src", /sellpath/);
  await expect(history).toHaveAttribute("data-reading-beat", "8", { timeout: 9000 });
  await expect(image).toHaveAttribute("src", /profile1/);
});

test("keyboard previews persist across blur and support explicit Escape without changing pause", async ({ page }) => {
  await page.goto("/about");
  const history = page.getByRole("region", { name: "My story" });
  const image = page.locator("figure").getByRole("img");
  const paragraph = page.getByRole("list", { name: "Experiences" }).locator("button[aria-description]").first();
  await paragraph.focus();
  await page.keyboard.press("Space");
  await expect(history).toHaveAttribute("data-running", "false");
  await page.getByRole("button", { name: "Show photo: San Francisco", exact: true }).focus();
  await expect(image).toHaveAttribute("src", /profile3/);
  expect(await image.locator("..").evaluate(node => getComputedStyle(node).transitionDuration)).toBe("0s");
  await page.keyboard.press("Tab");
  await expect(image).toHaveAttribute("src", /profile2/);
  await page.keyboard.press("Tab");
  await expect(image).toHaveAttribute("src", /profile2/);
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Escape");
  await expect(image).toHaveAttribute("src", /yonsei/);
  await expect(history).toHaveAttribute("data-running", "false");
  await paragraph.focus();
  await page.keyboard.press("Enter");
  await expect(history).toHaveAttribute("data-running", "true");
});

test("a failed preview does not block the clock and another photo word recovers", async ({ page }) => {
  await page.route(/profile2/, route => route.abort());
  await page.goto("/about");
  await page.getByRole("button", { name: "Show photo: exploring beyond the city" }).hover();
  await expect(page.getByRole("status")).toContainText("Photo unavailable");
  await page.mouse.move(0, 0);
  await expect(page.getByRole("region", { name: "My story" })).toHaveAttribute("data-reading-beat", "1", { timeout: 5000 });
  await expect(page.getByRole("status")).toContainText("Photo unavailable");
  await page.getByRole("button", { name: "Show photo: Yonsei University" }).hover();
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(page.locator("figure").getByRole("img")).toHaveAttribute("src", /yonsei/);
});

test.describe("touch photo selections", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 900 } });
  test("taps select and retain photos until another word is selected", async ({ page }) => {
    await page.goto("/about");
    const history = page.getByRole("region", { name: "My story" });
    const image = page.locator("figure").getByRole("img");
    const word = page.getByRole("button", { name: "Show photo: San Francisco", exact: true });
    await word.tap();
    await expect(image).toHaveAttribute("src", /profile3/);
    await word.tap();
    await expect(image).toHaveAttribute("src", /profile3/);
    await page.getByRole("heading", { name: "About Me" }).tap();
    await expect(image).toHaveAttribute("src", /profile3/);
    await page.getByRole("button", { name: "Show photo: exploring beyond the city" }).tap();
    await expect(image).toHaveAttribute("src", /profile2/);
    await expect(history).toHaveAttribute("data-running", "true");
  });
});
