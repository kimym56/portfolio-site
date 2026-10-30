import { expect, test, type Page } from "@playwright/test";

const frame = (page: Page) => page.locator("#about-story-photo");
const photo = (page: Page, name: string) => page.getByRole("button", { name: `Show photo: ${name}`, exact: true });

async function prepare(page: Page) {
  await page.goto("/about");
  await expect(page.getByRole("region", { name: "My story" })).toHaveAttribute("data-running", "true");
  await page.getByRole("list", { name: "Experiences" }).click({ position: { x: 2, y: 2 } });
  await page.mouse.move(0, 0);
}

test("photos crossfade without blur or zoom in either direction", async ({ page }) => {
  await prepare(page);
  for (const target of ["San Francisco", "Yonsei University"]) {
    await photo(page, target).hover();
    const samples = await frame(page).evaluate(node => {
      const animations = node.getAnimations({ subtree: true });
      const samples = [0, 250, 500].map(ms => {
        for (const animation of animations) { animation.pause(); animation.currentTime = ms; }
        return {
          opacity: Number(getComputedStyle(node.querySelector("div[data-image-state='active']")!).opacity),
          sharpAndStill: [node, ...node.querySelectorAll("*")].every(element => {
            const style = getComputedStyle(element);
            return style.filter === "none" && style.transform === "none";
          }),
        };
      });
      for (const animation of animations) animation.finish();
      return samples;
    });
    expect(samples.every(sample => sample.sharpAndStill)).toBe(true);
    expect(samples[0].opacity).toBe(0);
    expect(samples[1].opacity).toBeGreaterThan(0);
    expect(samples[1].opacity).toBeLessThan(1);
    expect(samples[2].opacity).toBe(1);
    await expect(page.locator("figure").getByRole("img")).toHaveCount(1);
  }
});

test("rapid selections recover and keyboard changes settle immediately", async ({ page }) => {
  await prepare(page);
  await photo(page, "San Francisco").hover();
  await photo(page, "Sellpath").hover();
  await expect(page.locator("figure").getByRole("img")).toHaveAttribute("src", /sellpath/);
  await photo(page, "Sellpath").press("Escape");
  await expect(page.getByRole("region", { name: "My story" })).toHaveAttribute("data-keyboard", "true");
  await expect(page.locator("figure").getByRole("img")).toHaveAttribute("src", /yonsei/);
  await expect(frame(page).locator("div[data-image-state='active']")).toHaveCSS("opacity", "1");
  expect(await frame(page).evaluate(node => node.getAnimations({ subtree: true }).length)).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await photo(page, "Today").hover();
  await expect(frame(page).locator("div[data-image-state='active']")).toHaveCSS("transition-duration", "0.12s");
  await expect(frame(page).locator("div[data-image-state='active']")).toHaveCSS("opacity", "1");
});
