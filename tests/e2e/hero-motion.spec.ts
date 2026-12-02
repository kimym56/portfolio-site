import { expect, test, type Page } from "@playwright/test";
const roles = ["I am a Design Engineer", "I am a UX Engineer", "I am a Frontend Engineer"];
const hero = (page: Page) => page.locator("section[data-transitioning]");
async function settled(page: Page, role: string) {
  await expect(page.getByRole("heading", { name: role })).toBeVisible();
  await expect(hero(page)).toHaveAttribute("data-transitioning", "false");
}

test("Home tracks the cursor and rotates text without portrait requests", async ({ page }) => {
  const portraits: string[] = [];
  page.on("request", request => { if (request.url().includes("profile")) portraits.push(request.url()); });
  await page.goto("/");
  await expect(page.locator(".home-character canvas")).toBeVisible();
  await settled(page, roles[1]);
  expect(portraits).toEqual([]);
});

test("reduced motion keeps Home text static", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.goto("/");
  await page.waitForTimeout(5500); await settled(page, roles[0]);
  await expect(page.getByTestId("rotating-role")).toHaveCSS("transform", "none");
});

test("the shared phrase stays still while paired letters turn over left to right", async ({ page }) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const prefix = page.locator("h1 > span").first();
  await expect(prefix).toHaveText("I am a");
  await expect(prefix).toHaveCSS("transform", "none");
  const initialCharacters = await page.getByTestId("rotating-role").locator("[data-role-char]").evaluateAll(chars =>
    chars.every(char => {
      const style = getComputedStyle(char);
      return style.opacity === "1" && ["none", "blur(0px)"].includes(style.filter);
    }),
  );
  expect(initialCharacters).toBe(true);
  const wave = await page.evaluate(() => new Promise<{
    incomingGap: number; phaseGap: number; upwardExit: boolean; incomingBelow: boolean;
    maxLinearTravel: number; maxBlurEm: number; outgoingCompression: number; incomingCompression: number; prefixStill: boolean; outgoingRolesAtSettlement: number;
  }>((resolve, reject) => {
    const deadline = performance.now() + 12000;
    let began = false;
    let firstIncoming: number | undefined;
    let thirdIncoming: number | undefined;
    let firstOutgoing: number | undefined;
    let upwardExit = false;
    let incomingBelow = false;
    let maxLinearTravel = 0;
    let maxBlurEm = 0;
    let outgoingCompression = 1;
    let incomingCompression = 1;
    let prefixStill = true;
    const prefix = document.querySelector<HTMLElement>("h1 > span")!;
    const prefixBox = prefix.getBoundingClientRect();
    function sample(time: number) {
      if (time > deadline) { reject(new Error("Hero letter wave did not complete before deadline")); return; }
      const transitioning = document.querySelector('section[data-transitioning]')?.getAttribute('data-transitioning') === 'true';
      if (transitioning) {
        began = true;
        const box = prefix.getBoundingClientRect();
        prefixStill &&= getComputedStyle(prefix).transform === "none" && box.x === prefixBox.x && box.y === prefixBox.y;
        for (const state of ["rotating-role", "rotating-role-outgoing"]) {
          const chars = [...document.querySelectorAll<HTMLElement>(`[data-testid="${state}"] [data-role-char]`)];
          chars.forEach((char, index) => {
            const style = getComputedStyle(char);
            const opacity = Number(style.opacity);
            const matrix = new DOMMatrixReadOnly(style.transform);
            const slot = char.parentElement!.getBoundingClientRect();
            const glyph = char.getBoundingClientRect();
            const centerOffset = (glyph.y + glyph.height / 2 - slot.y - slot.height / 2) / slot.height;
            const blur = Number(style.filter.match(/blur\(([-.\d]+)px\)/)?.[1] ?? 0);
            maxLinearTravel = Math.max(maxLinearTravel, Math.abs(matrix.m42 / char.offsetHeight));
            maxBlurEm = Math.max(maxBlurEm, blur / Number.parseFloat(style.fontSize));
            if (state === "rotating-role") {
              if (opacity > 0.05 && firstIncoming === undefined && index === 0) firstIncoming = time;
              if (opacity > 0.05 && thirdIncoming === undefined && index === 2) thirdIncoming = time;
              if (opacity > 0.02 && opacity < 0.98) {
                incomingCompression = Math.min(incomingCompression, matrix.m22);
                if (centerOffset > 0.03) incomingBelow = true;
              }
            } else {
              if (opacity < 0.95 && firstOutgoing === undefined && index === 0) firstOutgoing = time;
              if (opacity > 0.02 && opacity < 0.98) {
                outgoingCompression = Math.min(outgoingCompression, matrix.m22);
                if (centerOffset < -0.03) upwardExit = true;
              }
            }
          });
        }
      } else if (began && firstIncoming !== undefined && thirdIncoming !== undefined && firstOutgoing !== undefined) {
        resolve({ incomingGap: thirdIncoming - firstIncoming, phaseGap: firstIncoming - firstOutgoing,
          upwardExit, incomingBelow, maxLinearTravel, maxBlurEm, outgoingCompression, incomingCompression, prefixStill,
          outgoingRolesAtSettlement: document.querySelectorAll('[data-testid="rotating-role-outgoing"]').length });
        return;
      }
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  }));
  expect(wave.outgoingCompression).toBeLessThan(0.15);
  expect(wave.incomingCompression).toBeLessThan(0.15);
  expect(wave.upwardExit).toBe(true);
  expect(wave.incomingBelow).toBe(true);
  // U -> E spans three slots in "UX Engineer", including the space: 150ms.
  expect(wave.incomingGap).toBeGreaterThanOrEqual(130);
  expect(wave.incomingGap).toBeLessThanOrEqual(170);
  // The reference reveals the incoming face after the outgoing face starts.
  expect(wave.phaseGap).toBeGreaterThanOrEqual(70);
  expect(wave.phaseGap).toBeLessThanOrEqual(160);
  expect(wave.maxLinearTravel).toBeLessThan(0.01);
  expect(wave.maxBlurEm).toBeGreaterThan(0.12);
  expect(wave.maxBlurEm).toBeLessThanOrEqual(0.141);
  expect(wave.prefixStill).toBe(true);
  expect(wave.outgoingRolesAtSettlement).toBe(0);
  await settled(page, roles[1]);
  const clearCharacters = await page.getByTestId("rotating-role").locator("[data-role-char]").evaluateAll(chars =>
    chars.every(char => {
      const style = getComputedStyle(char);
      const matrix = new DOMMatrixReadOnly(style.transform);
      return style.opacity === "1" && ["none", "blur(0px)"].includes(style.filter) && matrix.isIdentity;
    }),
  );
  expect(clearCharacters).toBe(true);
  await expect(page.getByTestId("rotating-role")).toHaveJSProperty("innerText", "UX Engineer");
  await expect(prefix).toHaveText("I am a");
  await expect(prefix).toHaveCSS("transform", "none");
});


for (const width of [1440, 390, 320]) {
  test(`Home copy and tracking stay stable at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 }); await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".home-character canvas")).toBeVisible();
    const bounds = await page.locator(".home-character").boundingBox();
    await settled(page, roles[1]);
    expect(await page.locator(".home-character").boundingBox()).toEqual(bounds);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
