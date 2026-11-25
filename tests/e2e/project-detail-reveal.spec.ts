import { expect, test, type Locator } from "@playwright/test";

async function expectReadableContent(row: Locator, animated = false) {
  const transform = animated ? /^(?:none|matrix\(1, 0, 0, 1, 0, 0\))$/ : "none";
  await expect(row.locator(":scope > div").first()).toHaveCSS("opacity", "1");
  await expect(row.locator(":scope > div").first()).toHaveCSS("transform", transform);
  for (const media of await row.locator(":scope > figure").all()) {
    await expect(media).toHaveCSS("opacity", "1");
    await expect(media).toHaveCSS("transform", transform);
  }
}

for (const width of [1440, 390]) {
  test(`detail rows stay readable without IntersectionObserver at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    await page.addInitScript(() => {
      Object.defineProperty(window, "IntersectionObserver", { value: undefined, configurable: true });
    });
    await page.goto("/projects");
    await page.getByRole("button", { name: /sellpath/i }).click();
    const panel = page.getByTestId("project-detail-panel");
    await expect(panel).not.toHaveAttribute("data-row-reveal");
    const rows = page.getByTestId("project-detail-row");
    for (const row of await rows.all()) {
      await row.scrollIntoViewIfNeeded();
      // Wait for the existing parent entrance before evaluating row visibility.
      await expect(row.locator("..")).toHaveCSS("opacity", "1");
      await expectReadableContent(row);
    }
  });
}

test("tall detail rows reveal at their first small viewport intersection", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 600 });
  await page.addInitScript(() => {
    const NativeObserver = window.IntersectionObserver;
    window.IntersectionObserver = class extends NativeObserver {
      observe(target: Element) {
        if (target instanceof HTMLElement && target.matches("[data-detail-row-index]")) {
          target.style.minHeight = "3000px";
        }
        super.observe(target);
      }
    };
  });
  await page.goto("/projects");
  await page.getByRole("button", { name: /sellpath/i }).click();
  const panel = page.getByTestId("project-detail-panel");
  await expect(panel).toHaveAttribute("data-row-reveal", "enabled");
  const row = page.getByTestId("project-detail-row").nth(1);
  await row.scrollIntoViewIfNeeded();
  expect(await row.evaluate((element) => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(3000);
  await expect(row).toHaveAttribute("data-row-visibility", "visible");
  await expectReadableContent(row, true);
});

test("keyboard focus reveals a pending row and stays visible after blur", async ({ page }) => {
  await page.addInitScript(() => {
    const NativeObserver = window.IntersectionObserver;
    window.IntersectionObserver = class extends NativeObserver {
      observe(target: Element) {
        // Keep row reveal deliveries pending while retaining other observer owners.
        if (!target.matches("[data-detail-row-index]")) super.observe(target);
      }
    };
  });
  await page.goto("/projects");
  await page.getByRole("button", { name: /sellpath/i }).click();
  const row = page.getByTestId("project-detail-row").filter({ has: page.getByRole("button", { name: /view larger image/i }) }).first();
  await expect(row).toHaveAttribute("data-row-visibility", "hidden");
  const trigger = row.getByRole("button").first();
  await trigger.focus();
  await expect(row).toHaveAttribute("data-row-focus-revealed", "true");
  await expectReadableContent(row);
  await page.keyboard.press("Tab");
  await expect(trigger).not.toBeFocused();
  await expectReadableContent(row);
  await expect(row.locator(":scope > div").first()).toHaveCSS("animation-name", "none");
});

for (const width of [1440, 390]) {
  test(`detail reveals retain timing and do not replay on scrolling at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 600 });
    await page.goto("/projects");
    await page.getByRole("button", { name: /sellpath/i }).click();
    const rows = page.getByTestId("project-detail-row");
    for (const row of await rows.all()) {
      await row.scrollIntoViewIfNeeded();
      await expect(row).toHaveAttribute("data-row-visibility", "visible");
      const copy = row.locator(":scope > div").first();
      await expect(copy).toHaveCSS("animation-duration", "0.6s");
      await expect(copy).toHaveCSS("animation-timing-function", "ease");
      for (const media of await row.locator(":scope > figure").all()) {
        await expect(media).toHaveCSS("animation-delay", "0.12s");
      }
      await expectReadableContent(row, true);
    }
    const first = rows.first();
    await first.scrollIntoViewIfNeeded();
    expect(await first.locator(":scope > div").first().evaluate((element) => element.getAnimations().every((animation) => animation.playState === "finished"))).toBe(true);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(first.locator(":scope > div").first()).toHaveCSS("animation-name", "none");
    for (const row of await rows.all()) await expectReadableContent(row);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const restoredFrames = await page.evaluate(async () => {
      const samples: { opacity: string; animation: string }[][] = [];
      for (let frame = 0; frame < 24; frame++) {
        await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
        samples.push(Array.from(document.querySelectorAll("[data-detail-row-index] > div, [data-detail-row-index] > figure"), (element) => ({
          opacity: getComputedStyle(element).opacity,
          animation: getComputedStyle(element).animationName,
        })));
      }
      return samples;
    });
    expect(restoredFrames.flat().every((sample) => sample.opacity === "1" && sample.animation === "none")).toBe(true);
    await expect(page.getByTestId("project-detail-panel")).not.toHaveAttribute("data-row-reveal");
    await expectReadableContent(first);
  });
}


test("initial reduced motion leaves every row static and visible", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects");
  await page.getByRole("button", { name: /sellpath/i }).click();
  await expect(page.getByTestId("project-detail-panel")).not.toHaveAttribute("data-row-reveal");
  for (const row of await page.getByTestId("project-detail-row").all()) {
    await expect(row).toHaveAttribute("data-row-visibility", "visible");
    await expectReadableContent(row);
  }
});

for (const width of [1440, 390]) {
  for (const project of ["sellpath", "mimesis", "website", "dsskills"]) {
    test(`${project} design decisions stagger once at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 600 });
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(`/projects?project=${project}`);
      const decisions = page.getByTestId("project-ux-perspective").locator("section");
      await expect(decisions.first()).toBeAttached();
      for (const row of await decisions.all()) {
        await row.scrollIntoViewIfNeeded();
        await expect(row).toHaveAttribute("data-row-visibility", "visible");
        const title = row.locator("h3");
        const body = row.locator("p");
        await expect(title).toHaveCSS("animation-duration", "0.6s");
        await expect(title).toHaveCSS("animation-delay", "0s");
        await expect(body).toHaveCSS("animation-delay", "0.12s");
        await expect(body).toHaveCSS("opacity", "1");
        await expect(body).toHaveCSS("transform", /^(?:none|matrix\(1, 0, 0, 1, 0, 0\))$/);
      }
      await decisions.first().scrollIntoViewIfNeeded();
      expect(await decisions.first().locator("p").evaluate(el => el.getAnimations().every(animation => animation.playState === "finished"))).toBe(true);
      await page.emulateMedia({ reducedMotion: "reduce" });
      for (const row of await decisions.all()) {
        await expect(row.locator("p")).toHaveCSS("animation-name", "none");
        await expect(row.locator("p")).toHaveCSS("opacity", "1");
      }
    });
  }
}
