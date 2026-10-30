import { expect, test } from "@playwright/test";

test("source-based redraws preserve the demo's actors, colors and spatial comparison", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.setViewportSize({ width: 1512, height: 1150 });
  await page.goto("/media/hci-lab/research/index.html");
  await expect(page.getByRole("heading", { name: "Gaze-aware point-and-click behavior." })).toBeVisible();
  await expect(page.getByRole("img", { name: /Original P-CEM demo/ })).toBeVisible();
  for (const name of ["planar", "isometric", "comparison"]) {
    const frame = page.frameLocator(`[data-variant="${name}"] iframe`);
    await expect(frame.locator('[data-marker="target"]').first()).toBeAttached();
    await expect(frame.locator("#error")).toBeHidden();
    await expect.poll(() => frame.locator('[data-signal="cursor"]').first().evaluate(node => getComputedStyle(node).stroke)).toBe("rgb(121, 207, 139)");
    await expect.poll(() => frame.locator('[data-signal="gaze"]').first().evaluate(node => getComputedStyle(node).stroke)).toBe("rgb(199, 152, 238)");
    const bounds = await frame.locator("svg").evaluate(node => { const r = (node as SVGSVGElement).getBBox(); return [r.x, r.y, r.x + r.width, r.y + r.height]; });
    expect(bounds[0]).toBeGreaterThan(0); expect(bounds[1]).toBeGreaterThan(0);
    expect(bounds[2]).toBeLessThan(400); expect(bounds[3]).toBeLessThan(320);
  }
  const comparison = page.frameLocator('[data-variant="comparison"] iframe');
  await expect(comparison.locator('[data-trace="human"]')).toHaveCount(1);
  await expect(comparison.locator('[data-trace="model"]')).toHaveCount(1);
  await page.locator(".grid").screenshot({ path: "output/visualizations/hci-lab/research/directions.png" });
  await page.screenshot({ path: "output/visualizations/hci-lab/research/source-and-directions.png", fullPage: true });
  const before = await comparison.locator('[data-signal="cursor"]').first().getAttribute("d");
  await page.getByRole("button", { name: "Play trace reveal", exact: true }).click();
  await expect.poll(() => comparison.locator('[data-signal="cursor"]').first().getAttribute("d")).not.toBe(before);
  await page.keyboard.press("3");
  await expect(page.locator("article:visible")).toHaveCount(1);
  await page.keyboard.press("0");
  await expect(page.locator("article:visible")).toHaveCount(3);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("button", { name: "Play trace reveal", exact: true })).toBeVisible();
  await expect(comparison.locator("#play")).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("button", { name: "Light view", exact: true }).click();
  await expect.poll(() => comparison.locator('[data-signal="cursor"]').first().evaluate(node => getComputedStyle(node).stroke)).toBe("rgb(38, 120, 58)");
  await page.screenshot({ path: "output/visualizations/hci-lab/research/light.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(errors).toEqual([]);
});
