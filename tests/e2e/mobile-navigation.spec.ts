import { expect, test } from "@playwright/test";

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`mobile menu content reveals with a steady header (${reducedMotion})`, async ({ page }) => {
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
        const backdrop = dialog.lastElementChild!;
        const animations = body.getAnimations() as CSSTransition[];
        const opacityAnim = animations.find((a) => a.transitionProperty === "opacity") ?? animations[0];
        const clipAnim = animations.find((a) => a.transitionProperty === "clip-path");
        if (!opacityAnim) return { animated: false };
        opacityAnim.pause();
        const opacityDuration = Number(opacityAnim.effect!.getTiming().duration);
        const samples = [0, opacityDuration / 2, opacityDuration].map((time) => {
          opacityAnim.currentTime = time;
          return {
            opacity: Number(getComputedStyle(body).opacity),
            transform: getComputedStyle(body).transform,
            headerOpacity: getComputedStyle(top).opacity,
            dialogOpacity: getComputedStyle(dialog).opacity,
          };
        });
        const clipDuration = clipAnim ? Number(clipAnim.effect!.getTiming().duration) : null;
        if (clipAnim) {
          clipAnim.pause();
          clipAnim.currentTime = 0;
        }
        const clipStart = getComputedStyle(body).clipPath;
        if (clipAnim) {
          clipAnim.currentTime = clipDuration!;
        }
        const clipEnd = getComputedStyle(body).clipPath;
        const linkDelays = [...dialog.querySelectorAll("nav a")].map((link) =>
          getComputedStyle(link).transitionDelay,
        );
        const style = getComputedStyle(body);
        const backdropStyle = getComputedStyle(backdrop);
        // Close mid-fade, then reopen to catch stale animation/overlay state.
        opacityAnim.currentTime = opacityDuration * 0.25;
        return {
          animated: true,
          separateBody: body !== dialog,
          opacityDuration,
          clipDuration,
          clipStart,
          clipEnd,
          linkDelays,
          dialogAnimations: dialog.getAnimations().length,
          surfaceBackground: style.backgroundColor,
          backdropVeilBackground: backdropStyle.backgroundColor,
          backdropVeilBlur: backdropStyle.backdropFilter,
          dialogBackground: getComputedStyle(dialog).backgroundColor,
          backdropBackground: getComputedStyle(dialog, "::backdrop").backgroundColor,
          samples,
        };
      });
      expect(result.animated).toBe(true);
      expect(result.separateBody).toBe(true);
      if (reducedMotion === "reduce") {
        expect(result.opacityDuration).toBe(180);
        expect(result.clipDuration).toBeNull();
        expect(result.clipStart).toBe("none");
        expect(result.linkDelays).toEqual(["0s", "0s", "0s", "0s"]);
      } else {
        expect(result.opacityDuration).toBe(110);
        expect(result.clipDuration).toBe(422);
        expect(result.clipStart).toContain("100%");
        expect(result.clipEnd).not.toContain("100%");
        expect(result.linkDelays).toEqual(["0.2s", "0.22s", "0.24s", "0.26s"]);
      }
      expect(result.dialogAnimations).toBe(0);
      expect(result.surfaceBackground).toBe("rgb(251, 251, 250)");
      expect(result.backdropVeilBackground).toMatch(/(?:\/ 0\.42\)|, 0\.42\))/);
      expect(result.backdropVeilBlur).toBe("blur(20px)");
      expect(result.dialogBackground).toBe("rgba(0, 0, 0, 0)");
      expect(result.backdropBackground).toBe("rgba(0, 0, 0, 0)");
      expect(result.samples!.map(({ opacity }) => opacity)).toEqual([
        0, expect.any(Number), 1,
      ]);
      expect(result.samples![1].opacity).toBeGreaterThanOrEqual(0.45);
      expect(result.samples![1].opacity).toBeLessThan(1);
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
      return [...dialog.querySelectorAll('[aria-label="Close menu"] svg g')].map((wrap) => {
        const bar = wrap.querySelector("rect")!;
        const wrapAnim = wrap.getAnimations()[0];
        const barAnim = bar.getAnimations()[0];
        const wrapTiming = wrapAnim?.effect?.getTiming();
        const barTiming = barAnim?.effect?.getTiming();
        const wrapSamples = wrapAnim ? [0, 60, 120].map((time) => {
          wrapAnim.pause();
          wrapAnim.currentTime = time;
          return getComputedStyle(wrap).transform;
        }) : [getComputedStyle(wrap).transform];
        const barSamples = barAnim ? [0, 120, 180, 240].map((time) => {
          barAnim.pause();
          barAnim.currentTime = time;
          return getComputedStyle(bar).transform;
        }) : [getComputedStyle(bar).transform];
        return {
          wrapDuration: wrapTiming?.duration,
          wrapDelay: wrapTiming?.delay,
          wrapEasing: getComputedStyle(wrap).transitionTimingFunction,
          wrapSamples,
          barDuration: barTiming?.duration,
          barDelay: barTiming?.delay,
          barEasing: getComputedStyle(bar).transitionTimingFunction,
          barSamples,
        };
      });
    });
    expect(opening).toHaveLength(2);
    for (const [index, part] of opening.entries()) {
      if (reducedMotion === "reduce") {
        expect(part.wrapDuration).toBeUndefined();
        expect(part.barDuration).toBeUndefined();
      } else {
        expect(part.wrapDuration).toBe(120);
        expect(part.wrapDelay).toBe(0);
        expect(part.wrapEasing).toBe("ease-in");
        expect(part.wrapSamples[0]).toBe(`matrix(1, 0, 0, 1, 0, ${index === 0 ? -3.5 : 3.5})`);
        expect(part.wrapSamples[1]).not.toBe(part.wrapSamples[0]);
        expect(part.wrapSamples[1]).not.toBe(part.wrapSamples[2]);

        expect(part.barDuration).toBe(120);
        expect(part.barDelay).toBe(120);
        expect(part.barEasing).toBe("ease-out");
        expect(part.barSamples[0]).toBe("matrix(1, 0, 0, 1, 0, 0)");
        expect(part.barSamples[1]).toBe("matrix(1, 0, 0, 1, 0, 0)");
        expect(part.barSamples[2]).not.toBe(part.barSamples[1]);
        expect(part.barSamples[2]).not.toBe(part.barSamples[3]);
      }
      expect(part.wrapSamples.at(-1)).toBe("matrix(1, 0, 0, 1, 0, 0)");
      expect(part.barSamples.at(-1)).toBe(index === 0
        ? "matrix(0.707107, 0.707107, -0.707107, 0.707107, 0, 0)"
        : "matrix(0.707107, -0.707107, 0.707107, 0.707107, 0, 0)");
    }

    const closing = await page.evaluate(async () => {
      const dialog = document.querySelector("#site-mobile-menu") as HTMLDialogElement;
      const body = dialog.querySelector("nav")!.parentElement!;
      const wraps = [...dialog.querySelectorAll('[aria-label="Close menu"] svg g')];
      for (const animation of dialog.getAnimations({ subtree: true })) {
        if (animation instanceof CSSTransition) animation.finish();
      }
      getComputedStyle(body).getPropertyValue("opacity");
      (dialog.querySelector('[aria-label="Close menu"]') as HTMLButtonElement).click();
      while (dialog.open && dialog.dataset.closing !== "true") await new Promise(requestAnimationFrame);
      const bodyAnims = body.getAnimations() as CSSTransition[];
      const fade = bodyAnims.find((a) => a.transitionProperty === "opacity");
      const clip = bodyAnims.find((a) => a.transitionProperty === "clip-path");
      fade?.pause();
      const fadeTiming = fade?.effect?.getTiming();
      const fadeDelay = Number(fadeTiming?.delay ?? 0);
      const fadeDuration = Number(fadeTiming?.duration ?? 0);
      const opacity = fade ? [0, fadeDelay + fadeDuration / 2, fadeDelay + fadeDuration].map((time) => {
        fade.currentTime = time;
        return Number(getComputedStyle(body).opacity);
      }) : [];
      const closeLinkDelays = [...dialog.querySelectorAll("nav a")].map((link) =>
        getComputedStyle(link).transitionDelay,
      );
      const closeLinkDurations = [...dialog.querySelectorAll("nav a")].map((link) =>
        getComputedStyle(link).transitionDuration,
      );
      return {
        open: dialog.open,
        modal: dialog.matches(":modal"),
        scrollLock: getComputedStyle(document.documentElement).overflow,
        duration: fadeDuration,
        delay: fadeDelay,
        clipDuration: clip ? Number(clip.effect!.getTiming().duration) : null,
        clipDelay: clip ? Number(clip.effect!.getTiming().delay) : null,
        closeLinkDelays,
        closeLinkDurations,
        opacity,
        bars: wraps.map((wrap) => {
          const bar = wrap.querySelector("rect")!;
          const wrapAnim = wrap.getAnimations()[0];
          const barAnim = bar.getAnimations()[0];
          wrapAnim?.pause();
          barAnim?.pause();
          const barSamples = barAnim ? [0, 60, 120].map((time) => {
            barAnim.currentTime = time;
            return getComputedStyle(bar).transform;
          }) : [getComputedStyle(bar).transform];
          const wrapSamples = wrapAnim ? [0, 120, 180, 240].map((time) => {
            wrapAnim.currentTime = time;
            return getComputedStyle(wrap).transform;
          }) : [getComputedStyle(wrap).transform];
          return {
            barDuration: barAnim?.effect?.getTiming().duration,
            barDelay: barAnim?.effect?.getTiming().delay,
            barSamples,
            wrapDuration: wrapAnim?.effect?.getTiming().duration,
            wrapDelay: wrapAnim?.effect?.getTiming().delay,
            wrapSamples,
          };
        }),
      };
    });
    expect(closing.open).toBe(true);
    expect(closing.modal).toBe(true);
    expect(closing.scrollLock).toBe("hidden");
    if (reducedMotion === "reduce") {
      expect(closing.duration).toBe(180);
      expect(closing.delay).toBe(0);
      expect(closing.clipDuration).toBeNull();
      expect(closing.closeLinkDelays).toEqual(["0s", "0s", "0s", "0s"]);
    } else {
      expect(closing.duration).toBe(340);
      expect(closing.delay).toBe(160);
      expect(closing.clipDuration).toBe(422);
      expect(closing.clipDelay).toBe(80);
      expect(closing.closeLinkDelays).toEqual(["0s", "0s", "0s", "0s"]);
      expect(closing.closeLinkDurations).toEqual(["0.22s", "0.2s", "0.18s", "0.16s"]);
    }
    expect(closing.opacity[0]).toBe(1);
    expect(closing.opacity[1]).toBeGreaterThan(0.15);
    expect(closing.opacity[1]).toBeLessThan(0.85);
    expect(closing.opacity[2]).toBe(0);
    expect(closing.bars).toHaveLength(2);
    for (const [index, part] of closing.bars.entries()) {
      if (reducedMotion === "reduce") {
        expect(part.barDuration).toBeUndefined();
        expect(part.wrapDuration).toBeUndefined();
      } else {
        expect(part.barDuration).toBe(120);
        expect(part.barDelay).toBe(0);
        expect(part.barSamples[1]).not.toBe(part.barSamples[0]);
        expect(part.barSamples[1]).not.toBe(part.barSamples[2]);

        expect(part.wrapDuration).toBe(120);
        expect(part.wrapDelay).toBe(120);
        expect(part.wrapSamples[0]).toBe("matrix(1, 0, 0, 1, 0, 0)");
        expect(part.wrapSamples[1]).toBe("matrix(1, 0, 0, 1, 0, 0)");
        expect(part.wrapSamples[2]).not.toBe(part.wrapSamples[1]);
        expect(part.wrapSamples[2]).not.toBe(part.wrapSamples[3]);
      }
      expect(part.barSamples.at(-1)).toBe("matrix(1, 0, 0, 1, 0, 0)");
      expect(part.wrapSamples.at(-1)).toBe(`matrix(1, 0, 0, 1, 0, ${index === 0 ? -3.5 : 3.5})`);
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
    const entrance = (body.getAnimations() as CSSTransition[]).find((a) => a.transitionProperty === "opacity")!;
    entrance.pause();
    entrance.currentTime = 45;
    const before = Number(getComputedStyle(body).opacity);
    (dialog.querySelector("button") as HTMLButtonElement).click();
    while (dialog.dataset.closing !== "true") await new Promise(requestAnimationFrame);
    const exit = (body.getAnimations() as CSSTransition[]).find((a) => a.transitionProperty === "opacity")!;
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
  await page.clock.runFor(550);
  await expect(page.getByRole("dialog", { name: "Menu" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Close menu" })).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await page.clock.runFor(510);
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
    // The root's stable scrollbar gutter is outside the usable page width.
    const pageWidth = await page.evaluate(() => document.documentElement.getBoundingClientRect().width);
    expect(dialogBox).toEqual({ x: 0, y: 0, width: pageWidth, height: 844 });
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

test("mobile menu pointer open does not focus-ring the logo, while keyboard open focuses close", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contact");

  const openButton = page.getByRole("button", { name: "Open menu" });
  const dialog = page.getByRole("dialog", { name: "Menu" });

  // Open once and close with Escape so keyboard focus modality is active,
  // then reopen via pointer click to verify no focus border appears on the logo.
  await openButton.click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();

  await openButton.click();
  await expect(dialog).toBeVisible();
  const afterPointerOpen = await page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null;
    const dialogEl = document.querySelector("#site-mobile-menu") as HTMLElement | null;
    const logo = dialogEl?.querySelector('a[aria-label="YMKim"]') as HTMLElement | null;
    const closeBtn = dialogEl?.querySelector('button[aria-label="Close menu"]') as HTMLElement | null;
    return {
      activeId: active?.id ?? null,
      dialogOutline: dialogEl ? getComputedStyle(dialogEl).outlineStyle : null,
      logoFocused: active === logo,
      logoFocusVisible: logo?.matches(":focus-visible") ?? false,
      logoOutlineStyle: logo ? getComputedStyle(logo).outlineStyle : null,
      closeFocusVisible: closeBtn?.matches(":focus-visible") ?? false,
    };
  });
  expect(afterPointerOpen.activeId).toBe("site-mobile-menu");
  expect(afterPointerOpen.dialogOutline).toBe("none");
  expect(afterPointerOpen.logoFocused).toBe(false);
  expect(afterPointerOpen.logoFocusVisible).toBe(false);
  expect(afterPointerOpen.logoOutlineStyle).toBe("none");
  expect(afterPointerOpen.closeFocusVisible).toBe(false);

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(openButton).toBeFocused();

  // Keyboard activation should land directly on the Close button.
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Close menu" })).toBeFocused();
});

test("opening the mobile menu keeps the signature logo animation uninterrupted", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/contact");
  await expect(page.getByRole("button", { name: "Open menu" })).toBeVisible();

  // Wait partway through the autograph cycle so any reset or static swap would be obvious.
  await page.waitForTimeout(450);

  const result = await page.evaluate(async () => {
    const header = document.querySelector("header")!;
    const headerLogo = header.querySelector('a[aria-label="YMKim"] svg')!;
    const headerAnim = headerLogo.getAnimations()[0];
    const headerRect = headerLogo.getBoundingClientRect();
    const beforeStartTime = headerAnim?.startTime ?? null;
    const beforeCurrentTime = Number(headerAnim?.currentTime ?? 0);

    (header.querySelector('[aria-label="Open menu"]') as HTMLButtonElement).click();
    const dialog = document.querySelector("#site-mobile-menu") as HTMLDialogElement;
    while (!dialog.open) await new Promise(requestAnimationFrame);

    const dialogLogo = dialog.querySelector('a[aria-label="YMKim"] svg')!;
    const dialogAnim = dialogLogo.getAnimations()[0];
    const dialogRect = dialogLogo.getBoundingClientRect();

    return {
      headerHasAnim: Boolean(headerAnim),
      dialogHasAnim: Boolean(dialogAnim),
      beforeStartTime,
      dialogStartTime: dialogAnim?.startTime ?? null,
      headerCurrentTimeAfterOpen: Number(headerAnim?.currentTime ?? 0),
      dialogCurrentTimeAfterOpen: Number(dialogAnim?.currentTime ?? 0),
      beforeCurrentTime,
      dialogPlayState: dialogAnim?.playState ?? null,
      deltaX: Math.abs(headerRect.x - dialogRect.x),
      deltaY: Math.abs(headerRect.y - dialogRect.y),
    };
  });

  expect(result.headerHasAnim).toBe(true);
  expect(result.dialogHasAnim).toBe(true);
  expect(result.dialogPlayState).toBe("running");
  expect(result.dialogStartTime).toBe(result.beforeStartTime);
  expect(Math.abs(result.dialogCurrentTimeAfterOpen - result.headerCurrentTimeAfterOpen)).toBeLessThan(16);
  expect(result.dialogCurrentTimeAfterOpen).toBeGreaterThanOrEqual(result.beforeCurrentTime);
  expect(result.deltaX).toBeLessThan(1);
  expect(result.deltaY).toBeLessThan(1);
});

test("desktop navigation remains visible without a menu toggle", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/contact");
  const header = page.getByRole("banner");
  await expect(header.getByRole("navigation", { name: "Primary" })).toBeVisible();
  await expect(header.getByRole("button", { name: "Toggle color theme" })).toBeVisible();
  await expect(header.getByRole("button", { name: "Open menu" })).toBeHidden();
});
