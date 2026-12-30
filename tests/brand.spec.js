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
  { width: 375, height: 560 },
];
const CONTENT = '[data-figure], .scene-text > *, .scene-page > *';

test('la marca sale en todas las páginas sin pisar el texto ni la figura', async ({ page }) => {
  test.setTimeout(240000);
  for (const size of SIZES) {
    await page.setViewportSize(size);
    for (const path of PAGES) {
      await page.goto(path);
      const brand = page.locator('.brand');
      await expect(brand).toBeVisible();
      await expect(brand).toHaveText('BrunoBDev');
      const covered = await page.evaluate((selector) => {
        const a = document.querySelector('.brand').getBoundingClientRect();
        return [...document.querySelectorAll(selector)]
          .filter((el) => {
            const b = el.getBoundingClientRect();
            return b.left < a.right && b.right > a.left && b.top < a.bottom && b.bottom > a.top;
          })
          .map((el) => el.className || el.tagName);
      }, CONTENT);
      expect(covered, `${path} a ${size.width}×${size.height}`).toEqual([]);
    }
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
