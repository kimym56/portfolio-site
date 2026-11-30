import { expect, test, type Page } from "@playwright/test";

async function selectChapter(page: Page, index: number) {
  await page.getByRole("list", { name: "Experiences" }).locator("button[aria-description]:not([data-photo-word])").first().focus();
  await page.keyboard.press("Home");
  for (let next = 0; next < index; next++) await page.keyboard.press("ArrowRight");
}
async function toggleStory(page: Page) {
  await page.getByRole("button", { name: /^(Pause|Resume|Replay) story$/ }).click();
}

test("story reading holds finish, collect stable slots, pause and replay", async ({ page }) => {
  test.setTimeout(120000);
  await page.goto("/about");
  const story = page.getByRole("region", { name: "My story" });
  await expect(story).toHaveAttribute("data-running", "true");
  await expect(story).toHaveAttribute("data-reading-beat", "1", { timeout: 5000 });
  await page.getByRole("list", { name: "Experiences" }).click({ position: { x: 2, y: 2 } });
  await expect(story).toHaveAttribute("data-running", "true");
  await expect(page.getByRole("button", { name: "Pause story" })).toHaveText("Pause");
  await toggleStory(page);
  await expect(page.getByRole("button", { name: "Resume story" })).toHaveText("Resume");
  await page.waitForTimeout(800);
  await expect(story).toHaveAttribute("data-reading-beat", "1");
  await toggleStory(page);
  const stack = page.getByRole("group", { name: "Tech stack" });
  const stackBefore = await stack.boundingBox();
  await expect(story).toHaveAttribute("data-reading-beat", "8", { timeout: 60000 });
  await expect(stack).toHaveAttribute("data-ai-era", "false");
  await expect(page.getByRole("list", { name: "Collected skills" })).toHaveCSS("filter", "none");
  await expect(story).toHaveAttribute("data-reading-beat", "10", { timeout: 20000 });
  await expect(stack).toHaveAttribute("data-ai-era", "true");
  await expect(stack).toHaveAttribute("data-ai-stacked", "false");
  const ai = page.getByRole("list", { name: "AI workflow" });
  await expect(ai.getByRole("listitem")).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Collected skills" })).toHaveCSS("transition-duration", "1.8s, 1.8s");
  await expect(page.locator('[data-beat="10"] [data-ai-source="true"]')).toHaveCount(2);
  await expect(page.locator('[data-ai-tool="Claude Code"]')).toBeVisible({ timeout: 10000 });
  await expect(stack).toHaveAttribute("data-ai-stacked", "true", { timeout: 15000 });
  await expect(page.getByRole("list", { name: "Collected skills" })).toHaveCSS("filter", "blur(2px)");
  await expect(ai).toHaveCSS("filter", "none");
  await expect(ai.getByRole("listitem")).toHaveCount(4);
  const earlier = page.getByRole("list", { name: "Collected skills" });
  expect((await ai.boundingBox())!.y).toBeGreaterThanOrEqual((await earlier.boundingBox())!.y + (await earlier.boundingBox())!.height + 7);
  await expect(ai.locator("button, svg")).toHaveCount(0);
  expect(await stack.boundingBox()).toEqual(stackBefore);
  await expect(story).toHaveAttribute("data-complete", "true", { timeout: 10000 });
  for (const item of await ai.getByRole("listitem").all()) await expect(item).toHaveCSS("opacity", "1");
  await expect(page.getByRole("button", { name: "Replay story" })).toHaveText("Replay");
  await expect(page.locator('[data-skill][aria-hidden="false"]')).toHaveCount(12);
  await expect(page.locator('[data-ai-tool][aria-hidden="false"]')).toHaveCount(4);
  await expect(page.locator('[data-skill-flight]')).toHaveCount(0);
  await toggleStory(page);
  await expect(story).toHaveAttribute("data-reading-beat", "0");
  await expect(stack).toHaveAttribute("data-ai-era", "false");
  await expect(page.getByRole("list", { name: "Collected skills" })).toHaveCSS("filter", "none");
  await expect(ai.getByRole("listitem")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Replay story" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Pause story" })).toHaveText("Pause");
  await expect(page.locator('[data-skill][aria-hidden="false"]')).toHaveCount(0);
});

test("hidden document and reduced motion pause without losing explicit choice", async ({ page }) => {
  await page.goto("/about");
  const story = page.getByRole("region", { name: "My story" });
  await expect(story).toHaveAttribute("data-running", "true");
  await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" }); document.dispatchEvent(new Event("visibilitychange")); });
  await expect(story).toHaveAttribute("data-running", "false");
  await page.waitForTimeout(3000);
  await expect(story).toHaveAttribute("data-reading-beat", "0");
  await page.evaluate(() => { Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" }); document.dispatchEvent(new Event("visibilitychange")); });
  await expect(story).toHaveAttribute("data-running", "true");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(story).toHaveAttribute("data-running", "false");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.getByRole("button", { name: "Resume story" })).toHaveText("Resume");
});

for (const [width, height] of [[1440, 900], [1280, 720], [820, 1000], [390, 844], [320, 740]]) {
  test(`complete story and collection fit with stable words at ${width}x${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    await page.evaluate(() => document.fonts.ready);
    const words = page.locator('[data-beat] > span > span');
    const before = await words.evaluateAll(nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }));
    await page.getByRole("button", { name: /Today, I bring/ }).press("Enter");
    await page.waitForTimeout(150);
    const after = await words.evaluateAll(nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }));
    expect(after).toEqual(before);
    await expect(page.locator('[data-skill][aria-hidden="false"]')).toHaveCount(12);
    await expect(page.getByRole("list", { name: "AI workflow" }).getByRole("listitem")).toHaveCount(4);
    await expect(page.getByRole("list", { name: "Collected skills" })).toHaveCSS("filter", "none");
    const oldBox = (await page.getByRole("list", { name: "Collected skills" }).boundingBox())!;
    const ai = page.getByRole("list", { name: "AI workflow" });
    expect((await ai.boundingBox())!.y).toBeGreaterThanOrEqual(oldBox.y + oldBox.height + 7);
    await expect(ai.locator("button, svg")).toHaveCount(0);
    if (width > 768) expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const stack = await page.getByRole("group", { name: "Tech stack" }).boundingBox();
    const text = (await page.getByRole("list", { name: "Experiences" }).boundingBox())!;
    expect(stack!.x).toBeCloseTo(text.x, 0);
    expect(stack!.width).toBeCloseTo(text.width, 0);
    expect(stack!.y).toBeGreaterThanOrEqual(text.y + text.height);
    expect(stack!.y - text.y - text.height).toBeLessThan(20);
    await expect(page.getByText("Collected along the way")).toHaveCount(0);
    const chips = await page.locator("[data-skill]").evaluateAll(nodes => nodes.map(node => {
      const rect = node.getBoundingClientRect();
      return { x: rect.x, y: rect.y, right: rect.right };
    }));
    for (const chip of chips) {
      expect(chip.x).toBeGreaterThanOrEqual(stack!.x);
      expect(chip.right).toBeLessThanOrEqual(stack!.x + stack!.width + 1);
    }
    if (width <= 768) {
      const photo = (await page.locator("figure").boundingBox())!;
      expect(photo.y).toBeGreaterThanOrEqual(stack!.y + stack!.height);
    }
    const footer = await page.locator("footer").boundingBox();
    expect(stack!.y + stack!.height).toBeLessThanOrEqual(footer!.y);
  });
}

for (const width of [320, 390, 768]) {
  test(`mobile story and photograph stack without clipping at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about");
    await page.evaluate(() => document.fonts.ready);
    const story = page.getByRole("list", { name: "Experiences" });
    const visual = page.locator("figure");
    const storyBox = (await story.boundingBox())!;
    const visualBox = (await visual.boundingBox())!;
    expect(visualBox.y).toBeGreaterThanOrEqual(storyBox.y + storyBox.height);
    expect(visualBox.width).toBeCloseTo(storyBox.width, 0);
    expect(visualBox.width).toBeGreaterThan(width * 0.8);
    const imageBox = (await visual.locator("img").first().boundingBox())!;
    expect(imageBox.width / imageBox.height).toBeCloseTo(4 / 3, 1);
    await selectChapter(page, 1);
    await expect(visual.getByRole("img")).toHaveAttribute("src", /profile3/);
    await page.getByRole("button", { name: /Today, I bring/ }).press("Enter");
    await expect(page.locator('[data-skill][aria-hidden="false"]')).toHaveCount(12);
    const stack = page.getByRole("group", { name: "Tech stack" });
    await stack.scrollIntoViewIfNeeded();
    const stackBox = (await stack.boundingBox())!;
    const footerBox = (await page.locator("footer").boundingBox())!;
    expect(stackBox.y + stackBox.height).toBeLessThanOrEqual(footerBox.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("transfers freeze with playback and settle cleanly on resize and selection", async ({ page }) => {
  await page.goto("/about");
  await selectChapter(page, 3);
  await toggleStory(page);
  const flight = page.locator('[data-skill-flight="Motion"]');
  await flight.waitFor({ state: "attached", timeout: 10000 });
  await toggleStory(page);
  const pausedTimes = await flight.evaluate(node => node.getAnimations({ subtree: true }).map(animation => animation.currentTime));
  expect(pausedTimes).toHaveLength(3);
  await page.waitForTimeout(150);
  expect(await flight.evaluate(node => node.getAnimations({ subtree: true }).map(animation => animation.currentTime))).toEqual(pausedTimes);
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(page.locator('[data-skill-flight]')).toHaveCount(0);
  await expect(page.locator('[data-skill="Motion"]')).toBeVisible();
  await selectChapter(page, 3);
  // Changing chapters retains collected tools; replay resets their collection.
  await expect(page.locator('[data-skill="Motion"]')).toBeVisible();
  await selectChapter(page, 0);
  await expect(page.locator('[data-skill-flight]')).toHaveCount(0);
  await expect(page.locator('[data-skill="Motion"]')).toBeVisible();
  await page.waitForTimeout(700);
  await expect(page.getByRole("region", { name: "My story" })).toHaveAttribute("data-reading-beat", "0");
});


test("reference word reveal runs without scrolling, pauses, and stays regular weight", async ({ page }) => {
  await page.goto("/about");
  const story = page.getByRole("region", { name: "My story" });
  await expect(story).toHaveAttribute("data-running", "true");
  const words = page.locator('[data-beat="0"] [data-reading-word]');
  const opacity = () => words.evaluateAll(nodes => nodes.map(node => Number(getComputedStyle(node).opacity)));
  await expect.poll(async () => (await opacity()).filter(value => value > .9).length).toBeGreaterThan(0);
  await toggleStory(page);
  const paused = await opacity();
  expect(paused.at(-1)).toBe(.15);
  expect(paused.some(value => value > .9)).toBe(true);
  const before = await page.locator('[data-beat="0"]').boundingBox();
  await page.waitForTimeout(300);
  expect(await opacity()).toEqual(paused);
  await toggleStory(page);
  await expect(story).toHaveAttribute("data-reading-beat", "1", { timeout: 5000 });
  expect((await opacity()).every(value => value === 1)).toBe(true);
  expect(await page.locator('[data-beat="0"]').boundingBox()).toEqual(before);
  expect(await words.evaluateAll(nodes => nodes.every(node => getComputedStyle(node).fontWeight === "400"))).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  await selectChapter(page, 0);
  expect((await opacity()).every(value => value === .15)).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect((await opacity()).every(value => value === 1)).toBe(true);
  expect(await words.evaluateAll(nodes => nodes.every(node => node.getAnimations().length === 0))).toBe(true);
  const copied = await page.locator('ol[aria-label="Experiences"] > li').first().evaluate(node => {
    const range = document.createRange(); range.selectNodeContents(node);
    const selection = window.getSelection()!; selection.removeAllRanges(); selection.addRange(range);
    return selection.toString();
  });
  expect(copied).toBe("I studied Computer Science at Yonsei University, discovered UX research and HCI principles in a UX student club, and joined an HCI lab as an undergraduate research intern.");
});

for (const width of [1440, 390]) {
  test(`skill copies start visibly on text fragments and land in reserved slots at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.addInitScript(() => {
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...args) {
        const animation = animate.apply(this, args);
        if (this.hasAttribute("data-skill-flight") || this.hasAttribute("data-skill-surface")) {
          queueMicrotask(() => {
            animation.pause();
            animation.currentTime = Number(animation.effect!.getTiming().delay);
          });
        }
        return animation;
      };
    });
    await page.goto("/about");
    await page.evaluate(() => document.fonts.ready);
    await selectChapter(page, 1);
    await page.getByRole("region", { name: "My story" }).evaluate(async node => {
      await Promise.all(node.getAnimations().map(animation => animation.finished));
    });
    const source = page.locator('[data-skill-source="React Native"]').first();
    if (width === 390) {
      await source.evaluate(node => {
        const paragraph = node.closest("li")!;
        for (let size = 60; size <= 110; size += 5) {
          paragraph.style.width = `${size}px`;
          const rects = [...node.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
          if (new Set(rects.map(rect => rect.y)).size > 1) return;
        }
        throw new Error("Test source must wrap across lines");
      });
    }
    await toggleStory(page);
    const flight = page.locator('[data-skill-flight="React Native"]');
    await flight.waitFor({ state: "attached", timeout: 10000 });
    const start = await flight.evaluate(node => {
      const source = document.querySelector('[data-skill-source="React Native"]')!;
      const fragments = [...source.getClientRects()].filter(rect => rect.width > 0 && rect.height > 0);
      const fragment = fragments.at(-1)!;
      const rect = node.getBoundingClientRect();
      const target = document.querySelector('[data-skill="React Native"]')!;
      const scale = Math.min(1.5, Math.max(1, parseFloat(getComputedStyle(source).fontSize) / parseFloat(getComputedStyle(target).fontSize)));
      return { opacity: getComputedStyle(node).opacity, surfaceOpacity: getComputedStyle(node.querySelector('[data-skill-surface]')!).opacity,
        background: getComputedStyle(node).backgroundColor, border: getComputedStyle(node).borderTopColor, scale: new DOMMatrix(getComputedStyle(node).transform).a, expectedScale: scale,
        center: [rect.x + rect.width / 2, rect.y + rect.height / 2], origin: [fragment.x + fragment.width / 2, fragment.y + fragment.height / 2],
        lines: new Set(fragments.map(rect => rect.y)).size };
    });
    expect(start.opacity).toBe("0");
    expect(start.surfaceOpacity).toBe("0");
    expect(start.background).toBe("rgba(0, 0, 0, 0)");
    expect(start.border).toBe("rgba(0, 0, 0, 0)");
    expect(start.scale).toBeCloseTo(start.expectedScale, 4);
    expect(start.center[0]).toBeCloseTo(start.origin[0], 0);
    expect(start.center[1]).toBeCloseTo(start.origin[1], 0);
    if (width === 390) expect(start.lines).toBeGreaterThan(1);
    for (const [time, textOpacity, surfaceOpacity] of [[60, .5, 0], [120, 1, 0], [360, 1, 0], [480, 1, .5], [600, 1, 1]]) {
      const sample = await flight.evaluate((node, time) => {
        for (const animation of node.getAnimations({ subtree: true })) animation.currentTime = Number(animation.effect!.getTiming().delay) + time;
        return { text: Number(getComputedStyle(node).opacity), surface: Number(getComputedStyle(node.querySelector('[data-skill-surface]')!).opacity) };
      }, time);
      expect(sample.text).toBeCloseTo(textOpacity, 3);
      expect(sample.surface).toBeCloseTo(surfaceOpacity, 3);
    }
    const end = await flight.evaluate(node => {
      for (const animation of node.getAnimations({ subtree: true })) {
        const timing = animation.effect!.getTiming();
        animation.currentTime = Number(timing.delay) + Number(timing.duration) - 1;
      }
      const rect = node.getBoundingClientRect();
      const target = document.querySelector('[data-skill="React Native"]')!.getBoundingClientRect();
      return { copy: [rect.x, rect.y, rect.width, rect.height], target: [target.x, target.y, target.width, target.height] };
    });
    end.copy.forEach((value, index) => expect(value).toBeCloseTo(end.target[index], 0));
    await flight.evaluate(node => node.getAnimations({ subtree: true }).forEach(animation => animation.finish()));
    await expect(flight).toHaveCount(0);
    await expect(page.locator('[data-skill="React Native"]')).toBeVisible();
  });
}


test("a source waits for its own real words while unrelated completed terms can collect", async ({ page }) => {
  await page.addInitScript(() => {
    const getAnimations = Element.prototype.getAnimations;
    const held = new WeakSet<Element>();
    Element.prototype.getAnimations = function (...args) {
      const animations = getAnimations.apply(this, args);
      if (this.textContent === "research" && this.closest('[data-beat="1"] [data-skill-source="UX research"]') && !held.has(this)) {
        held.add(this);
        for (const animation of animations) { animation.pause(); animation.currentTime = 0; }
      }
      return animations;
    };
  });
  await page.goto("/about");
  const story = page.getByRole("region", { name: "My story" });
  await expect(story).toHaveAttribute("data-reading-beat", "1", { timeout: 10000 });
  await page.locator('[data-skill-source="UX research"]').first().evaluate(source => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector('[data-skill-flight="UX research"]')) return;
      document.documentElement.dataset.testFlightAt = String(performance.now());
      document.documentElement.dataset.testSourceFinished = String([...source.querySelectorAll('[data-reading-lexical="true"]')].every(word => word.getAnimations().every(animation => animation.playState === "finished")));
      observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  });
  await page.waitForTimeout(4500);
  await expect(story).toHaveAttribute("data-reading-beat", "1");
  await expect(story).toHaveAttribute("data-reading-complete", "false");
  await expect(page.locator('[data-skill="UX research"]')).toHaveAttribute("data-earned", "false");
  await expect(page.locator('[data-skill="HCI principles"]')).toHaveAttribute("data-earned", "true");
  await page.locator('[data-beat="1"] [data-skill-source="UX research"] [data-reading-lexical="true"]').last().evaluate(word => {
    document.documentElement.dataset.testRevealAt = String(performance.now());
    word.getAnimations()[0].finish();
  });
  await page.locator('[data-skill-flight="UX research"]').waitFor({ state: "attached", timeout: 2000 });
  const proof = await page.evaluate(() => ({
    elapsed: Number(document.documentElement.dataset.testFlightAt) - Number(document.documentElement.dataset.testRevealAt),
    sourceFinished: document.documentElement.dataset.testSourceFinished,
  }));
  expect(proof.elapsed).toBeLessThan(180);
  expect(proof.sourceFinished).toBe("true");
});

test("natural term departures overlap the following prose without pausing reading", async ({ page }) => {
  await page.addInitScript(() => {
    const observer = new MutationObserver(() => {
      if (!document.querySelector('[data-skill-flight="UX research"]')) return;
      const beat = document.querySelector('[data-beat="1"]')!;
      const source = beat.querySelector('[data-skill-source="UX research"]')!;
      document.documentElement.dataset.testSourceProof = JSON.stringify({
        sourceComplete: [...source.querySelectorAll('[data-reading-lexical="true"]')].every(word => word.getAnimations().every(animation => animation.playState === "finished")),
        nextOpacity: Number(getComputedStyle([...beat.querySelectorAll('[data-reading-lexical="true"]')].find(word => word.textContent === "club,")!).opacity),
        readingComplete: document.querySelector('[data-reading-complete]')!.getAttribute("data-reading-complete"),
        running: document.querySelector('[data-running]')!.getAttribute("data-running"),
        designEarned: document.querySelector('[data-skill="HCI principles"]')!.getAttribute("data-earned"),
      });
      observer.disconnect();
    });
    observer.observe(document, { childList: true, subtree: true });
  });
  await page.goto("/about");
  await page.waitForFunction(() => document.documentElement.dataset.testSourceProof, undefined, { timeout: 10000 });
  const proof = await page.evaluate(() => JSON.parse(document.documentElement.dataset.testSourceProof!));
  expect(proof.sourceComplete).toBe(true);
  expect(proof.nextOpacity).toBeLessThan(1);
  expect(proof.readingComplete).toBe("false");
  expect(proof.running).toBe("true");
  expect(proof.designEarned).toBe("false");
});

test("a final-term flight survives the ordinary beat advance", async ({ page }) => {
  await page.addInitScript(() => {
    const animate = Element.prototype.animate;
    Element.prototype.animate = function (...args) {
      const animation = animate.apply(this, args);
      if (this.closest('[data-skill-flight="React Native"]')) queueMicrotask(() => {
        animation.pause();
        animation.currentTime = Number(animation.effect!.getTiming().delay);
      });
      return animation;
    };
  });
  await page.goto("/about");
  const story = page.getByRole("region", { name: "My story" });
  await expect(story).toHaveAttribute("data-reading-beat", "4", { timeout: 25000 });
  const flight = page.locator('[data-skill-flight="React Native"]');
  await flight.waitFor({ state: "attached", timeout: 10000 });
  await expect(story).toHaveAttribute("data-reading-beat", "5", { timeout: 3000 });
  await expect(flight).toHaveCount(1);
  expect(await flight.evaluate(node => node.getAnimations({ subtree: true }).every(animation => animation.playState === "paused"))).toBe(true);
  await flight.evaluate(node => node.getAnimations({ subtree: true }).forEach(animation => animation.finish()));
  await expect(flight).toHaveCount(0);
  await expect(page.locator('[data-skill="React Native"]')).toBeVisible();
});

test("hovering the blurred skill stack after auto reading ends reveals it smoothly", async ({ page }) => {
  test.setTimeout(60000);
  await page.goto("/about");
  const story = page.getByRole("region", { name: "My story" });
  const earlier = page.getByRole("list", { name: "Collected skills" });
  const ai = page.getByRole("list", { name: "AI workflow" });

  // Jump to the final chapter and play through to completion.
  await selectChapter(page, 3);
  await toggleStory(page);
  await expect(story).toHaveAttribute("data-complete", "true", { timeout: 30000 });

  await expect(earlier).toHaveCSS("filter", "blur(2px)");
  await expect(earlier).toHaveCSS("opacity", "0.24");
  await expect(ai).toHaveCSS("opacity", "1");

  await earlier.hover();
  await expect(earlier).toHaveCSS("opacity", "1");
  await expect(earlier).toHaveCSS("filter", "blur(0px)");
  await expect(ai).toHaveCSS("opacity", "1");
  await expect(ai).toHaveCSS("filter", "none");

  await page.mouse.move(0, 0);
  await expect(earlier).toHaveCSS("opacity", "0.24");
  await expect(earlier).toHaveCSS("filter", "blur(2px)");
  await expect(ai).toHaveCSS("opacity", "1");
  await expect(ai).toHaveCSS("filter", "none");
});

test("skip button next to pause reveals the entire story, stack, and final photo immediately", async ({ page }) => {
  await page.goto("/about");
  const story = page.getByRole("region", { name: "My story" });
  const pause = page.getByRole("button", { name: "Pause story" });
  const skip = page.getByRole("button", { name: "Skip story" });
  await expect(story).toHaveAttribute("data-running", "true");
  await expect(pause).toBeVisible();
  await expect(skip).toHaveText("Skip");
  const pauseBox = (await pause.boundingBox())!;
  const skipBox = (await skip.boundingBox())!;
  expect(skipBox.x).toBeGreaterThan(pauseBox.x + pauseBox.width);
  expect(Math.abs(skipBox.y - pauseBox.y)).toBeLessThan(4);

  await skip.click();
  await expect(story).toHaveAttribute("data-complete", "true");
  await expect(story).toHaveAttribute("data-running", "false");
  await expect(story).toHaveAttribute("data-reading-beat", "10");
  await expect(skip).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Replay story" })).toHaveText("Replay");
  await expect(page.locator("figure").getByRole("img")).toHaveAttribute("src", /profile1/);
  await expect(page.locator('[data-skill][aria-hidden="false"]')).toHaveCount(12);
  await expect(page.locator('[data-ai-tool][aria-hidden="false"]')).toHaveCount(4);
  await expect(page.locator("[data-skill-flight]")).toHaveCount(0);
  const allWordsOpaque = await page.locator("[data-beat] [data-reading-word]").evaluateAll(nodes =>
    nodes.every(node => Number(getComputedStyle(node).opacity) === 1),
  );
  expect(allWordsOpaque).toBe(true);

  const earlier = page.getByRole("list", { name: "Collected skills" });
  await earlier.hover();
  await expect(earlier).toHaveCSS("opacity", "1");
  await expect(earlier).toHaveCSS("filter", "blur(0px)");

  await page.getByRole("button", { name: "Replay story" }).click();
  await expect(story).toHaveAttribute("data-complete", "false");
  await expect(story).toHaveAttribute("data-reading-beat", "0");
  await expect(page.getByRole("button", { name: "Pause story" })).toBeVisible();
  await expect(page.getByRole("button", { name: "2× speed" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Skip story" })).toBeVisible();
});

test("2x toggle next to pause accelerates playback and updates reading estimate", async ({ page }) => {
  await page.goto("/about");
  const story = page.getByRole("region", { name: "My story" });
  const pause = page.getByRole("button", { name: "Pause story" });
  const speed = page.getByRole("button", { name: "2× speed" });
  const skip = page.getByRole("button", { name: "Skip story" });
  await expect(story).toHaveAttribute("data-running", "true");
  await expect(speed).toHaveText("2×");
  await expect(speed).toHaveAttribute("aria-pressed", "false");

  const pauseBox = (await pause.boundingBox())!;
  const speedBox = (await speed.boundingBox())!;
  const skipBox = (await skip.boundingBox())!;
  expect(speedBox.x).toBeGreaterThan(pauseBox.x + pauseBox.width);
  expect(skipBox.x).toBeGreaterThan(speedBox.x + speedBox.width);
  expect(Math.abs(speedBox.y - pauseBox.y)).toBeLessThan(4);

  const estimate = page.locator("p", { hasText: /sec read$/ });
  const normalEstimate = await estimate.textContent();

  await speed.click();
  await expect(speed).toHaveAttribute("aria-pressed", "true");
  await expect(estimate).not.toHaveText(normalEstimate!);
  const ratesAt2x = await page.locator('[data-beat="0"] [data-reading-word]').evaluateAll(nodes =>
    nodes.flatMap(node => node.getAnimations().map(animation => animation.playbackRate)),
  );
  expect(ratesAt2x.length).toBeGreaterThan(0);
  expect(ratesAt2x.every(rate => rate === 2)).toBe(true);

  await speed.click();
  await expect(speed).toHaveAttribute("aria-pressed", "false");
  await expect(estimate).toHaveText(normalEstimate!);
});
