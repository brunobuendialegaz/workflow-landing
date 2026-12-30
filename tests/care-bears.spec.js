import { test, expect } from '@playwright/test';
import { BEARS } from '../src/scenes/care-bears.js';

/** @param {import('@playwright/test').Page} page */
async function trackWebGL(page) {
  await page.addInitScript(() => {
    window.__skyChart = { lines: null, draws: 0 };
    const proto = WebGL2RenderingContext.prototype;
    const bufferData = proto.bufferData;
    proto.bufferData = function (...args) {
      const data = args[1];
      if (data instanceof Float32Array && data.length === 56) {
        window.__skyChart.lines = Array.from(data);
      }
      return bufferData.apply(this, args);
    };
    const drawInstanced = proto.drawArraysInstanced;
    proto.drawArraysInstanced = function (...args) {
      window.__skyChart.draws += 1;
      return drawInstanced.apply(this, args);
    };
  });
}

/** @param {{ left: number, top: number, right: number, bottom: number }} a @param {{ left: number, top: number, right: number, bottom: number }} b */
function overlaps(a, b) {
  return a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
}

/**
 * Carga una escena y espera al estado estable.
 * @param {import('@playwright/test').Page} page
 * @param {{ width: number, height: number, id: string, font?: boolean }} options
 */
async function load(page, { width, height, id, font }) {
  await page.setViewportSize({ width, height });
  await page.goto(`./?debug=1&size=${width}x${height}&scene=${id}${font ? '&font=dejavu' : ''}#${id}`);
  await expect(page.locator('html')).toHaveAttribute('data-busy', 'false');
  await expect(page.locator('html')).toHaveClass(/has-canvas/);
  if (font) {
    await page.addStyleTag({ content: ":root { --font-sans: 'DejaVu Sans'; }" });
    await page.evaluate(() => {
      window.__skyChart.lines = null;
      window.__skyChart.draws = 0;
      window.dispatchEvent(new Event('resize'));
    });
  }
}

/** @param {import('@playwright/test').Page} page */
async function waitChart(page) {
  await page.waitForFunction(() => {
    const state = window.__skyChart;
    return Boolean(state) && state.lines !== null && state.draws > 0;
  });
}

/** @param {import('@playwright/test').Page} page */
async function expectNoChart(page) {
  await page.waitForTimeout(150);
  const state = await page.evaluate(() => ({
    lines: window.__skyChart?.lines ?? null,
    draws: window.__skyChart?.draws ?? 0,
  }));
  expect(state.lines).toBeNull();
  expect(state.draws).toBe(0);
}

test('las Osas se dibujan y no pisan texto, marca ni barra donde caben', async ({ page }) => {
  test.setTimeout(120000);
  await trackWebGL(page);
  const merLink = BEARS.links.findIndex(([a, b]) => a === 'mer' || b === 'mer');
  const merEnd = BEARS.links[merLink]?.[0] === 'mer' ? 0 : 1;
  const alkLink = BEARS.links.findIndex(([a, b]) => a === 'alk' || b === 'alk');
  const alkEnd = BEARS.links[alkLink]?.[0] === 'alk' ? 0 : 1;
  const sizes = [
    { width: 1280, height: 720 },
    { width: 844, height: 390 },
    { width: 390, height: 844 },
  ];
  for (const { width, height } of sizes) {
    await load(page, { width, height, id: 'care' });
    await waitChart(page);
    const info = await page.evaluate(
      ({ merLink, merEnd, alkLink, alkEnd }) => {
        const rect = (el) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
        };
        const lines = window.__skyChart.lines;
        const w = innerWidth;
        const h = innerHeight;
        /** @param {number} i @param {number} side 0 = inicio, 1 = fin */
        const endpoint = (i, side) => {
          const o = i * 4 + side * 2;
          return { x: ((lines[o] + 1) / 2) * w, y: ((1 - lines[o + 1]) / 2) * h };
        };
        const endpoints = [];
        for (let i = 0; i < lines.length / 4; i++) {
          endpoints.push(endpoint(i, 0), endpoint(i, 1));
        }
        const mer = endpoint(merLink, merEnd);
        const alk = endpoint(alkLink, alkEnd);
        return {
          length: lines.length,
          draws: window.__skyChart.draws,
          endpoints,
          span: Math.hypot(alk.x - mer.x, alk.y - mer.y),
          text: rect(document.querySelector('#care .scene-text')),
          brand: rect(document.querySelector('.brand')),
          bar: rect(document.querySelector('[data-scene-index]')),
        };
      },
      { merLink, merEnd, alkLink, alkEnd }
    );
    const label = `${width}×${height}`;
    expect(info.length, `líneas ${label}`).toBe(56);
    expect(info.draws, `dibujo ${label}`).toBeGreaterThan(0);
    expect(info.span, `tamaño Osa Mayor ${label}`).toBeGreaterThanOrEqual(80);
    for (const [name, box] of [['texto', info.text], ['marca', info.brand], ['barra', info.bar]]) {
      for (const p of info.endpoints) {
        const point = { left: p.x, right: p.x, top: p.y, bottom: p.y };
        expect(overlaps(point, box), `extremo pisa ${name} en ${label}`).toBe(false);
      }
    }
  }
});

test('con la letra ancha de DejaVu, 390×844 sigue dibujando dentro de su hueco', async ({ page }) => {
  test.setTimeout(60000);
  await trackWebGL(page);
  const merLink = BEARS.links.findIndex(([a, b]) => a === 'mer' || b === 'mer');
  const merEnd = BEARS.links[merLink]?.[0] === 'mer' ? 0 : 1;
  const alkLink = BEARS.links.findIndex(([a, b]) => a === 'alk' || b === 'alk');
  const alkEnd = BEARS.links[alkLink]?.[0] === 'alk' ? 0 : 1;
  await load(page, { width: 390, height: 844, id: 'care', font: true });
  await waitChart(page);
  const info = await page.evaluate(
    ({ merLink, merEnd, alkLink, alkEnd }) => {
      const lines = window.__skyChart.lines;
      const w = innerWidth;
      const h = innerHeight;
      const endpoint = (i, side) => {
        const o = i * 4 + side * 2;
        return { x: ((lines[o] + 1) / 2) * w, y: ((1 - lines[o + 1]) / 2) * h };
      };
      const endpoints = [];
      for (let i = 0; i < lines.length / 4; i++) {
        endpoints.push(endpoint(i, 0), endpoint(i, 1));
      }
      const mer = endpoint(merLink, merEnd);
      const alk = endpoint(alkLink, alkEnd);
      const rect = (el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
      };
      return {
        endpoints,
        span: Math.hypot(alk.x - mer.x, alk.y - mer.y),
        text: rect(document.querySelector('#care .scene-text')),
        brand: rect(document.querySelector('.brand')),
        bar: rect(document.querySelector('[data-scene-index]')),
      };
    },
    { merLink, merEnd, alkLink, alkEnd }
  );
  expect(info.span).toBeGreaterThanOrEqual(80);
  for (const [name, box] of [['texto', info.text], ['marca', info.brand], ['barra', info.bar]]) {
    for (const p of info.endpoints) {
      const point = { left: p.x, right: p.x, top: p.y, bottom: p.y };
      expect(overlaps(point, box), `extremo pisa ${name}`).toBe(false);
    }
  }
});

test('no dibuja en móviles bajos ni en escenas sin cielo propio', async ({ page }) => {
  test.setTimeout(90000);
  await trackWebGL(page);
  for (const { width, height, id } of [
    { width: 360, height: 640, id: 'care' },
    { width: 320, height: 568, id: 'care' },
    { width: 1280, height: 720, id: 'laptop' },
  ]) {
    await load(page, { width, height, id });
    await expectNoChart(page);
  }
});
