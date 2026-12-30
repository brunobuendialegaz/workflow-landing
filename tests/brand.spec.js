import { test, expect } from '@playwright/test';

const PAGES = [
  '#laptop', '#summary', '#request', '#relay', '#rules', '#care',
  'laptop/', 'summary/', 'request/', 'relay/', 'rules/', 'care/',
];
const SIZES = [
  { width: 1280, height: 720 },
  { width: 960, height: 540 },
  { width: 844, height: 390 },
  { width: 390, height: 700 },
  { width: 360, height: 640 },
  { width: 375, height: 560 },
];
const CONTENT = '[data-figure], .scene-text > *, .scene-page > *';
const PORTFOLIO = 'https://bruno-buendia-dev-portfolio.vercel.app/';
const GITHUB = 'https://github.com/brunobuendialegaz/workflow-landing';

test('la marca y GitHub salen en todas las páginas sin pisar el texto ni la figura', async ({ page }) => {
  test.setTimeout(240000);
  for (const size of SIZES) {
    await page.setViewportSize(size);
    for (const path of PAGES) {
      await page.goto(path);
      const brand = page.locator('.brand');
      await expect(brand).toBeVisible();
      await expect(brand).toHaveText('BrunoBDev');
      const home = page.locator('.brand-home');
      const github = page.locator('.brand-github');
      await expect(home).toBeVisible();
      await expect(home).toHaveAttribute('href', PORTFOLIO);
      await expect(home.locator('svg')).toBeVisible();
      await expect(home).toHaveAttribute('target', '_blank');
      await expect(home).toHaveAttribute('rel', 'noopener');
      await expect(github).toBeVisible();
      await expect(github).toHaveAttribute('href', GITHUB);
      await expect(github).toHaveAttribute('aria-label', 'Ver el código en GitHub');
      await expect(github.locator('svg')).toBeVisible();
      await expect(github).toHaveAttribute('target', '_blank');
      await expect(github).toHaveAttribute('rel', 'noopener');
      await expect(page.locator('.scene-link')).toHaveCount(0);
      await expect(page.locator('main')).not.toContainText('Ver el código en GitHub');
      const boxes = await page.evaluate((contentSelector) => {
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
        };
        return {
          brand: rect(document.querySelector('.brand')),
          home: rect(document.querySelector('.brand-home')),
          github: rect(document.querySelector('.brand-github')),
          covered: [...document.querySelectorAll(contentSelector)]
            .filter((el) => {
              const b = el.getBoundingClientRect();
              const a = document.querySelector('.brand').getBoundingClientRect();
              return b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top;
            })
            .map((el) => el.className || el.tagName),
        };
      }, CONTENT);
      expect(boxes.covered, `${path} a ${size.width}×${size.height}`).toEqual([]);
      for (const [name, box] of [['marca', boxes.home], ['GitHub', boxes.github]]) {
        expect(box.height, `alto de ${name} en ${path} a ${size.width}×${size.height}`).toBeGreaterThanOrEqual(43.5);
        expect(box.width, `ancho de ${name} en ${path} a ${size.width}×${size.height}`).toBeGreaterThanOrEqual(43.5);
      }
      expect(boxes.brand.left, `${path} a ${size.width}×${size.height}`).toBeGreaterThanOrEqual(0);
      expect(boxes.brand.right, `${path} a ${size.width}×${size.height}`).toBeLessThanOrEqual(size.width + 0.5);
    }
  }
});

/** @param {import('@playwright/test').Page} page @param {string} where */
async function expectBrandClickable(page, where) {
  const hits = await page.evaluate(() =>
    ['.brand-home', '.brand-github'].map((selector) => {
      const el = document.querySelector(selector);
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { selector, ok: Boolean(hit && (hit === el || el.contains(hit))) };
    }),
  );
  for (const { selector, ok } of hits) expect(ok, `${where}: ${selector} tapado`).toBe(true);
}

test('los enlaces de la marca no quedan tapados en portada, tras cambiar de escena y en care/', async ({ page }) => {
  for (const size of [{ width: 360, height: 640 }, { width: 1280, height: 720 }]) {
    await page.setViewportSize(size);
    await page.goto('./');
    await expect(page.locator('html')).toHaveAttribute('data-busy', 'false');
    await expectBrandClickable(page, `portada a ${size.width}×${size.height}`);
    await page.mouse.move(size.width / 2, size.height / 2);
    await page.mouse.wheel(0, 120);
    await expect(page).toHaveURL(/#summary$/);
    await expect(page.locator('html')).toHaveAttribute('data-busy', 'false', { timeout: 6000 });
    await expectBrandClickable(page, `portada tras cambiar de escena a ${size.width}×${size.height}`);
    await page.goto('care/');
    await expectBrandClickable(page, `care/ a ${size.width}×${size.height}`);
  }
});

test('la marca y GitHub tienen foco visible con teclado a 360×640', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.goto('care/');
  for (const selector of ['.brand-home', '.brand-github']) {
    await page.keyboard.press('Tab');
    const link = page.locator(selector);
    await expect(link).toBeFocused();
    const outline = await link.evaluate((el) => {
      const style = getComputedStyle(el);
      return { style: style.outlineStyle, width: parseFloat(style.outlineWidth) };
    });
    expect(outline.style, `foco de ${selector}`).not.toBe('none');
    expect(outline.width, `foco de ${selector}`).toBeGreaterThanOrEqual(2);
  }
});

test('los iconos y la miniatura para compartir existen', async ({ page, request }) => {
  await page.goto('');
  const urls = await page.evaluate(() => [
    ...[...document.querySelectorAll('link[rel*="icon"]')].map((el) => el.href),
    // La miniatura lleva la dirección publicada: se prueba la misma ruta en local.
    new URL(document.querySelector('meta[property="og:image"]').content).pathname,
  ]);
  expect(urls).toHaveLength(4);
  for (const url of urls) expect((await request.get(url)).ok(), url).toBe(true);
});
