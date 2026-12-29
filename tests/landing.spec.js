import { test, expect } from '@playwright/test';

// Literales a propósito: quien aprende debe romperlos y ver fallar la prueba.
const H1 = 'Un ThinkPad, siempre encendido.';
const TAB_TITLE = 'Un día con mi asistente de IA';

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

test('carga con WebGL2', async ({ page }) => {
  // Si fallase, la web no se sirve bien bajo /workflow-landing o el motor no arranca.
  const errors = trackErrors(page);
  const response = await page.goto('./');
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle(TAB_TITLE);
  const h1 = page.locator('h1');
  await expect(h1).toBeVisible();
  await expect(h1).toHaveText(H1);
  await expect(page.locator('canvas.stage-canvas')).toHaveCount(1);
  await expect(page.locator('html')).toHaveClass(/has-canvas/);
  // Deja correr dos fotogramas: un error del bucle de dibujo saltaría aquí.
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
  );
  expect(errors).toEqual([]);
});

test('?nowebgl=1&debug=1 cae al fallback CSS', async ({ page }) => {
  // Si fallase, el atajo sin WebGL dejaría canvas o clase has-canvas u ocultaría el texto.
  const errors = trackErrors(page);
  await page.goto('./?nowebgl=1&debug=1');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('.debug-hud')).toContainText('fallback CSS');
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/has-canvas/);
  expect(errors).toEqual([]);
});

test('sin WebGL2 cae al fallback CSS', async ({ page }) => {
  // Si fallase, un navegador sin WebGL2 rompería la página o dejaría un canvas vacío.
  const errors = trackErrors(page);
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === 'webgl2') return null;
      return original.call(this, type, ...args);
    };
  });
  await page.goto('./?debug=1');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('.debug-hud')).toContainText('fallback CSS');
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/has-canvas/);
  expect(errors).toEqual([]);
});

test('?debug=1: la forma pasa de 0.00 a 1.00 al bajar y vuelve al subir', async ({ page }) => {
  // Si fallase, el scroll no estaría mezclando las poses o el encuadre se mediría mal.
  const errors = trackErrors(page);
  await page.goto('./?debug=1');
  const hud = page.locator('.debug-hud');
  await expect(hud).toContainText('forma 0.00');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(hud).toContainText('forma 1.00');
  // Un alto muy distinto: con medidas viejas, el fondo de la página no llegaría a 1.00.
  await page.setViewportSize({ width: 900, height: 500 });
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(hud).toContainText('forma 1.00');
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect(hud).toContainText('forma 0.00');
  expect(errors).toEqual([]);
});

test.describe('con reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('?debug=1: la forma muestra 0.00 arriba y 1.00 abajo', async ({ page }) => {
    // Si fallase, el modo estático no actualizaría la pose mostrada al hacer scroll.
    const errors = trackErrors(page);
    await page.goto('./?debug=1');
    const hud = page.locator('.debug-hud');
    await expect(hud).toContainText('forma 0.00');
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(hud).toContainText('forma 1.00');
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(hud).toContainText('forma 0.00');
    expect(errors).toEqual([]);
  });
});
