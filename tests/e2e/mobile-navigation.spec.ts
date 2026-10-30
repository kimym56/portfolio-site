import { expect, test } from "@playwright/test";

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`mobile menu content fades with a steady header (${reducedMotion})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion });
    await page.goto("/contact");
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();

    for (let opening = 0; opening < 2; opening++) {
      const result = await page.evaluate(async () => {
        const toggle = document.querySelector('[aria-label="Open menu"]') as HTMLButtonElement;
      toggle.focus();
      toggle.click();
        const dialog = document.querySelector("#site-mobile-menu") as HTMLDialogElement;
        while (!dialog.open) await new Promise(requestAnimationFrame);
        // Force style resolution while the real entrance transition is running.
        const body = dialog.querySelector("nav")!.parentElement!;
        const top = dialog.firstElementChild!;
        const animations = body.getAnimations();
        const animation = animations[0];
        if (!animation) return { animated: false };
        animation.pause();
        const samples = [0, 45, 90, 180].map((time) => {
          animation.currentTime = time;
          return {
            opacity: Number(getComputedStyle(body).opacity),
            transform: getComputedStyle(body).transform,
            headerOpacity: getComputedStyle(top).opacity,
            dialogOpacity: getComputedStyle(dialog).opacity,
          };
        });
        const style = getComputedStyle(body);
        // Close mid-fade, then reopen to catch stale animation/overlay state.
        animation.currentTime = 45;
        return {
          animated: true,
          separateBody: body !== dialog,
          duration: animation.effect!.getTiming().duration,
          easing: style.transitionTimingFunction,
          dialogAnimations: dialog.getAnimations().length,
          surfaceBackground: style.backgroundColor,
          surfaceBlur: style.backdropFilter,
          dialogBackground: getComputedStyle(dialog).backgroundColor,
          backdropBackground: getComputedStyle(dialog, "::backdrop").backgroundColor,
          samples,
        };
      });
      expect(result.animated).toBe(true);
      expect(result.separateBody).toBe(true);
      expect(result.duration).toBe(180);
      expect(result.easing).toBe("ease");
      expect(result.dialogAnimations).toBe(0);
      expect(result.surfaceBackground).toMatch(/(?:\/ 0\.8\)|, 0\.8\))/);
      expect(result.surfaceBlur).toBe("blur(20px)");
      expect(result.dialogBackground).toBe("rgba(0, 0, 0, 0)");
      expect(result.backdropBackground).toBe("rgba(0, 0, 0, 0)");
      expect(result.samples!.map(({ opacity }) => opacity)).toEqual([
        0, expect.any(Number), expect.any(Number), 1,
      ]);
      expect(result.samples![1].opacity).toBeGreaterThan(0.3);
      expect(result.samples![1].opacity).toBeLessThan(0.5);
      expect(result.samples![2].opacity).toBeGreaterThan(0.75);
      expect(result.samples![2].opacity).toBeLessThan(0.85);
      for (const sample of result.samples!) {
        expect(sample.transform).toBe("none");
        expect(sample.headerOpacity).toBe("1");
        expect(sample.dialogOpacity).toBe("1");
      }
      await page.getByRole("button", { name: "Close menu" }).click();
      await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
    }

    await page.getByRole("button", { name: "Open menu" }).click();
    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
  });
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`mobile menu bars morph into a close icon (${reducedMotion})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.emulateMedia({ reducedMotion });
    await page.goto("/contact");
    await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
    const opening = await page.evaluate(async () => {
      const toggle = document.querySelector('[aria-label="Open menu"]') as HTMLButtonElement;
      toggle.focus();
      toggle.click();
      const dialog = document.querySelector("#site-mobile-menu") as HTMLDialogElement;
      while (!dialog.open) await new Promise(requestAnimationFrame);
      return [...dialog.querySelectorAll('[aria-label="Close menu"] svg rect')].map((bar) => {
        const animation = bar.getAnimations()[0];
        const style = getComputedStyle(bar);
        const samples = animation ? [0, 80, 160].map((time) => {
          animation.pause();
          animation.currentTime = time;
          return getComputedStyle(bar).transform;
        }) : [style.transform];
        return {
          duration: animation?.effect?.getTiming().duration,
          easing: style.transitionTimingFunction,
          samples,
        };
      });
    });
    expect(opening).toHaveLength(2);
    for (const [index, bar] of opening.entries()) {
      if (reducedMotion === "reduce") {
        expect(bar.duration).toBeUndefined();
      } else {
        expect(bar.duration).toBe(160);
        expect(bar.easing).toBe("cubic-bezier(0.25, 0.46, 0.45, 0.94)");
        expect(bar.samples[0]).toBe(`matrix(1, 0, 0, 1, 0, ${index === 0 ? -3.5 : 3.5})`);
        expect(bar.samples[1]).not.toBe(bar.samples[0]);
        expect(bar.samples[1]).not.toBe(bar.samples[2]);
      }
      expect(bar.samples.at(-1)).toBe(index === 0
        ? "matrix(0.707107, 0.707107, -0.707107, 0.707107, 0, 0)"
        : "matrix(0.707107, -0.707107, 0.707107, 0.707107, 0, 0)");
    }

    const closing = await page.evaluate(async () => {
      const dialog = document.querySelector("#site-mobile-menu") as HTMLDialogElement;
      const body = dialog.querySelector("nav")!.parentElement!;
      const bars = [...dialog.querySelectorAll('[aria-label="Close menu"] rect')];
      for (const animation of dialog.getAnimations({ subtree: true })) animation.finish();
      getComputedStyle(body).getPropertyValue("opacity");
      (dialog.querySelector('[aria-label="Close menu"]') as HTMLButtonElement).click();
      while (dialog.open && dialog.dataset.closing !== "true") await new Promise(requestAnimationFrame);
      const fade = body.getAnimations()[0];
      fade?.pause();
      const opacity = fade ? [0, 90, 180].map((time) => {
        fade.currentTime = time;
        return Number(getComputedStyle(body).opacity);
      }) : [];
      return {
        open: dialog.open,
        modal: dialog.matches(":modal"),
        scrollLock: getComputedStyle(document.documentElement).overflow,
        duration: fade?.effect?.getTiming().duration,
        opacity,
        bars: bars.map((bar) => {
          const animation = bar.getAnimations()[0];
          animation?.pause();
          const samples = animation ? [0, 80, 160].map((time) => {
            animation.currentTime = time;
            return getComputedStyle(bar).transform;
          }) : [getComputedStyle(bar).transform];
          return { duration: animation?.effect?.getTiming().duration, samples };
        }),
      };
    });
    expect(closing.open).toBe(true);
    expect(closing.modal).toBe(true);
    expect(closing.scrollLock).toBe("hidden");
    expect(closing.duration).toBe(180);
    expect(closing.opacity[0]).toBe(1);
    expect(closing.opacity[1]).toBeGreaterThan(0.15);
    expect(closing.opacity[1]).toBeLessThan(0.25);
    expect(closing.opacity[2]).toBe(0);
    expect(closing.bars).toHaveLength(2);
    for (const [index, bar] of closing.bars.entries()) {
      expect(bar.duration).toBe(reducedMotion === "reduce" ? undefined : 160);
      if (reducedMotion !== "reduce") {
        expect(bar.samples[1]).not.toBe(bar.samples[0]);
        expect(bar.samples[1]).not.toBe(bar.samples[2]);
      }
      expect(bar.samples.at(-1)).toBe(`matrix(1, 0, 0, 1, 0, ${index === 0 ? -3.5 : 3.5})`);
    }
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
    await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  });
}

test("mobile menu retargets a partial entrance and cancels closing on reopen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contact");
  await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();
  await page.clock.install();
  const result = await page.evaluate(async () => {
    const toggle = document.querySelector('[aria-label="Open menu"]') as HTMLButtonElement;
    toggle.focus();
    toggle.click();
    const dialog = document.querySelector("#site-mobile-menu") as HTMLDialogElement;
    while (!dialog.open) await new Promise(requestAnimationFrame);
    const body = dialog.querySelector("nav")!.parentElement!;
    const entrance = body.getAnimations()[0];
    entrance.pause();
    entrance.currentTime = 45;
    const before = Number(getComputedStyle(body).opacity);
    (dialog.querySelector("button") as HTMLButtonElement).click();
    while (dialog.dataset.closing !== "true") await new Promise(requestAnimationFrame);
    const exit = body.getAnimations()[0];
    exit.pause();
    exit.currentTime = 0;
    const after = Number(getComputedStyle(body).opacity);
    (dialog.querySelector("button") as HTMLButtonElement).click();
    while (dialog.dataset.closing === "true") await new Promise(requestAnimationFrame);
    for (const animation of body.getAnimations()) animation.finish();
    return { before, after };
  });
  expect(result.before).toBeGreaterThan(0.3);
  expect(result.after).toBeCloseTo(result.before, 4);
  await page.clock.runFor(250);
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await page.clock.runFor(180);
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
});

for (const width of [320, 390, 768]) {
  test(`mobile navigation stays in one row at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/contact");

    const header = page.getByRole("banner");
    const logo = header.getByRole("link", { name: "YMKim" });
    const toggle = header.getByRole("button", { name: "Open menu" });
    const nav = header.getByRole("navigation", { name: "Primary" });
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(nav).toBeHidden();
    await expect(header.getByRole("button", { name: "Toggle color theme" })).toBeHidden();

    const logoBox = (await logo.boundingBox())!;
    const toggleBox = (await toggle.boundingBox())!;
    expect(logoBox.x).toBeLessThan(toggleBox.x);
    expect(Math.abs(logoBox.y + logoBox.height / 2 - toggleBox.y - toggleBox.height / 2)).toBeLessThan(1);
    const collapsedHeight = (await header.boundingBox())!.height;

    await toggle.click();
    const dialog = page.getByRole("dialog", { name: "Menu" });
    await expect(dialog).toBeVisible();
    const dialogBox = (await dialog.boundingBox())!;
    expect(dialogBox).toEqual({ x: 0, y: 0, width, height: 844 });
    await expect(header).toHaveJSProperty("offsetHeight", collapsedHeight);
    const close = header.getByRole("button", { name: "Close menu" });
    await expect(close).toHaveAttribute("aria-expanded", "true");
    await expect(nav.getByRole("link")).toHaveCount(4);
    for (const link of await nav.getByRole("link").all()) {
      await expect(link).toBeVisible();
    }
    await expect(header.getByRole("button", { name: "Toggle color theme" })).toBeVisible();
    const themeBox = (await dialog.getByRole("button", { name: "Toggle color theme" }).boundingBox())!;
    expect(Math.abs(themeBox.x + themeBox.width - toggleBox.x - toggleBox.width)).toBeLessThan(1);
    await close.focus();
    await page.keyboard.press("Shift+Tab");
    expect(await page.evaluate(() => document.activeElement?.closest("dialog") !== null)).toBe(true);
    await close.click();
    await expect(nav).toBeHidden();

    await toggle.click();
    await nav.getByRole("link").first().focus();
    await page.keyboard.press("Escape");
    await expect(nav).toBeHidden();
    await expect(toggle).toBeFocused();

    await toggle.click();
    await nav.getByRole("link", { name: "Contact", exact: true }).click();
    await expect(nav).toBeHidden();
    await expect(header).toHaveJSProperty("offsetHeight", collapsedHeight);

    await toggle.click();
    await nav.getByRole("link", { name: "Projects", exact: true }).click();
    await expect(page).toHaveURL(/\/projects$/);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(nav).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("desktop navigation remains visible without a menu toggle", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/contact");
  const header = page.getByRole("banner");
  await expect(header.getByRole("navigation", { name: "Primary" })).toBeVisible();
  await expect(header.getByRole("button", { name: "Toggle color theme" })).toBeVisible();
  await expect(header.getByRole("button", { name: "Open menu" })).toBeHidden();
});
