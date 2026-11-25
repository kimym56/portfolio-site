import { expect, test } from "@playwright/test";

for (const width of [320, 390]) {
  test(`mobile project header follows the reading hierarchy at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/projects?project=sellpath");
    await expect(page.getByRole("heading", { name: "Sellpath", exact: true })).toBeVisible();
    const elements = [
      page.getByRole("button", { name: "Back to work projects" }),
      page.getByRole("heading", { name: "Sellpath", exact: true }),
      page.getByRole("link", { name: "Visit project: Sellpath" }),
      page.getByTestId("project-detail-header-role"),
      page.locator("#sellpath-summary"),
    ];
    const boxes = await Promise.all(elements.map((element) => element.boundingBox()));
    for (let index = 1; index < boxes.length; index++) {
      expect(boxes[index]!.y).toBeGreaterThanOrEqual(boxes[index - 1]!.y + boxes[index - 1]!.height);
      expect(boxes[index]!.x).toBeCloseTo(boxes[0]!.x, 0);
    }
  });

  test(`project service note stays readable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/projects?project=sellpath");
    const note = page.getByText("* Now Worksine; service and UI changed after I left.");
    await expect(note).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const bounds = await note.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const rect = range.getBoundingClientRect();
      return { left: rect.left, right: rect.right, viewport: innerWidth };
    });
    expect(bounds.left).toBeGreaterThanOrEqual(0);
    expect(bounds.right).toBeLessThanOrEqual(bounds.viewport);
  });
}

test.describe("touch interactions", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("contact rows provide separate finger-sized targets", async ({ page }) => {
    await page.goto("/contact");
    const links = page.locator(".contact-link");
    await expect(links).toHaveCount(3);
    let previousBottom = 0;
    for (const link of await links.all()) {
      const box = (await link.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.y).toBeGreaterThanOrEqual(previousBottom);
      previousBottom = box.y + box.height;
    }
  });

  test("opening a project below the fold starts at its title", async ({ page }) => {
    await page.goto("/projects");
    await page.getByRole("button", { name: "Side Projects", exact: true }).tap();
    const project = page.getByRole("button", { name: /^Website/ });
    await project.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await project.tap();
    await expect(page.getByRole("heading", { name: "Website", exact: true })).toBeInViewport();
    await expect(page.getByRole("button", { name: "Back to side projects" })).toBeInViewport();
    await page.goBack();
    await expect(page.getByRole("button", { name: "Side Projects", exact: true })).toHaveAttribute("aria-pressed", "true");
  });
});
