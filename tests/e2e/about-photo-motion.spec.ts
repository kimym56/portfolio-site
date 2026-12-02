import { expect, test, type Page } from "@playwright/test";

const frame = (page: Page) => page.locator("#about-story-photo");
const photo = (page: Page, name: string) => page.getByRole("button", { name: `Show photo: ${name}`, exact: true });

for (const width of [1440, 820, 390, 320]) {
  test(`dev control above the image previews the next photo at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/about");
    const story = page.getByRole("region", { name: "My story" });
    await expect(story).toHaveAttribute("data-running", "true");
    await page.getByLabel("Photo transition tools", { exact: true }).filter({ visible: true }).click();
    const openPanelGeometry = await page.evaluate(() => {
      const details = document.querySelector("main details[data-dev-feature]")!;
      const summary = details.querySelector("summary")!.getBoundingClientRect();
      const menu = details.querySelector("div")!.getBoundingClientRect();
      const image = document.querySelector("#about-story-photo")!.getBoundingClientRect();
      const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      const headingOverlap = [...document.querySelectorAll("main h1, main .page-subtitle")].some(content => {
        const range = document.createRange();
        range.selectNodeContents(content);
        return overlaps(menu, range.getBoundingClientRect());
      });
      return {
        overlapsImage: overlaps(menu, image),
        headingOverlap,
        menuLeftOfButton: menu.right <= summary.left + 1,
        withinViewport: menu.left >= 0 && menu.right <= window.innerWidth,
      };
    });
    expect(openPanelGeometry.overlapsImage).toBe(false);
    expect(openPanelGeometry.withinViewport).toBe(true);
    if (width > 768) {
      expect(openPanelGeometry.menuLeftOfButton).toBe(true);
      expect(openPanelGeometry.headingOverlap).toBe(false);
    }
    await page.getByRole("button", { name: "Set playback speed to quarter speed", exact: true }).click();
    await expect(story).toHaveAttribute("data-running", "true");
    await expect(story).toHaveAttribute("data-keyboard", "false");
    await expect(frame(page).getByRole("button")).toHaveCount(0);
    await expect.poll(() => page.getByRole("list", { name: "Experiences" }).evaluate(node => {
      const animations = node.getAnimations({ subtree: true });
      return animations.length > 0 && animations.every(animation => animation.playbackRate === .25);
    })).toBe(true);
    await photo(page, "San Francisco").hover();
    await expect.poll(() => frame(page).evaluate(node => {
      const animations = node.getAnimations({ subtree: true });
      return animations.length > 0 && animations.every(animation => animation.playbackRate === .25);
    })).toBe(true);
    await page.getByLabel("Photo transition tools", { exact: true }).filter({ visible: true }).click();
    await page.getByRole("button", { name: "Set playback speed to normal speed", exact: true }).click();
    await expect(story).toHaveAttribute("data-running", "true");
    await photo(page, "Yonsei University").hover();
    await expect.poll(() => frame(page).evaluate(node => node.getAnimations({ subtree: true }).every(animation => animation.playbackRate === 1))).toBe(true);
    const control = await page.getByLabel("Photo transition tools", { exact: true }).boundingBox();
    const image = await frame(page).boundingBox();
    expect(control!.y + control!.height).toBeLessThanOrEqual(image!.y);
    expect(control!.x + control!.width).toBeLessThanOrEqual(image!.x + image!.width + 1);
    const geometry = () => page.locator('main').evaluate(node => {
      const selectors = ['#about-story-photo', '[aria-label="Experiences"]', '[aria-label="Tech stack"]'];
      return selectors.map(selector => {
        const rect = node.querySelector(selector)!.getBoundingClientRect();
        return [rect.x + window.scrollX, rect.y + window.scrollY, rect.width, rect.height];
      });
    });
    const shown = await geometry();
    await page.evaluate(() => { document.documentElement.dataset.devFeatures = "hidden"; });
    expect(await geometry()).toEqual(shown);
    await page.evaluate(() => { document.documentElement.dataset.devFeatures = "visible"; });
    expect(await geometry()).toEqual(shown);
    const overlaps = await page.getByLabel("Photo transition tools", { exact: true }).evaluate(node => {
      const control = node.getBoundingClientRect();
      return [...document.querySelectorAll('main h1, main .page-subtitle, [aria-label="Experiences"], [aria-label="Tech stack"]')].some(content => {
        const rect = content.getBoundingClientRect();
        // Headings occupy their grid row; compare their actual text bounds.
        const range = document.createRange();
        range.selectNodeContents(content);
        const bounds = content.matches('h1, .page-subtitle') ? range.getBoundingClientRect() : rect;
        return control.left < bounds.right && control.right > bounds.left && control.top < bounds.bottom && control.bottom > bounds.top;
      });
    });
    expect(overlaps).toBe(false);
  });
}

async function prepare(page: Page) {
  await page.goto("/about");
  await expect(page.getByRole("region", { name: "My story" })).toHaveAttribute("data-running", "true");
  await expect.poll(() => frame(page).locator("img").evaluateAll(images => images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true);
  await page.getByRole("button", { name: "Pause story" }).click();
  await page.mouse.move(0, 0);
}

test("photos lose focus as they fade and resolve gently without zoom", async ({ page }) => {
  await prepare(page);
  for (const target of ["San Francisco", "Yonsei University"]) {
    const outgoingSrc = await frame(page).locator("div[data-image-state='active'] img").getAttribute("src");
    await photo(page, target).hover();
    const samples = await frame(page).evaluate((node, src) => {
      const animations = node.getAnimations({ subtree: true });
      const outgoing = [...node.querySelectorAll("div[data-image-state]")].find(element => element.querySelector("img")?.getAttribute("src") === src)!;
      const samples = [0, 500, 1000].map(ms => {
        for (const animation of animations) { animation.pause(); animation.currentTime = ms; }
        return {
          opacity: Number(getComputedStyle(node.querySelector("div[data-image-state='active']")!).opacity),
          feather: parseFloat(getComputedStyle(node.querySelector("div[data-image-state='active']")!).getPropertyValue("--about-photo-feather")),
          mask: getComputedStyle(node.querySelector("div[data-image-state='active']")!).maskImage,
          blur: parseFloat(getComputedStyle(node.querySelector("div[data-image-state='active']")!).filter.slice(5)),
          outgoingOpacity: Number(getComputedStyle(outgoing).opacity),
          outgoingBlur: parseFloat(getComputedStyle(outgoing).filter.slice(5)),
          still: [node, ...node.querySelectorAll("*")].every(element => {
            const style = getComputedStyle(element);
            return style.transform === "none";
          }),
        };
      });
      for (const animation of animations) animation.finish();
      return samples;
    }, outgoingSrc);
    expect(samples.every(sample => sample.still)).toBe(true);
    expect(samples[0].blur).toBe(4);
    expect(samples[1].blur).toBeLessThan(.25);
    expect(samples[2].blur).toBe(0);
    expect(samples[0].outgoingBlur).toBe(0);
    expect(samples[1].outgoingBlur).toBeCloseTo(2);
    expect(samples[1].outgoingOpacity).toBeLessThan(.3);
    expect(samples[2].outgoingOpacity).toBe(0);
    expect(samples[0].opacity).toBe(0);
    expect(samples[1].opacity).toBeGreaterThan(0);
    expect(samples[1].opacity).toBeLessThan(1);
    expect(samples[2].opacity).toBe(1);
    expect(samples[0].feather).toBe(16);
    expect(samples[1].feather).toBeGreaterThan(0);
    expect(samples[1].feather).toBeLessThan(16);
    expect(samples[1].mask).toContain("linear-gradient");
    expect(samples[2].feather).toBe(0);
    await expect(page.locator("figure").getByRole("img")).toHaveCount(1);
  }
});

test("rapid selections recover and keyboard changes settle immediately", async ({ page }) => {
  await prepare(page);
  await photo(page, "San Francisco").hover();
  await photo(page, "Sellpath").hover();
  await expect(page.locator("figure").getByRole("img")).toHaveAttribute("src", /sellpath/);
  await photo(page, "Sellpath").press("Escape");
  await expect(page.getByRole("region", { name: "My story" })).toHaveAttribute("data-keyboard", "true");
  await expect(page.locator("figure").getByRole("img")).toHaveAttribute("src", /yonsei/);
  await expect(frame(page).locator("div[data-image-state='active']")).toHaveCSS("opacity", "1");
  await expect(frame(page).locator("div[data-image-state='active']")).toHaveCSS("mask-image", "none");
  await expect(frame(page).locator("div[data-image-state='active']")).toHaveCSS("filter", "none");
  expect(await frame(page).evaluate(node => node.getAnimations({ subtree: true }).length)).toBe(0);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await photo(page, "Today").hover();
  await expect(frame(page).locator("div[data-image-state='active']")).toHaveCSS("transition-duration", "0.12s");
  await expect(frame(page).locator("div[data-image-state='active']")).toHaveCSS("filter", "none");
  await expect(frame(page).locator("div[data-image-state='active']")).toHaveCSS("mask-image", "none");
  await expect(frame(page).locator("div[data-image-state='active']")).toHaveCSS("opacity", "1");
});

test("photo transition tools offer slow, normal, and fast playback speeds", async ({ page }) => {
  await page.goto("/about");
  const story = page.getByRole("region", { name: "My story" });
  await expect(story).toHaveAttribute("data-running", "true");
  const tools = page.getByLabel("Photo transition tools", { exact: true }).filter({ visible: true });
  await tools.click();

  const expectedSpeeds = [
    ["Set playback speed to 0.1×", "0.1×"],
    ["Set playback speed to quarter speed", "0.25×"],
    ["Set playback speed to half speed", "0.5×"],
    ["Set playback speed to normal speed", "1×"],
    ["Set playback speed to 1.5×", "1.5×"],
    ["Set playback speed to double speed", "2×"],
    ["Set playback speed to quadruple speed", "4×"],
  ] as const;

  for (const [ariaLabel, text] of expectedSpeeds) {
    const button = page.getByRole("button", { name: ariaLabel, exact: true });
    await expect(button).toBeVisible();
    await expect(button).toHaveText(text);
  }
  await expect(page.getByRole("button", { name: "Set playback speed to normal speed", exact: true })).toHaveAttribute("aria-pressed", "true");

  await page.getByRole("button", { name: "Set playback speed to half speed", exact: true }).click();
  await expect(story).toHaveAttribute("data-running", "true");
  await expect.poll(() => page.getByRole("list", { name: "Experiences" }).evaluate(node => {
    const animations = node.getAnimations({ subtree: true });
    return animations.length > 0 && animations.every(animation => animation.playbackRate === 0.5);
  })).toBe(true);
  await photo(page, "San Francisco").hover();
  await expect.poll(() => frame(page).evaluate(node => {
    const animations = node.getAnimations({ subtree: true });
    return animations.length > 0 && animations.every(animation => animation.playbackRate === 0.5);
  })).toBe(true);

  await tools.click();
  await expect(page.getByRole("button", { name: "Set playback speed to half speed", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Set playback speed to double speed", exact: true }).click();
  await expect(story).toHaveAttribute("data-running", "true");
  await expect.poll(() => page.getByRole("list", { name: "Experiences" }).evaluate(node => {
    const animations = node.getAnimations({ subtree: true });
    return animations.length > 0 && animations.every(animation => animation.playbackRate === 2);
  })).toBe(true);
  await photo(page, "Yonsei University").hover();
  await expect.poll(() => frame(page).evaluate(node => {
    const animations = node.getAnimations({ subtree: true });
    return animations.length === 0 || animations.every(animation => animation.playbackRate === 2);
  })).toBe(true);
});
