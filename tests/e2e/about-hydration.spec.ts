import { expect, test } from "@playwright/test";
import { COOKIE_SEEN_TRANSITIONS } from "../../lib/transition-cookies";

test("About hydrates consistently after navigation and reload", async ({ page, context, baseURL }) => {
  test.setTimeout(90_000);
  const hydrationErrors: string[] = [];
  page.on("console", message => {
    if (message.type() === "error" && /hydrat|server rendered HTML/i.test(message.text())) {
      hydrationErrors.push(message.text());
    }
  });
  page.on("pageerror", error => hydrationErrors.push(error.message));
  await context.addCookies([{
    name: COOKIE_SEEN_TRANSITIONS,
    value: encodeURIComponent("page:about,page:projects,page:contact"),
    url: baseURL!,
  }]);
  await page.goto("/about");

  for (const destination of ["Projects", "Contact", "Home"]) {
    await page.getByRole("link", { name: destination, exact: true }).click();
    await page.getByRole("link", { name: "About Me", exact: true }).click();
    const word = page.getByRole("button", { name: "Show photo: Yonsei University", exact: true });
    await word.click();
    await expect(word).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await word.click();
    await expect(word).toHaveAttribute("aria-pressed", "true");
    const chapter = page.getByRole("list", { name: "Experiences" }).locator('button:not([data-photo-word])').first();
    await chapter.focus();
    await chapter.press("Space");
    await expect(chapter).toHaveAccessibleDescription(
      "Resume story. Use Left or Right arrow keys to select a chapter; Home or End to jump.",
    );
    expect(hydrationErrors).toEqual([]);
  }
});
