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
  await expect(page.locator('.sheet-top')).toHaveCSS('backdrop-filter', 'blur(0.3px) contrast(0.96)');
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

for (const width of [1280, 390]) {
  test(`return drag magnetically aligns both sheets and lets go again at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await openPreview(page);
    const top = page.locator('.sheet-top');
    const pose = () => page.locator('.sheet').evaluateAll(sheets => sheets.map(sheet => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(sheet).transform);
      return { x: matrix.e, y: matrix.f, angle: Math.atan2(matrix.b, matrix.a) * 180 / Math.PI };
    }));
    const zoom = await page.locator('.menu').evaluate(el => Number(getComputedStyle(el).zoom));
    const extent = width > 600 ? 115 : 45;
    for (const sign of [-1, 1]) {
      // Open in either direction; opening remains direct manipulation.
      let box = (await top.boundingBox())!;
      let start = { x: box.x + box.width / 2, y: box.y + 160 * zoom };
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(start.x + sign * 110 * zoom, start.y, { steps: 8 });
      await page.mouse.up();
      await expect.poll(async () => (await pose())[1].x).toBe(sign * extent);
      box = (await top.boundingBox())!;
      start = { x: box.x + box.width / 2, y: box.y + 160 * zoom };
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      const moveTo = async (screenX: number) => page.mouse.move(start.x + screenX - sign * extent * zoom, start.y);
      const guide = page.locator('.snap-guides');
      await moveTo(sign * 7);
      expect((await pose())[1].x).toBeCloseTo(sign * 7 / zoom, 2);
      await expect(guide).toHaveCSS('opacity', '0');
      // Capture is exact in this event, with no spring or waiting for settlement.
      await moveTo(sign * 5);
      const [back, front] = await pose();
      expect(front).toEqual({ x: 0, y: 0, angle: 0 });
      expect(back).toEqual({ x: 7, y: 4, angle: 0 });
      await expect(guide).toHaveCSS('opacity', '1');
      await expect(guide).toHaveAttribute('aria-hidden', 'true');
      await expect(page.locator('.stage')).toHaveAttribute('data-peeled', 'true');
      await moveTo(sign * 9);
      expect((await pose())[1].x).toBe(0);
      await moveTo(sign * 11);
      expect((await pose())[1].x).toBeCloseTo(sign * 11 / zoom, 2);
      await expect(guide).toHaveCSS('opacity', '0');
      await moveTo(sign * 12);
      expect((await pose())[1].x).toBeCloseTo(sign * 12 / zoom, 2);
      await moveTo(sign * 5);
      expect((await pose())[1].x).toBe(0);
      await expect(guide).toHaveCSS('opacity', '1');
      if (sign === 1) await page.screenshot({ path: test.info().outputPath('paper-snap-guide.png') });
      await page.mouse.up();
      await expect(page.locator('.stage')).toHaveAttribute('data-peeled', 'false');
      await expect(guide).toHaveCSS('opacity', '0');
      expect((await pose())[1].x).toBe(0);
    }
  });
}

test('snap guides clear on interruption and zero distance disables capture', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  for (const action of ['cancel', 'resize', 'reset', 'reduce', 'disable']) {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await openPreview(page);
    const top = page.locator('.sheet-top');
    const guide = page.locator('.snap-guides');
    await page.locator('.toggle').focus();
    await page.keyboard.press('Enter');
    const zoom = await page.locator('.menu').evaluate(el => Number(getComputedStyle(el).zoom));
    const box = (await top.boundingBox())!;
    const start = { x: box.x + box.width / 2, y: box.y + 160 * zoom };
    await top.evaluate(el => el.addEventListener('pointerdown', event => {
      (el as HTMLElement).dataset.pointerId = String((event as PointerEvent).pointerId);
    }, { once: true }));
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await page.mouse.move(start.x + 115 * zoom - 5, start.y);
    await expect(guide).toHaveCSS('opacity', '1');
    const lineWidth = await guide.evaluate(el => parseFloat(getComputedStyle(el, '::before').height));
    expect(lineWidth * zoom).toBeCloseTo(1, 2);
    if (action === 'cancel') await top.dispatchEvent('pointercancel', { pointerId: Number(await top.getAttribute('data-pointer-id')), isPrimary: true });
    if (action === 'resize') await page.setViewportSize({ width: 1100, height: 1000 });
    if (action === 'reset') await page.getByRole('button', { name: 'Reset defaults' }).evaluate(el => (el as HTMLButtonElement).click());
    if (action === 'reduce') await page.emulateMedia({ reducedMotion: 'reduce' });
    if (action === 'disable') await tuneRange(page, 'Snap distance', 0);
    await expect(guide).toHaveCSS('opacity', '0');
    await expect(page.locator('.stage')).toHaveAttribute('data-dragging', 'false');
    await page.mouse.up();
    if (action === 'disable') {
      await top.focus();
      // Start peeled regardless of whether the interrupted native click was delivered.
      if (await page.locator('.toggle').getAttribute('aria-pressed') === 'false') await page.keyboard.press('Space');
      const next = (await top.boundingBox())!;
      await page.mouse.move(next.x + next.width / 2, next.y + 160 * zoom);
      await page.mouse.down();
      await page.mouse.move(next.x + next.width / 2 + 115 * zoom - 5, next.y + 160 * zoom);
      expect(await top.evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).e)).toBeCloseTo(-5 / zoom, 2);
      await expect(guide).toHaveCSS('opacity', '0');
      await page.mouse.up();
      await page.getByRole('button', { name: 'Reset defaults' }).click();
      await expect(page.getByLabel('Snap distance', { exact: true })).toHaveValue('6');
    }
  }
});

async function tuneRange(page: Page, name: string, value: number) {
  await page.getByLabel(name, { exact: true }).evaluate((input, next) => {
    (input as HTMLInputElement).value = String(next);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, value);
}

test('live optical controls update the paper and reset restores the Saved defaults', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await openPreview(page);
  const panel = page.locator('.tuner');
  const box = await panel.boundingBox();
  expect(box!.x + box!.width).toBe(1440 - 16);
  const opacity = page.getByLabel('Vellum upper opacity', { exact: true });
  await opacity.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(opacity).toHaveValue('0.44');
  await expect(page.locator('.sheet-top')).toHaveCSS('background-image', /0\.44/);
  await tuneRange(page, 'Backdrop blur', .6);
  await expect(page.locator('.sheet-top')).toHaveCSS('backdrop-filter', 'blur(0.6px) contrast(0.96)');
  await page.getByLabel('Paper blending', { exact: true }).selectOption('multiply');
  await expect(page.locator('.sheet-top')).toHaveCSS('mix-blend-mode', 'multiply');
  await expect(page.locator('.tuner-state')).toHaveText('Custom values');
  await page.getByText('Paper & ink colors', { exact: true }).click();
  await page.getByLabel('Pairing ink', { exact: true }).evaluate(input => {
    (input as HTMLInputElement).value = '#303030';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await expect(page.locator('.wine-pairing').first()).toHaveCSS('color', 'rgb(48, 48, 48)');
  await page.getByRole('button', { name: 'Reset defaults' }).click();
  await expect(opacity).toHaveValue('0.45');
  await expect(page.locator('.sheet-top')).toHaveCSS('backdrop-filter', 'blur(0.3px) contrast(0.96)');
  await expect(page.locator('.sheet-top')).toHaveCSS('mix-blend-mode', 'normal');
  await expect(page.locator('.wine-pairing').first()).toHaveCSS('color', 'rgb(92, 88, 82)');
  await expect(page.locator('.desk')).toHaveCSS('background-color', 'rgb(251, 251, 250)');
  await expect(page.locator('.tuner-state')).toHaveText('Saved defaults');
});

test('type, geometry, pose, and timing controls update the live sheets without breaking shared slots', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await openPreview(page);
  await page.getByText('Typography', { exact: true }).click();
  await tuneRange(page, 'Pairing size', 20);
  await tuneRange(page, 'Pairing weight', 600);
  await expect(page.locator('.wine-pairing').first()).toHaveCSS('font-size', '20px');
  await expect(page.locator('.wine-pairing').first()).toHaveCSS('font-weight', '600');
  await page.getByText('Sheet & slot geometry', { exact: true }).click();
  await tuneRange(page, 'Paper width', 300);
  await tuneRange(page, 'Left margin', 70);
  await tuneRange(page, 'Pairing vertical offset', 20);
  await expect(page.locator('.sheet-top')).toHaveCSS('width', '300px');
  await expect.poll(() => page.evaluate(() => {
    const dishes = [...document.querySelectorAll<HTMLElement>('#dish-list > li')];
    const wines = [...document.querySelectorAll<HTMLElement>('#wine-list > li')];
    return dishes.every((dish, index) => {
      const wine = wines[index];
      const text = wine.querySelector<HTMLElement>('.wine-pairing')!;
      const block = dish.querySelector<HTMLElement>('.dish-block')!;
      return dish.offsetHeight === wine.offsetHeight && dish.offsetTop === wine.offsetTop
        && text.offsetTop + text.offsetHeight <= dish.offsetHeight - 4 - block.offsetHeight;
    });
  })).toBe(true);
  await page.getByText('Stack & peel positions', { exact: true }).click();
  await tuneRange(page, 'Stack · backing X', 18);
  await expect.poll(() => page.locator('.sheet-bottom').evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).e)).toBe(18);
  await tuneRange(page, 'Peel · top travel', 160);
  await page.getByText('Motion', { exact: true }).click();
  await tuneRange(page, 'Toggle duration', 0);
  await page.getByRole('button', { name: 'Separate sheets', exact: true }).click();
  await expect.poll(() => page.locator('.sheet-top').evaluate(el => new DOMMatrixReadOnly(getComputedStyle(el).transform).e)).toBe(-160);
});

test('compact tuning panel can export chosen values when clipboard access is unavailable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 820 });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => { throw new Error('Clipboard unavailable'); } } });
  });
  await openPreview(page);
  const panel = page.locator('.tuner');
  await expect(panel).not.toHaveAttribute('open');
  await panel.locator(':scope > summary').click();
  await tuneRange(page, 'Vellum upper opacity', .42);
  await page.getByRole('button', { name: 'Copy values' }).click();
  const exportField = page.getByRole('textbox', { name: 'Exported tuning values' });
  await expect(exportField).toBeVisible();
  const values = JSON.parse(await exportField.inputValue());
  expect(values.values.topOpacity).toBe(.42);
  expect(values.values.blur).toBe(.3);
  expect(values.values.magneticRange).toBe(6);
  expect(values.values.background).toBe('#fbfbfa');
  const bounds = await panel.boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320);
  expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(820);
  await page.screenshot({ path: test.info().outputPath('mosu-mobile-tuner.png'), fullPage: true });
  await page.getByText('Stack & peel positions', { exact: true }).click();
  await tuneRange(page, 'Mobile · top travel', 90);
  await tuneRange(page, 'Mobile · backing travel', 15);
  await panel.locator(':scope > summary').click();
  await page.getByRole('button', { name: 'Separate sheets', exact: true }).focus();
  await page.keyboard.press('Enter');
  for (const sheet of await page.locator('.sheet').all()) {
    const box = await sheet.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  }
});
