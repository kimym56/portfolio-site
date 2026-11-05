import { expect, test } from "@playwright/test";

for (const width of [1000, 1440]) {
  test(`paper toggle stays at the viewport bottom-right without motion at ${width}px`, async ({ page }) => {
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
    await page.evaluate(() => window.scrollTo({ top: 1200, behavior: "instant" }));
    expect(await readPosition()).toEqual(initial);
    await toggle.hover();
    await expect(toggle.locator("span").first()).toHaveCSS("transition-duration", "0s");
    await expect(toggle.locator("span").first()).toHaveCSS("transform", "none");
    const tooltip = toggle.getByText("Layer papers", { exact: true });
    await expect(tooltip).toHaveCSS("opacity", "1");
    const tooltipBox = await tooltip.boundingBox();
    expect(tooltipBox!.x).toBeGreaterThanOrEqual(0);
    expect(tooltipBox!.x + tooltipBox!.width).toBeLessThan(initial.x);
    await toggle.click();
    await expect(note).toHaveAttribute("data-story-layout", "layered");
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
