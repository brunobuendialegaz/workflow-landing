import { test, expect } from '@playwright/test';

const SCENES = ['laptop', 'summary', 'request', 'relay', 'rules', 'care'];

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

/** @param {{ left: number, top: number, right: number, bottom: number }} a @param {{ left: number, top: number, right: number, bottom: number }} b */
function overlaps(a, b) {
  return a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
}

test('puntos: 5000 en móvil y apaisado bajo, 14000 en escritorio', async ({ page }) => {
  test.setTimeout(120000);
  const errors = trackErrors(page);
  const sizes = [
    { width: 390, height: 844, count: 5000 },
    { width: 844, height: 390, count: 5000 },
    { width: 768, height: 500, count: 14000 },
    { width: 1280, height: 720, count: 14000 },
  ];
  for (const { width, height, count } of sizes) {
    await page.setViewportSize({ width, height });
    await page.goto(`./?debug=1&size=${width}x${height}#laptop`);
    await expect(page.locator('html')).toHaveAttribute('data-busy', 'false');
    await expect(page.locator('.debug-hud')).toContainText(`${count} pts`);
  }
  expect(errors).toEqual([]);
});

test('móvil y apaisado: las seis escenas caben, no se solapan y los botones quedan sobre la barra', async ({
  page,
}) => {
  test.setTimeout(450000);
  const errors = trackErrors(page);
  const sizes = [
    { width: 320, height: 568 },
    { width: 360, height: 640 },
    { width: 390, height: 844 },
    { width: 667, height: 375 },
    { width: 844, height: 390 },
  ];
  for (const { width, height } of sizes) {
    await page.setViewportSize({ width, height });
    for (const id of SCENES) {
      // Cada escena se carga como página nueva; cambiar solo el # animaría la transición.
      await page.goto(`./?debug=1&size=${width}x${height}&scene=${id}#${id}`);
      await expect(page.locator('html')).toHaveAttribute('data-busy', 'false');
      const info = await page.evaluate((sceneId) => {
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
        };
        const section = document.querySelector(`#${sceneId}`);
        return {
          figure: rect(section.querySelector('[data-figure]')),
          text: rect(section.querySelector('.scene-text')),
          actions: rect(section.querySelector('.scene-actions')),
          more: rect(section.querySelector('.scene-more')),
          pause: rect(section.querySelector('[data-cycle-pause]')),
          brand: rect(document.querySelector('.brand')),
          brandHome: rect(document.querySelector('.brand-home')),
          brandGithub: rect(document.querySelector('.brand-github')),
          oldLinks: document.querySelectorAll('.scene-link').length,
          bar: rect(document.querySelector('[data-scene-index]')),
          scroll: {
            w: section.scrollWidth,
            cw: section.clientWidth,
            h: section.scrollHeight,
            ch: section.clientHeight,
          },
        };
      }, id);
      const label = `${width}×${height} ${id}`;
      expect(overlaps(info.figure, info.text), `figura y texto ${label}`).toBe(false);
      expect(info.scroll.w, `ancho ${label}`).toBeLessThanOrEqual(info.scroll.cw + 1);
      expect(info.scroll.h, `alto ${label}`).toBeLessThanOrEqual(info.scroll.ch + 1);
      expect(info.actions.bottom, `acciones sobre la barra ${label}`).toBeLessThanOrEqual(info.bar.top + 0.5);
      expect(info.more.height, `alto de Más información ${label}`).toBeGreaterThanOrEqual(43.5);
      expect(info.pause.width, `ancho de pausa ${label}`).toBeGreaterThanOrEqual(43.5);
      expect(info.pause.height, `alto de pausa ${label}`).toBeGreaterThanOrEqual(43.5);
      expect(info.oldLinks, `botón antiguo en ${label}`).toBe(0);
      expect(info.brandHome.height, `alto de la marca ${label}`).toBeGreaterThanOrEqual(43.5);
      expect(info.brandHome.width, `ancho de la marca ${label}`).toBeGreaterThanOrEqual(43.5);
      expect(info.brandGithub.height, `alto de GitHub ${label}`).toBeGreaterThanOrEqual(43.5);
      expect(info.brandGithub.width, `ancho de GitHub ${label}`).toBeGreaterThanOrEqual(43.5);
      expect(overlaps(info.brand, info.text), `marca y texto ${label}`).toBe(false);
      expect(overlaps(info.brand, info.actions), `marca y acciones ${label}`).toBe(false);
    }
  }
  expect(errors).toEqual([]);
});

test.describe('barra táctil', () => {
  test.use({ hasTouch: true });

  test('los enlaces de la barra miden 44 px de alto en vertical y apaisado', async ({ page }) => {
    test.setTimeout(120000);
    const errors = trackErrors(page);
    for (const { width, height } of [{ width: 390, height: 844 }, { width: 844, height: 390 }]) {
      await page.setViewportSize({ width, height });
      await page.goto(`./?debug=1&size=${width}x${height}#laptop`);
      await expect(page.locator('html')).toHaveAttribute('data-busy', 'false');
      const coarse = await page.evaluate(() => matchMedia('(pointer: coarse)').matches);
      expect(coarse, `puntero táctil en ${width}×${height}`).toBe(true);
      const heights = await page.evaluate(() =>
        [...document.querySelectorAll('.index-link')].map((el) => el.getBoundingClientRect().height)
      );
      expect(heights.length, `enlaces en ${width}×${height}`).toBeGreaterThan(0);
      for (const h of heights) {
        expect(h, `alto de enlace en ${width}×${height}`).toBeGreaterThanOrEqual(43.5);
      }
    }
    expect(errors).toEqual([]);
  });
});
