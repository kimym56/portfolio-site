import { expect, test } from "@playwright/test";

type MotionSample = {
  theme: string;
  motions: Array<{
    pseudo: string;
    duration: number;
    easing: string;
    maskPositions: string[];
    daylightEdges: Array<{ x: number; y: number; radius: number; opacity: number }>;
    orbit: Array<{ x: number; y: number; opacity: number }>;
    from: { x: number; y: number };
    to: { x: number; y: number };
  }>;
};

for (const width of [1440, 390]) {
  test(`theme follows an 800ms expressive solar orbit at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.addInitScript(() => localStorage.setItem("site_theme", "light"));
    await page.goto("/contact");
    await page.evaluate(() => document.fonts.ready);
    if (width === 390) {
      await page.getByRole("button", { name: "Open menu" }).click();
      await page.getByRole("dialog").evaluate(element =>
        Promise.all(
          element
            .getAnimations({ subtree: true })
            .filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity)
            .map(animation => animation.finished),
        ),
      );
    }

    const samples: MotionSample[] = [];
    await page.exposeFunction("recordThemeMotion", (sample: MotionSample) => samples.push(sample));
    await page.evaluate(() => {
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = update => {
        const transition = start(update);
        void transition.ready.then(() => queueMicrotask(() => {
          const motions = document.getAnimations().flatMap(animation => {
            const effect = animation.effect;
            if (!(effect instanceof KeyframeEffect) || !effect.pseudoElement?.startsWith("::view-transition")) return [];
            const frames = effect.getKeyframes();
            const first = new DOMMatrix(frames[0].transform as string | undefined);
            const last = new DOMMatrix(frames.at(-1)!.transform as string | undefined);
            return [{
              pseudo: effect.pseudoElement,
              duration: Number(effect.getTiming().duration),
              easing: effect.getTiming().easing ?? "",
              maskPositions: frames.flatMap(frame => typeof frame.maskPosition === "string" ? [frame.maskPosition] : []),
              daylightEdges: frames.flatMap(frame => {
                if (typeof frame.maskPosition !== "string" || typeof frame.maskSize !== "string") return [];
                const [left, top] = frame.maskPosition.split(" ").map(Number.parseFloat);
                const radius = Number.parseFloat(frame.maskSize) / 2;
                return [{ x: left + radius, y: top + radius, radius, opacity: Number(frame.opacity) }];
              }),
              orbit: frames.flatMap(frame => {
                if (typeof frame.transform !== "string") return [];
                const matrix = new DOMMatrix(frame.transform);
                return [{ x: matrix.m41, y: matrix.m42, opacity: Number(frame.opacity) }];
              }),
              from: { x: first.m41, y: first.m42 },
              to: { x: last.m41, y: last.m42 },
            }];
          });
          void (window as unknown as { recordThemeMotion: (sample: MotionSample) => Promise<void> })
            .recordThemeMotion({ theme: document.documentElement.dataset.theme!, motions });
        })).catch(() => {});
        return transition;
      };
    });

    for (const [index, theme] of ["dark", "light"].entries()) {
      const trigger = await page.getByRole("button", { name: "Toggle color theme" }).locator("svg").first().boundingBox();
      const anchor = { x: trigger!.x + trigger!.width / 2, y: trigger!.y + trigger!.height / 2 };
      await page.getByRole("button", { name: "Toggle color theme" }).click();
      await expect.poll(() => samples.length).toBe(index + 1);
      const sample = samples[index];
      expect(sample.theme).toBe(theme);
      expect(sample.motions).toHaveLength(3);
      expect(sample.motions.map(motion => motion.duration)).toEqual([800, 800, 800]);
      expect(sample.motions.map(motion => motion.easing)).toEqual(Array(3).fill("cubic-bezier(0.4, 0.14, 0.3, 1)"));
      const daylight = sample.motions.find(motion => motion.pseudo.endsWith("(root)"))!;
      expect(daylight.maskPositions.length).toBeGreaterThan(2);
      expect(new Set(daylight.maskPositions).size).toBeGreaterThan(2);
      // Every viewport point must change theme once, including the soft mask edge.
      for (let x = 0; x <= width; x += width / 10) {
        for (let y = 0; y <= 900; y += 90) {
          const coverage = daylight.daylightEdges.map(edge =>
            edge.opacity * Math.max(0, Math.min(1, (edge.radius - Math.hypot(x - edge.x, y - edge.y)) / 36)),
          );
          expect(coverage[0]).toBeCloseTo(theme === "dark" ? 1 : 0, 3);
          expect(coverage.at(-1)).toBeCloseTo(theme === "dark" ? 0 : 1, 3);
          for (let frame = 1; frame < coverage.length; frame++) {
            const change = coverage[frame] - coverage[frame - 1];
            expect(theme === "dark" ? -change : change).toBeGreaterThanOrEqual(-0.001);
          }
        }
      }
      const outgoing = sample.motions.find(motion => motion.pseudo.includes(theme === "dark" ? "old(theme-sun)" : "old(theme-moon)"))!;
      expect(outgoing.from).toEqual({ x: 0, y: 0 });
      expect(outgoing.to.x).toBeLessThan(-width / 2);
      expect(outgoing.to.y).toBeGreaterThan(0);
      expect(anchor.y + outgoing.to.y).toBeGreaterThanOrEqual(900);
      for (const frame of outgoing.orbit) {
        const x = anchor.x + frame.x;
        const y = anchor.y + frame.y;
        if (x >= 0 && x <= width && y >= 0 && y <= 900) {
          expect(frame.opacity).toBe(1);
        }
      }
      const incoming = sample.motions.find(motion => motion.pseudo.includes(theme === "dark" ? "new(theme-moon)" : "new(theme-sun)"))!;
      expect(incoming.to).toEqual({ x: 0, y: 0 });
      await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
      await page.evaluate(() => Promise.all(document.getAnimations().filter(animation =>
        animation.effect instanceof KeyframeEffect && animation.effect.pseudoElement?.startsWith("::view-transition"),
      ).map(animation => animation.finished)));
      await expect.poll(() => page.evaluate(() => document.getAnimations().filter(animation =>
        animation.effect instanceof KeyframeEffect && animation.effect.pseudoElement?.startsWith("::view-transition"),
      ).length)).toBe(0);
    }
  });
}

for (const width of [1440, 390]) {
  test(`development controls tune and slow the live theme motion at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/contact");
    if (width === 390) await page.getByRole("button", { name: "Open menu" }).click();
    const controls = width === 390 ? page.getByRole("dialog", { name: "Menu" }) : page.locator("#site-controls");
    await controls.getByLabel("Theme motion controls", { exact: true }).click();
    const duration = controls.getByLabel("Duration", { exact: false });
    await duration.press("Home");
    for (let index = 0; index < 3; index++) await duration.press("PageUp");
    for (let index = 0; index < 5; index++) await duration.press("ArrowRight");
    await expect(duration).toHaveValue("600");
    await controls.getByLabel("Easing", { exact: true }).selectOption({ label: "Expressive ease-in-out (default)" });
    await controls.getByLabel("Playback speed", { exact: true }).selectOption("0.25");
    await expect(controls.getByText("600 ms at 0.25× = 2400 ms playback")).toBeVisible();

    await page.getByRole("button", { name: "Play sunset", exact: true }).click();
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter(animation =>
      animation.effect instanceof KeyframeEffect && animation.effect.pseudoElement?.startsWith("::view-transition"),
    ).length)).toBe(3);
    const timing = await page.evaluate(() => document.getAnimations().filter(animation =>
      animation.effect instanceof KeyframeEffect && animation.effect.pseudoElement?.startsWith("::view-transition"),
    ).map(animation => ({ duration: animation.effect!.getTiming().duration, easing: animation.effect!.getTiming().easing, rate: animation.playbackRate })));
    expect(timing).toEqual(Array.from({ length: 3 }, () => ({ duration: 600, easing: "cubic-bezier(0.4, 0.14, 0.3, 1)", rate: 0.25 })));
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.evaluate(() => Promise.all(document.getAnimations().filter(animation =>
      animation.effect instanceof KeyframeEffect && animation.effect.pseudoElement?.startsWith("::view-transition"),
    ).map(animation => animation.finished)));

    await page.getByRole("button", { name: "Reset defaults", exact: true }).click();
    await expect(duration).toHaveValue("800");
    await expect(controls.getByLabel("Easing", { exact: true })).toHaveValue("cubic-bezier(0.4, 0.14, 0.3, 1)");
    await expect(controls.getByLabel("Playback speed", { exact: true })).toHaveValue("1");
    await page.getByRole("button", { name: "Play sunrise", exact: true }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await controls.getByLabel("Theme motion controls", { exact: true }).press("Escape");
    await expect(page.getByRole("button", { name: "Play sunrise", exact: true })).toBeHidden();
    await page.getByRole("button", { name: "Toggle dev features", exact: true }).click();
    await expect(controls.getByLabel("Theme motion controls", { exact: true })).toBeHidden();
  });
}
