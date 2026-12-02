import { expect, test } from "@playwright/test";

test("paper optics follow the site theme and enhanced readability preserves geometry and tuning", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => localStorage.setItem("site_theme", "light"));
  await page.goto("/previews/mosu-paper-menu.html");
  const reference = await page.evaluate(() => {
    const top = document.querySelector('.sheet-top')!;
    const bottom = document.querySelector('.sheet-bottom')!;
    return {
      gradient: getComputedStyle(top).backgroundImage, filter: getComputedStyle(top).backdropFilter,
      shadow: getComputedStyle(top).boxShadow, ink: getComputedStyle(top).color,
      grain: getComputedStyle(top, "::before").opacity, fibers: getComputedStyle(top, "::after").backgroundImage,
      paper: getComputedStyle(bottom).backgroundColor, backShadow: getComputedStyle(bottom).boxShadow,
      backInk: getComputedStyle(document.querySelector('.wine-pairing')!).color,
      background: getComputedStyle(document.querySelector('.desk')!).backgroundColor,
    };
  });
  await page.goto("/projects?project=sellpath");
  const dev = page.getByRole("button", { name: "Toggle dev features" });
  if (await dev.getAttribute("aria-pressed") !== "true") await dev.click();
  const panel = page.getByTestId("project-paper-controls");
  await panel.locator("summary").click();
  const mode = panel.getByLabel("Enhanced stacked readability");
  await expect(mode).not.toBeChecked();
  const note = page.getByTestId("project-papers");
  const readGeometryAndTypography = (el: Element) => [...el.querySelectorAll('[data-testid="project-overview"], h3, p, figure, img')].map(element => {
    const css = getComputedStyle(element);
    return { width: css.width, height: css.height, padding: css.padding, margin: css.margin,
      transform: css.transform, family: css.fontFamily, size: css.fontSize, line: css.lineHeight };
  });
  for (const layout of ["split", "layered"]) {
    if (layout === "layered") await page.getByRole("button", { name: "Switch to layered view" }).click();
    const actual = await note.evaluate(el => {
      const top = el.querySelector('[data-testid="project-paper-veil"]')!;
      const frontInk = el.querySelector('[data-testid="project-overview"]')!;
      const bottom = el.querySelector('[class*="perspectiveSurface"]')!;
      return {
        gradient: getComputedStyle(top).backgroundImage, filter: getComputedStyle(top).backdropFilter,
        shadow: getComputedStyle(frontInk).boxShadow, ink: getComputedStyle(frontInk).color,
        grain: getComputedStyle(top, "::before").opacity, fibers: getComputedStyle(top, "::after").backgroundImage,
        paper: getComputedStyle(bottom, "::after").backgroundColor, backShadow: getComputedStyle(bottom, "::after").boxShadow,
        backInk: getComputedStyle(el.querySelector('[data-testid="project-ux-perspective"] p')!).color,
        background: getComputedStyle(el.querySelector('[data-testid="project-paper-stage"]')!).backgroundColor,
      };
    });
    expect(actual).toEqual(reference);
    await expect(note.getByTestId("project-paper-veil")).toHaveCSS("opacity", "1");
    await expect(note.getByTestId("project-paper-surface")).toHaveCSS("opacity", "0");
    const geometry = await note.evaluate(readGeometryAndTypography);
    await mode.check();
    expect(await note.evaluate(readGeometryAndTypography)).toEqual(geometry);
    await expect(note.getByTestId("project-overview")).toHaveCSS("color", "rgb(35, 33, 30)");
    await mode.uncheck();
    await page.getByRole("button", { name: "Toggle color theme" }).click();
    await expect(note.getByTestId("project-overview")).toHaveCSS("color", "rgb(233, 235, 227)");
    await expect(note.getByTestId("project-ux-perspective").locator("p").first()).toHaveCSS("color", "rgb(220, 194, 175)");
    await expect(note.getByTestId("project-overview").locator("figcaption").first()).toHaveCSS("color", "rgb(188, 193, 179)");
    await expect(note.getByTestId("project-paper-stage")).toHaveCSS("background-color", "rgb(21, 21, 20)");
    await expect(note.locator('[class*="perspectiveSurface"]')).toHaveCSS("--paper", "#2b2a27");
    await expect(panel.getByLabel("Front-sheet ink", { exact: true })).toHaveValue("#e9ebe3");
    await expect(panel.getByLabel("Backing paper", { exact: true })).toHaveValue("#2b2a27");
    await mode.check();
    await expect(note.getByTestId("project-overview")).toHaveCSS("color", "rgb(233, 235, 227)");
    await mode.uncheck();
    await expect(note.getByTestId("project-overview")).toHaveCSS("color", "rgb(233, 235, 227)");
    await page.getByRole("button", { name: "Toggle color theme" }).click();
  }
  const blur = panel.getByLabel("Backdrop blur", { exact: true });
  await blur.focus();
  await blur.press("Home");
  await blur.press("ArrowRight");
  await mode.check();
  await expect(blur).toHaveValue("0.05");
  await expect(note.getByTestId("project-paper-veil")).toHaveCSS("backdrop-filter", "blur(0.05px) contrast(1)");
  await panel.getByRole("button", { name: "Reset defaults" }).click();
  await expect(mode).not.toBeChecked();
  await expect(note).not.toHaveAttribute("data-paper-treatment");
  await expect(note.getByTestId("project-paper-veil")).toHaveCSS("backdrop-filter", "blur(0.3px) contrast(0.96)");
});

test("dev slow motion keeps paper travel and effect fades synchronized and resets to normal", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projects?project=sellpath");
  const dev = page.getByRole("button", { name: "Toggle dev features" });
  if (await dev.getAttribute("aria-pressed") !== "true") await dev.click();
  const panel = page.getByTestId("project-paper-controls");
  await panel.locator("summary").click();
  await panel.getByLabel("Enhanced stacked readability").check();
  const speed = panel.getByLabel("Animation speed");
  await speed.selectOption("5");
  await page.getByRole("button", { name: "Switch to layered view" }).click();
  const note = page.getByTestId("project-papers");
  const veil = note.getByTestId("project-paper-veil");
  await expect(note.getByTestId("project-overview")).toHaveCSS("transition-duration", "3s");
  await expect(veil).toHaveCSS("transition-duration", "3s, 2.84s, 2.84s, 2.84s");
  await expect(veil).toHaveCSS("transition-delay", "0s, 0.16s, 0.16s, 0.16s");
  const midpoint = await note.evaluate(el => {
    const animations = el.getAnimations({ subtree: true }).filter(animation => animation instanceof CSSTransition);
    animations.forEach(animation => { animation.pause(); animation.currentTime = 1500; });
    const veil = Number(getComputedStyle(el.querySelector('[data-testid="project-paper-veil"]')!).opacity);
    const surface = Number(getComputedStyle(el.querySelector('[data-testid="project-paper-surface"]')!).opacity);
    animations.forEach(animation => animation.finish());
    return { veil, surface };
  });
  expect(midpoint.veil).toBeGreaterThan(0);
  expect(midpoint.veil).toBeLessThan(1);
  expect(midpoint.veil + midpoint.surface).toBeCloseTo(1, 3);
  await speed.selectOption("10");
  await expect(note.getByTestId("project-overview")).toHaveCSS("transition-duration", "6s");
  await panel.getByRole("button", { name: "Reset defaults" }).click();
  await expect(speed).toHaveValue("1");
  await expect(note.getByTestId("project-overview")).toHaveCSS("transition-duration", "0.6s");
  await speed.selectOption("5");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Switch to split view" }).click();
  await expect(note.getByTestId("project-overview")).toHaveCSS("transition-duration", "0s");
});

test("dev paper controls update the live sheets, export values, and reset without changing layout", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce", colorScheme: "light" });
  await page.goto("/projects?project=sellpath");
  await page.evaluate(() => document.documentElement.dataset.theme = "light");
  const dev = page.getByRole("button", { name: "Toggle dev features" });
  if (await dev.getAttribute("aria-pressed") !== "true") await dev.click();
  const panel = page.getByTestId("project-paper-controls");
  await expect(panel).toBeVisible();
  await page.getByRole("button", { name: "Switch to layered view" }).click();
  await panel.locator("summary").click();
  await panel.getByLabel("Enhanced stacked readability").check();
  const note = page.getByTestId("project-papers");
  const sheet = note.getByTestId("project-paper-veil");
  const originalSize = await sheet.evaluate(el => ({ width: el.clientWidth, height: el.clientHeight }));
  const ink = page.getByTestId("project-ux-perspective").locator("p").first();
  const originalInk = await ink.evaluate(el => getComputedStyle(el).color);
  const originalSurface = await sheet.evaluate(el => getComputedStyle(el).backgroundImage);
  await panel.getByLabel("Back-sheet ink", { exact: true }).evaluate(el => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(el, "#2357a1");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(ink).toHaveCSS("color", "rgb(35, 87, 161)");
  const opacity = panel.getByLabel("Vellum upper opacity", { exact: true });
  await opacity.focus();
  await opacity.press("Home");
  await opacity.press("ArrowRight");
  await expect(opacity).toHaveValue("0.01");
  await expect(sheet).toHaveCSS("background-image", /rgba\(252, 250, 246, 0.01\)/);
  const blur = panel.getByLabel("Backdrop blur", { exact: true });
  await blur.focus();
  await blur.press("Home");
  await blur.press("ArrowRight");
  await expect(sheet).toHaveCSS("backdrop-filter", "blur(0.05px) contrast(1)");
  expect(await sheet.evaluate(el => ({ width: el.clientWidth, height: el.clientHeight }))).toEqual(originalSize);
  await panel.getByRole("button", { name: "Copy values" }).click();
  const exported = JSON.parse(await panel.getByLabel("Paper values JSON").inputValue());
  expect(exported.values.storyInk).toBe("#2357a1");
  expect(exported.values.topOpacity).toBe("0.01");
  await panel.getByRole("button", { name: "Reset defaults" }).click();
  await expect(ink).toHaveCSS("color", originalInk);
  await expect(sheet).toHaveCSS("background-image", originalSurface);
  await expect(sheet).toHaveCSS("backdrop-filter", "blur(0.3px) contrast(0.96)");
  await expect(opacity).toHaveValue("0.45");
  await expect(sheet).toHaveCSS("background-image", /rgba\(252, 250, 246, 0.45\)/);
  await panel.locator("summary").click();
  await page.getByRole("button", { name: "Switch to split view" }).click();
  await expect(sheet).toHaveCSS("backdrop-filter", "blur(0.3px) contrast(0.96)");
  await expect(sheet).toHaveCSS("background-image", /rgba\(252, 250, 246, 0.45\)/);
  await panel.locator("summary").click();
  await expect(opacity).toHaveValue("0.45");
  await dev.click();
  await expect(panel).toBeHidden();
  await dev.click();
  await expect(panel).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  const box = await panel.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  expect(box!.height).toBeLessThan(844 / 2);
  await page.reload();
  await expect(page.getByTestId("project-paper-veil")).toHaveCSS("backdrop-filter", "blur(0.3px) contrast(0.96)");
});
