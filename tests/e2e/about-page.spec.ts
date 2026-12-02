import { expect, test } from "@playwright/test";

test("about page renders heading and chapter content", async ({ page }) => {
  await page.goto("/about");

  await expect(page.getByRole("heading", { name: "About Me" })).toBeVisible();
  await expect(page.getByText("YongMin Kim, based in Seoul, South Korea.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Show photo: Yonsei University" }),
  ).toBeVisible();
});

test("about first in-site visit uses animated markup once", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "About Me" }).click();

  await expect(page).toHaveURL(/\/about$/);
  await expect(page.locator("[data-page-reveal='animated']")).toHaveCount(1, { timeout: 15000 });

  await page.getByRole("link", { name: "YMKim" }).click();
  await page.getByRole("link", { name: "About Me" }).click();

  await expect(page.locator("[data-page-reveal='animated']")).toHaveCount(0);
});
