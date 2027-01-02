import { test, expect } from '@playwright/test';

/** @param {import('@playwright/test').Page} page */
function trackErrors(page) {
  /** @type {string[]} */
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  return errors;
}

/** @param {import('@playwright/test').Page} page */
async function expectIdle(page) {
  await expect(page.locator('html')).toHaveAttribute('data-busy', 'false');
}

/** @param {import('@playwright/test').Page} page */
async function countDraws(page) {
  await page.addInitScript(() => {
    /** @type {number} */ (window).__draws = 0;
    const original = WebGL2RenderingContext.prototype.drawArrays;
    WebGL2RenderingContext.prototype.drawArrays = function (...args) {
      /** @type {number} */ (window).__draws += 1;
      return original.apply(this, args);
    };
  });
}

/** Deja pasar dos fotogramas, para no medir antes de un dibujo pendiente.
 * @param {import('@playwright/test').Page} page */
function nextFrames(page) {
  return page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

/** @param {import('@playwright/test').Page} page */
function draws(page) {
  return page.evaluate(() => /** @type {number} */ (window).__draws);
}

test('el botón de pausa está en las seis escenas', async ({ page }) => {
  const errors = trackErrors(page);
  for (const id of ['laptop', 'summary', 'request', 'relay', 'rules', 'care']) {
    await page.goto(`./?debug=1&scene=${id}#${id}`);
    await expectIdle(page);
    const pause = page.locator(`#${id} [data-cycle-pause]`);
    await expect(pause).toBeVisible();
    await expect(pause).toHaveAttribute('aria-pressed', 'false');
    await expect(pause).toHaveAttribute('aria-label', 'Pausar animación');
    await expect(pause).toHaveAttribute('title', 'Pausar animación');
  }
  await expect(page.locator('[data-cycle-pause]')).toHaveCount(6);
  expect(errors).toEqual([]);
});

test('la pausa sigue al cambiar de escena y se quita al volver a pulsar', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackErrors(page);
  await page.goto('./?debug=1#laptop');
  const html = page.locator('html');
  const buttons = page.locator('[data-cycle-pause]');
  await expectIdle(page);
  await expect(buttons).toHaveCount(6);

  await page.locator('#laptop [data-cycle-pause]').click();
  for (let i = 0; i < 6; i++) await expect(buttons.nth(i)).toHaveAttribute('aria-pressed', 'true');

  await page.keyboard.press('ArrowDown');
  await expect(html).toHaveAttribute('data-busy', 'true');
  await expect(html).toHaveAttribute('data-busy', 'false', { timeout: 25000 });
  await expect(page).toHaveURL(/#summary$/);
  const summaryPause = page.locator('#summary [data-cycle-pause]');
  await expect(summaryPause).toBeVisible();
  await expect(summaryPause).toHaveAttribute('aria-pressed', 'true');

  await summaryPause.click();
  for (let i = 0; i < 6; i++) await expect(buttons.nth(i)).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});

test('en pausa, el montaje inicial termina y la forma queda en 1', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackErrors(page);
  // El bucle topa dt a 0,05 s: hacen falta al menos 52 fotogramas, lentos con render por software.
  await page.setViewportSize({ width: 390, height: 700 });
  await page.addInitScript(() => {
    const w = /** @type {any} */ (window);
    w.__formLoc = null;
    w.__form = null;
    const getLocation = WebGL2RenderingContext.prototype.getUniformLocation;
    WebGL2RenderingContext.prototype.getUniformLocation = function (program, name) {
      const location = getLocation.call(this, program, name);
      if (name === 'uForm') w.__formLoc = location;
      return location;
    };
    const uniform1f = WebGL2RenderingContext.prototype.uniform1f;
    WebGL2RenderingContext.prototype.uniform1f = function (location, value) {
      if (location !== null && location === w.__formLoc) w.__form = value;
      return uniform1f.call(this, location, value);
    };
  });
  await page.goto('./#laptop');
  const pause = page.locator('#laptop [data-cycle-pause]');
  await expect(pause).toBeVisible();
  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => page.evaluate(() => /** @type {number | null} */ (window).__form)).not.toBeNull();
  const atPause = await page.evaluate(() => /** @type {number} */ (window).__form);
  expect(atPause, 'el montaje debe seguir a medias al pausar').toBeLessThan(1);
  await expect
    .poll(() => page.evaluate(() => /** @type {number} */ (window).__form), { timeout: 120000 })
    .toBe(1);
  expect(errors).toEqual([]);
});

test('en pausa, laptop se queda quieta de verdad', async ({ page }) => {
  test.setTimeout(180000);
  const errors = trackErrors(page);
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('./#laptop');
  await expectIdle(page);
  const pause = page.locator('#laptop [data-cycle-pause]');
  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  // El puntero suelta el reposo a los 1,5 s y el balanceo converge; con `time` congelado.
  await page.waitForTimeout(2000);
  let settled = await page.screenshot();
  await expect
    .poll(
      async () => {
        await page.waitForTimeout(300);
        await nextFrames(page);
        const next = await page.screenshot();
        const same = next.equals(settled);
        settled = next;
        return same;
      },
      { timeout: 120000 }
    )
    .toBe(true);
  await page.waitForTimeout(1000);
  expect((await page.screenshot()).equals(settled)).toBe(true);
  expect(errors).toEqual([]);
});

test('con la pestaña oculta no se dibuja y al volver sí', async ({ page }) => {
  const errors = trackErrors(page);
  await countDraws(page);
  await page.goto('./?debug=1');
  await expectIdle(page);
  await expect.poll(() => draws(page)).toBeGreaterThan(0);

  await page.evaluate(() => {
    /** @type {boolean} */ (window).__hidden = true;
    Object.defineProperty(document, 'hidden', {
      configurable: true,
      get: () => /** @type {boolean} */ (window).__hidden,
    });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.waitForTimeout(200);
  await page.evaluate(() => {
    /** @type {number} */ (window).__draws = 0;
  });
  await page.waitForTimeout(600);
  expect(await draws(page)).toBe(0);

  await page.evaluate(() => {
    /** @type {boolean} */ (window).__hidden = false;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(() => draws(page)).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test.describe('con reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('no dibuja mientras se espera sin hacer scroll', async ({ page }) => {
    const errors = trackErrors(page);
    await countDraws(page);
    await page.goto('./?debug=1');
    await expect(page.locator('html')).toHaveClass(/has-canvas/);
    await expect(page.locator('.debug-hud')).toContainText('estático');
    // El primer aviso del ResizeObserver llega después y vuelve a dibujar una vez.
    await nextFrames(page);
    await page.evaluate(() => {
      /** @type {number} */ (window).__draws = 0;
    });
    await page.waitForTimeout(700);
    expect(await draws(page)).toBe(0);

    await page.evaluate(() => window.scrollTo(0, document.querySelector('#summary').offsetTop));
    await expect.poll(() => draws(page)).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
});
