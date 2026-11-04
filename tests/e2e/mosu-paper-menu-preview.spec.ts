import { expect, test, type Page } from "@playwright/test";

async function openPreview(page: Page) {
  await page.goto('/previews/mosu-paper-menu.html');
  await expect(page.locator('#dish-list > li')).toHaveCount(8);
  await page.evaluate(async () => { await document.fonts.ready; });
}

async function alignedSlots(page: Page) {
  return page.evaluate(() => {
    const dishes = [...document.querySelectorAll<HTMLElement>('#dish-list > li')];
    const wines = [...document.querySelectorAll<HTMLElement>('#wine-list > li')];
    return dishes.every((dish, index) => {
      const wine = wines[index];
      const text = wine.querySelector<HTMLElement>('.wine-pairing')!;
      const block = dish.querySelector<HTMLElement>('.dish-block')!;
      return dish.offsetHeight === wine.offsetHeight && dish.offsetTop === wine.offsetTop
        && 6 + text.offsetHeight <= dish.offsetHeight - 4 - block.offsetHeight;
    });
  });
}

test('eight paired slots have real optical blur and grow together for longer copy', async ({ page }) => {
  await openPreview(page);
  await expect.poll(() => alignedSlots(page)).toBe(true);
  await expect(page.locator('.sheet-top')).toHaveCSS('backdrop-filter', 'blur(0.9px) contrast(0.96)');
  const names = await page.locator('.dish-en').allTextContents();
  expect(names.every(name => name.replace('Korean', 'korean') === name.toLowerCase())).toBe(true);
  await page.evaluate(() => {
    document.querySelector('.dish-en')!.textContent = 'a longer course description that wraps across several lines without colliding with the wine pairing above it';
    document.querySelector('.wine-pairing')!.textContent = 'A longer producer, appellation, cuvée and vintage, followed by a second description to test synchronized slot growth.';
  });
  await expect.poll(() => page.locator('#dish-list > li').first().evaluate(el => (el as HTMLElement).offsetHeight)).toBeGreaterThan(68);
  await expect.poll(() => alignedSlots(page)).toBe(true);
  const heights = await page.locator('.sheet').evaluateAll(elements => elements.map(el => (el as HTMLElement).offsetHeight));
  expect(heights[0]).toBe(heights[1]);
});

test('button, paper click, and keyboard toggle the two sheets and preserve readable native regions', async ({ page }) => {
  await openPreview(page);
  const toggle = page.locator('.toggle');
  const top = page.getByRole('region', { name: 'Tasting Course Menu' });
  await expect(page.getByRole('region', { name: 'Wine Pairing Menu' })).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => top.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).e)).toBe(-115);
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(() => top.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).e)).toBe(0);
  await top.click({ position: { x: 150, y: 100 } });
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await top.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
});

test('short drag springs back, long drag peels, and a return drag stacks again', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await openPreview(page);
  const top = page.locator('.sheet-top');
  const toggle = page.locator('.toggle');
  async function drag(dx: number) {
    const box = await top.boundingBox();
    const start = { x: box!.x + box!.width / 2, y: box!.y + 160 };
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + dx, start.y, { steps: 12 });
    await page.mouse.up();
  }
  const x = () => top.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).e);
  await drag(-30);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(async () => Math.abs(await x())).toBeLessThan(.1);
  await drag(-110);
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => Math.abs(await x() + 115)).toBeLessThan(.1);
  await drag(110);
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(async () => Math.abs(await x())).toBeLessThan(.1);
});

test('mobile keeps both sheets in view, supports touch taps, and respects reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 320, height: 820 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await openPreview(page);
  await page.getByRole('button', { name: 'Separate sheets' }).tap();
  await expect(page.locator('.stage')).toHaveAttribute('data-peeled', 'true');
  for (const sheet of await page.locator('.sheet').all()) {
    const box = await sheet.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
    await expect(sheet).toHaveCSS('transition-duration', '0s');
  }
  await expect.poll(() => alignedSlots(page)).toBe(true);
  await page.getByRole('button', { name: 'Stack sheets' }).tap();
  await expect(page.locator('.stage')).toHaveAttribute('data-peeled', 'false');
  await page.screenshot({ path: test.info().outputPath('mosu-standalone-mobile.png'), fullPage: true });
  await context.close();
});
