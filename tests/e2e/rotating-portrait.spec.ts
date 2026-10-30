import { expect, test, type Page } from "@playwright/test";

const history = (page: Page) => page.getByRole("region", { name: "My story" });
const activeImage = (page: Page) => history(page).getByRole("img");

async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.allSettled((document.querySelector('[aria-label="My story"]')?.getAnimations({ subtree: true }) ?? []).filter(animation => animation.playState !== "paused" && animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished));
  });
}

async function selectChapter(page: Page, index: number) {
  await history(page).locator("button[aria-description]:not([data-photo-word])").first().focus();
  await page.keyboard.press("Home");
  for (let next = 0; next < index; next++) await page.keyboard.press("ArrowRight");
}

async function expectPhoto(page: Page, number: number | string) {
  await expect(activeImage(page)).toHaveAttribute("src", new RegExp(typeof number === "number" ? `profile${number}` : number));
  await expect.poll(() => activeImage(page).evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
}

test("chapters control the photo and story together without loading tracking atlases", async ({ page }) => {
  const tracking: string[] = [];
  page.on("request", request => { if (request.url().includes("character-tracking")) tracking.push(request.url()); });
  await page.goto("/about");
  await expectPhoto(page, "yonsei");
  await selectChapter(page, 1);
  await expect(page.locator("button[aria-current=step]")).toHaveAccessibleName(/Matey/);
  await expectPhoto(page, 3);
  await expect(history(page).locator("figcaption")).toHaveCount(0);
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("button[aria-current=step]")).toHaveAccessibleName(/Sellpath/);
  await expectPhoto(page, "sellpath");
  expect(tracking).toEqual([]);
  await expect(page.locator("canvas")).toHaveCount(0);
});

test("a failed chapter photo shows a fallback and subsequent chapters still work", async ({ page }) => {
  await page.route(/sellpath/, route => route.abort());
  await page.goto("/about");
  await selectChapter(page, 2);
  await expect(page.getByRole("status")).toContainText("Photo unavailable");
  await expect(page.locator("button[aria-current=step]")).toHaveAccessibleName(/Sellpath/);
  await selectChapter(page, 1);
  await expectPhoto(page, 3);
  await expect(page.getByRole("status")).toHaveCount(0);
});

test("reduced motion keeps chapter navigation immediate and keyboard accessible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/about");
  await page.locator("button[aria-current=step]").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("button", { name: /I went to San Francisco/ })).toBeFocused();
  await expectPhoto(page, 3);
  expect(await activeImage(page).locator("..").evaluate(node => getComputedStyle(node).transitionDuration)).toBe("0s");
  await page.keyboard.press("End");
  await expect(page.getByRole("button", { name: /Today, I explore/ })).toBeFocused();
  await expect(page.getByRole("button", { name: /Today, I explore/ })).toHaveAttribute("aria-current", "step");
  await page.keyboard.press("Home");
  await expect(page.getByRole("button", { name: /I studied Computer Science/ })).toHaveAttribute("aria-current", "step");
});

for (const width of [1440, 820, 390, 320]) {
  test(`chapters keep stable story and photo geometry at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/about");
    await settle(page);
    const figure = history(page).locator("figure");
    const initial = await figure.boundingBox();
    const height = await history(page).evaluate(node => node.getBoundingClientRect().height);
    for (const index of [1, 2, 3, 0]) {
      await selectChapter(page, index);
      await settle(page);
      const bounds = await figure.boundingBox();
      expect(bounds?.width).toBe(initial?.width);
      expect(bounds?.height).toBe(initial?.height);
      expect(await history(page).evaluate(node => node.getBoundingClientRect().height)).toBe(height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    if (width > 768) {
      const storyBounds = await page.getByRole("list", { name: "Experiences" }).boundingBox();
      expect(storyBounds!.x + storyBounds!.width).toBeLessThan(initial!.x);
    }
    await page.screenshot({ path: `output/visualizations/about-history-${width}.png`, fullPage: true, animations: "disabled" });
  });
}

test("dark mode keeps the selected chapter and photo visible", async ({ page }) => {
  await page.goto("/about");
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "dark"));
  await selectChapter(page, 1);
  await expectPhoto(page, 3);
  await expect(page.getByRole("list", { name: "Experiences" })).toBeVisible();
  await page.screenshot({ path: "output/visualizations/about-history-dark.png", fullPage: true, animations: "disabled" });
});
