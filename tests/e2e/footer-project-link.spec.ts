import { expect, test } from "@playwright/test";

for (const width of [390, 1440]) {
  test(`footer opens the Website case study at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/contact");
    const link = page.getByRole("contentinfo").getByRole("link", { name: "Behind this site" });
    await link.click();
    await expect(page).toHaveURL(/\/projects\?project=website$/);
    await expect(page.getByRole("heading", { name: "Website", exact: true })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { name: "Website", exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Back to side projects" }).click();
    await expect(page.getByRole("button", { name: "Side Projects", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page).toHaveURL(/\/projects$/);

    // Reusing the footer from the Projects page must reopen the same case study.
    await link.click();
    await expect(page.getByRole("heading", { name: "Website", exact: true })).toBeVisible();
    await page.goBack();
    await expect(page.getByTestId("project-filter")).toHaveAttribute("data-view", "list");
    await page.goForward();
    await expect(page.getByRole("heading", { name: "Website", exact: true })).toBeVisible();
  });
}

test("unknown project links fall back to the project list", async ({ page }) => {
  await page.goto("/projects?project=missing");
  await expect(page.getByTestId("project-filter")).toHaveAttribute("data-view", "list");
  await expect(page.getByTestId("project-card").getByRole("button", { name: /Sellpath/ })).toBeVisible();
});
