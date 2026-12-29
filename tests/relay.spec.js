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
function activeStep(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('#relay [data-cycle-steps] li')]
      .findIndex((li) => li.hasAttribute('data-active'))
  );
}

/**
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<string[]>}
 */
function cardOpacities(page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('#relay [data-cycle-steps] li')].map(
      (li) => getComputedStyle(li).opacity
    )
  );
}

test('el ciclo cambia de paso y la pausa congela y sigue al cambiar de escena', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackErrors(page);
  // En móvil la figura lleva menos puntos: el ciclo avanza más rápido con gráfica por software.
  await page.setViewportSize({ width: 390, height: 700 });
  await page.goto('./?debug=1#relay');
  const html = page.locator('html');
  const steps = page.locator('#relay [data-cycle-steps] li');
  const pause = page.locator('#relay [data-cycle-pause]');
  await expectIdle(page);
  await expect(steps).toHaveCount(4);
  await expect(steps.nth(0)).toHaveAttribute('data-active', 'true', { timeout: 2000 });
  await expect(pause).toBeVisible();
  await expect(pause).toHaveAttribute('aria-label', 'Pausar animación');
  await expect(pause).toHaveAttribute('title', 'Pausar animación');
  await expect(pause).toHaveAttribute('aria-pressed', 'false');

  // Solo comprobamos un cambio de paso; los tiempos finos van en Vitest.
  await expect(steps.nth(1)).toHaveAttribute('data-active', 'true', { timeout: 30000 });
  await expect(steps.nth(0)).not.toHaveAttribute('data-active', 'true');

  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  const frozen = await activeStep(page);
  await page.waitForTimeout(6500);
  expect(await activeStep(page)).toBe(frozen);
  await expect(page).toHaveURL(/#relay$/);

  // Espacio en el botón pausa y reanuda sin cambiar de escena.
  await pause.focus();
  await page.keyboard.press('Space');
  await expect(pause).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => document.documentElement.dataset.busy)).toBe('false');
  await page.keyboard.press('Space');
  await expect(pause).toHaveAttribute('aria-pressed', 'true');

  // La pausa sobrevive al cambio de escena; al volver el ciclo empieza en Planificar.
  await page.keyboard.press('ArrowUp');
  await expect(html).toHaveAttribute('data-busy', 'true');
  await expect(html).toHaveAttribute('data-busy', 'false', { timeout: 25000 });
  await expect(page).toHaveURL(/#summary$/);
  await expect(page.locator('#summary [data-cycle-pause]')).toHaveAttribute('aria-pressed', 'true');
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.index-link[href="#relay"]').click();
  await expect(html).toHaveAttribute('data-busy', 'true');
  await expect(html).toHaveAttribute('data-busy', 'false', { timeout: 25000 });
  await expect(page).toHaveURL(/#relay$/);
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  await expect(steps.nth(0)).toHaveAttribute('data-active', 'true');
  expect(await activeStep(page)).toBe(0);
  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'false');
  expect(errors).toEqual([]);
});

test.describe('con reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('de inicio: figura fija, todo encendido y sin botón de pausa', async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto('./?debug=1#relay');
    const html = page.locator('html');
    await expect(html).toHaveClass(/has-canvas/);
    await expect(html).not.toHaveClass(/is-stepped/);
    await expect(page.locator('#relay [data-cycle-pause]')).toBeHidden();
    await expect(page.locator('.debug-hud')).toContainText('estático');
    await expect(page.locator('.debug-hud')).toContainText('forma 2.00');
    const info = await page.evaluate(() =>
      [...document.querySelectorAll('#relay [data-cycle-steps] li')].map((li) => ({
        opacity: getComputedStyle(li).opacity,
        active: li.hasAttribute('data-active'),
        top: li.getBoundingClientRect().top,
      }))
    );
    expect(info).toHaveLength(4);
    for (const item of info) {
      expect(item.opacity).toBe('1');
      expect(item.active).toBe(false);
    }
    expect(new Set(info.map((item) => item.top)).size).toBe(4);
    await expect(page.locator('#relay h2')).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test('reduced motion en caliente quita y recupera los pasos y la pausa', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?debug=1#relay');
  const html = page.locator('html');
  const pause = page.locator('#relay [data-cycle-pause]');
  await expectIdle(page);
  await expect(pause).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(html).not.toHaveClass(/is-stepped/);
  await expect(pause).toBeHidden();
  await expect.poll(() => cardOpacities(page)).toEqual(['1', '1', '1', '1']);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(html).toHaveClass(/is-stepped/);
  await expectIdle(page);
  await expect(pause).toBeVisible();
  await expect(page.locator('#relay [data-cycle-steps] li[data-active]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('?nowebgl=1#relay: sin pasos, sin pausa y los cuatro textos legibles', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?nowebgl=1#relay');
  const html = page.locator('html');
  await expect(html).not.toHaveClass(/is-stepped/);
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('#relay [data-cycle-pause]')).toBeHidden();
  await expect(page.locator('#relay [data-cycle-steps] li')).toHaveCount(4);
  await expect(page.locator('#relay h2')).toHaveText('Quien critica nunca es quien planificó.');
  expect(await cardOpacities(page)).toEqual(['1', '1', '1', '1']);
  expect(errors).toEqual([]);
});

test('webglcontextlost en relay deja los cuatro pasos visibles y sin pausa', async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto('./?debug=1#relay');
  const html = page.locator('html');
  const pause = page.locator('#relay [data-cycle-pause]');
  await expectIdle(page);
  await page.evaluate(() => {
    const canvas = document.querySelector('canvas.stage-canvas');
    const gl = canvas instanceof HTMLCanvasElement ? canvas.getContext('webgl2') : null;
    const ext = gl?.getExtension('WEBGL_lose_context');
    if (ext) ext.loseContext();
    else canvas?.dispatchEvent(new Event('webglcontextlost'));
  });
  await expect(html).not.toHaveClass(/has-canvas/);
  await expect(html).not.toHaveClass(/is-stepped/);
  await expect(pause).toBeHidden();
  await expect(page.locator('#relay [data-cycle-steps] li[data-active]')).toHaveCount(0);
  await expect.poll(() => cardOpacities(page)).toEqual(['1', '1', '1', '1']);
  expect(errors).toEqual([]);
});
