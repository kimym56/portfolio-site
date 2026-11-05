import { expect, test, type Page } from "@playwright/test";

async function openProject(page: Page) {
  await page.goto("/projects");
  await page.getByTestId("project-card").getByRole("button", { name: /sellpath/i }).click();
  const note = page.getByTestId("project-behind-story");
  await expect(note).toHaveAttribute("data-story-layout", "split");
  await expect.poll(() => note.evaluate(el => {
    for (let node: Element | null = el; node; node = node.parentElement) {
      if (node.getAnimations().some(animation => animation.playState === "running" || animation.pending)) return false;
    }
    return true;
  })).toBe(true);
  return note;
}

for (const width of [1000, 1440]) {
  test(`paper tab stays reachable and follows the sheet at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const note = await openProject(page);
    const toggle = page.getByRole("button", { name: "Switch to layered view" });
    await note.evaluate(el => window.scrollTo({ top: el.getBoundingClientRect().top + scrollY + 650, behavior: "instant" }));
    const readGeometry = () => note.evaluate(el => {
      const sheet = el.querySelector('[data-testid="project-story-overview"]')!.getBoundingClientRect();
      const back = el.querySelector('[aria-label^="Behind story"]')!.getBoundingClientRect();
      const button = document.querySelector('button[aria-label^="Switch to"]')!.getBoundingClientRect();
      return {
        sheet: { width: sheet.width, height: sheet.height, top: sheet.top + scrollY, right: sheet.right },
        backLeft: back.left,
        button: { x: button.x, y: button.y, width: button.width, height: button.height },
        scroll: scrollY,
      };
    });
    const split = await readGeometry();
    expect(split.button.y + split.button.height / 2).toBeCloseTo(450, 0);
    expect(split.button.width).toBeGreaterThanOrEqual(44);
    expect(split.button.height).toBeGreaterThanOrEqual(44);
    expect(split.button.x + split.button.width / 2).toBeCloseTo((split.sheet.right + split.backLeft) / 2, 0);

    // Coordinate clicks prove the tab is actually reachable without auto-scrolling it into view.
    await page.mouse.click(split.button.x + split.button.width / 2, split.button.y + split.button.height / 2);
    await expect(note).toHaveAttribute("data-story-layout", "layered");
    await expect.poll(async () => {
      const value = await readGeometry();
      return Math.abs(value.sheet.right - (split.sheet.right + split.sheet.width / 2 + 16));
    }).toBeLessThan(1);
    const layered = await readGeometry();
    expect(layered.sheet.width).toBe(split.sheet.width);
    expect(layered.sheet.height).toBe(split.sheet.height);
    expect(layered.scroll).toBe(split.scroll);
    expect(layered.button.y).toBeCloseTo(split.button.y, 0);
    expect(layered.button.x + layered.button.width / 2 - layered.sheet.right).toBeCloseTo(16, 0);
    await expect(page.getByRole("button", { name: "Switch to split view" })).toHaveAttribute("aria-pressed", "true");
    await page.screenshot({ path: test.info().outputPath("layered-tab.png") });

    await page.mouse.click(layered.button.x + 22, layered.button.y + 22);
    await expect(note).toHaveAttribute("data-story-layout", "split");
    await expect.poll(async () => Math.abs((await readGeometry()).button.x - split.button.x)).toBeLessThan(1);
    await expect(toggle).toBeFocused();
    await page.screenshot({ path: test.info().outputPath("split-tab.png") });
  });
}

test("paper tab supports keyboard, reduced motion, and stays within the paper's scroll range", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  const note = await openProject(page);
  const toggle = page.getByRole("button", { name: "Switch to layered view" });
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(note).toHaveAttribute("data-layout-animate", "false");
  await expect(page.getByRole("button", { name: "Switch to split view" })).toBeFocused();
  await expect(note.getByTestId("project-story-overview")).toHaveCSS("transition-duration", "0s");
  await page.keyboard.press("Space");
  await expect(note).toHaveAttribute("data-story-layout", "split");
  await note.evaluate(el => {
    // Leave room below the paper so a fixed viewport control would fail the boundary check.
    const space = document.createElement("div");
    space.style.height = "100vh";
    document.body.append(space);
    window.scrollTo({ top: el.getBoundingClientRect().bottom + scrollY - 300, behavior: "instant" });
  });
  const bottom = await note.boundingBox();
  const button = await toggle.boundingBox();
  expect(bottom!.y + bottom!.height).toBeCloseTo(300, 0);
  expect(button!.y + button!.height).toBeLessThanOrEqual(bottom!.y + bottom!.height + 1);
});
