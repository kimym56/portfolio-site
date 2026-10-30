import { expect, test } from "@playwright/test";

test("three HCI concepts render, animate, switch views and respect reduced motion", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1512, height: 1000 });
  await page.goto("/media/hci-lab/versions/index.html");
  await expect(page.locator("iframe")).toHaveCount(3);
  const names = ["experiment", "alignment", "distributions"];
  for (const name of names) {
    const frame = page.frameLocator(`[data-variant="${name}"] iframe`);
    await expect(frame.locator("svg path").first()).toBeAttached();
    await expect(frame.locator("#error")).toBeHidden();
  }
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "output/visualizations/hci-lab/versions/comparison-dark.png", fullPage: true });
  await page.getByRole("button", { name: "Pause motion", exact: true }).click();
  await page.waitForTimeout(1200);
  for (const name of names) {
    const frame = page.frameLocator(`[data-variant="${name}"] iframe`);
    const box = await frame.locator("svg").evaluate(node => {
      const b = (node as SVGSVGElement).getBBox(); return { x: b.x, y: b.y, right: b.x + b.width, bottom: b.y + b.height };
    });
    expect(box.x).toBeGreaterThanOrEqual(0); expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.right).toBeLessThanOrEqual(400); expect(box.bottom).toBeLessThanOrEqual(320);
    await frame.locator("#stage").screenshot({ path: `output/visualizations/hci-lab/versions/${name}.png` });
  }
  await page.keyboard.press("2");
  await expect(page.locator("article:visible")).toHaveCount(1);
  await expect(page.locator('[data-variant="alignment"]')).toBeVisible();
  await page.keyboard.press("0");
  await expect(page.locator("article:visible")).toHaveCount(3);
  await page.getByRole("button", { name: "Light view", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.waitForTimeout(300);
  await page.screenshot({ path: "output/visualizations/hci-lab/versions/comparison-light.png", fullPage: true });
  await page.getByRole("button", { name: "Play motion", exact: true }).click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("button", { name: "Play motion", exact: true })).toBeVisible();
  for (const name of names) {
    await expect(page.frameLocator(`[data-variant="${name}"] iframe`).locator("#play")).toHaveAttribute("aria-pressed", "false");
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
});
