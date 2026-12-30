import { test, expect } from '@playwright/test';
import { frame } from '../src/engine/frame.js';
import { isNarrowLayout, sunAt } from '../src/engine/sky-arc.js';
import { hexToRgb } from '../src/engine/palette.js';
import { maxSkyLum, limitColor, CONTRAST } from '../src/engine/legibility.js';
import relay from '../src/scenes/relay.js';

const SIZES = [
  { width: 1280, height: 720, logo: 48, four: true },
  { width: 960, height: 540, logo: 48, four: true },
  { width: 1024, height: 500, logo: 48, four: false },
  { width: 844, height: 390, logo: 36, four: false },
  { width: 390, height: 700, logo: 36, four: false },
  { width: 375, height: 560, logo: 36, four: false },
  { width: 600, height: 500, logo: 40, four: false, allowScroll: true },
];

/** @param {{ left: number, top: number, right: number, bottom: number }} a @param {{ left: number, top: number, right: number, bottom: number }} b */
function overlaps(a, b) {
  return a.left < b.right - 0.5 && a.right > b.left + 0.5 && a.top < b.bottom - 0.5 && a.bottom > b.top + 0.5;
}

/** @param {string} css */
function parseRgb(css) {
  const n = (css.match(/[\d.]+/g) ?? []).map(Number);
  return [n[0] / 255, n[1] / 255, n[2] / 255];
}

/** @param {number[]} a @param {number[]} b */
function contrast(a, b) {
  const lum = (c) => {
    const l = c.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
  };
  const la = lum(a);
  const lb = lum(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const INK = hexToRgb('#f2efe9');
const MUTED = hexToRgb('#d6d2cb');
const ACCENT = hexToRgb(relay.sky.accent);
const MAX_LUM = maxSkyLum([INK, MUTED, ACCENT], Boolean(relay.cycle));

/** Color del cielo bajo la máscara del texto (degradado ya limitado a MAX_LUM). */
function skyColor(u, v) {
  const sky = relay.sky;
  const top = hexToRgb(sky.top);
  const mid = hexToRgb(sky.mid);
  const bottom = hexToRgb(sky.bottom);
  const s = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const upper = mid.map((c, i) => c + (top[i] - c) * s(0.45, 1, v));
  const base = bottom.map((c, i) => c + (upper[i] - c) * s(-0.05, 0.55, v));
  return limitColor(base, MAX_LUM);
}

/** @param {import('@playwright/test').Page} page */
async function waitCloud(page) {
  await expect(page.locator('html')).toHaveAttribute('data-busy', 'false');
  await expect(page.locator('html')).toHaveAttribute('data-cloud-ready', 'true');
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

/**
 * Contraste real con los píxeles del cielo bajo `.scene-text` (oculta el texto para medir).
 * @param {import('@playwright/test').Page} page
 * @param {{ width: number, height: number }} size
 */
async function contrastUnderText(page, size) {
  const rect = await page.evaluate(() => {
    const text = document.querySelector('#relay .scene-text');
    if (!text) throw new Error('Falta .scene-text');
    const r = text.getBoundingClientRect();
    for (const el of document.querySelectorAll('.scene-text, .brand, .scene-index, .debug-hud, .cloud-caption')) {
      if (el instanceof HTMLElement) el.style.visibility = 'hidden';
    }
    return { x: r.left, y: r.top, width: r.width, height: r.height };
  });
  const clip = {
    x: Math.max(0, Math.floor(rect.x)),
    y: Math.max(0, Math.floor(rect.y)),
    width: Math.min(size.width - Math.max(0, Math.floor(rect.x)), Math.ceil(rect.width), size.width),
    height: Math.min(size.height - Math.max(0, Math.floor(rect.y)), Math.ceil(rect.height), size.height),
  };
  await page.waitForTimeout(50);
  const shot = await page.screenshot({ clip });
  const result = await page.evaluate(
    async ({ url, clip, colors }) => {
      const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      const lum = (c) => 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]);
      const ratio = (a, b) => {
        const la = lum(a);
        const lb = lum(b);
        return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
      };
      const img = new Image();
      img.src = url;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0);
      const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      const pixels = [];
      const luminances = [];
      for (let i = 0; i < data.length; i += 4) {
        const rgb = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
        pixels.push(rgb);
        luminances.push(lum(rgb));
      }
      luminances.sort((a, b) => a - b);
      const target = luminances[Math.floor((luminances.length - 1) * 0.9)];
      let closest = pixels[0];
      let best = Infinity;
      for (const rgb of pixels) {
        const d = Math.abs(lum(rgb) - target);
        if (d < best) {
          best = d;
          closest = rgb;
        }
      }
      return {
        count: pixels.length,
        contrasts: colors.map((spec) => {
          const fg = parse(spec.color);
          const rendered = fg.map((v, i) => spec.opacity * v + (1 - spec.opacity) * closest[i]);
          return ratio(rendered, closest);
        }),
      };
    },
    {
      url: `data:image/png;base64,${shot.toString('base64')}`,
      clip,
      colors: [
        { color: '#f2efe9', opacity: 1 },
        { color: '#d6d2cb', opacity: 1 },
        { color: relay.sky.accent, opacity: 1 },
        { color: '#f2efe9', opacity: 0.75 },
      ],
    }
  );
  expect(result.count).toBeGreaterThan(100);
  for (const value of result.contrasts) expect(value).toBeGreaterThanOrEqual(CONTRAST);
}

test('encaje de relay en siete tamaños: sin solapes ni desbordes, logo legible y tarjetas', async ({ page }) => {
  test.setTimeout(120000);
  for (const size of SIZES) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto(`./?debug=1&t=6&size=${size.width}#relay`);
    await expect(page.locator('html')).toHaveAttribute('data-busy', 'false');
    await expect(page.locator('html')).toHaveAttribute('data-cloud-ready', 'true');
    await expect(page.locator('#relay [data-cloud-caption]')).toHaveAttribute('data-visible', '', { timeout: 20000 });
    await page.waitForTimeout(650);
    const info = await page.evaluate(() => {
      const rect = (el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      };
      const section = document.querySelector('#relay');
      const caption = section.querySelector('[data-cloud-caption]');
      const li = [...section.querySelectorAll('[data-cycle-steps] li')];
      return {
        view: { width: innerWidth, height: innerHeight },
        figure: rect(section.querySelector('[data-figure]')),
        text: rect(section.querySelector('.scene-text')),
        brand: rect(document.querySelector('.brand')),
        bar: rect(document.querySelector('[data-scene-index]')),
        caption: caption ? { ...rect(caption), visible: caption.hasAttribute('data-visible') } : null,
        actions: rect(section.querySelector('.scene-actions')),
        scroll: { w: section.scrollWidth, cw: section.clientWidth, h: section.scrollHeight, ch: section.clientHeight },
        cards: li.map((item) => ({
          rect: rect(item),
          opacity: Number(getComputedStyle(item).opacity),
          active: item.hasAttribute('data-active'),
          glass: item.hasAttribute('data-active') || Boolean(item.closest('[data-cycle-steps]').hasAttribute('data-cycle-rest')),
          color: getComputedStyle(item.querySelector('strong')).color,
        })),
      };
    });
    const label = `${size.width}×${size.height}`;

    expect(overlaps(info.figure, info.text), `figura y texto ${label}`).toBe(false);
    expect(overlaps(info.brand, info.figure), `marca y figura ${label}`).toBe(false);
    expect(overlaps(info.brand, info.text), `marca y texto ${label}`).toBe(false);
    expect(info.figure.bottom, `figura sobre la barra ${label}`).toBeLessThanOrEqual(info.bar.top + 0.5);
    expect(info.scroll.w, `ancho ${label}`).toBeLessThanOrEqual(info.scroll.cw + 1);
    if (!size.allowScroll) {
      expect(info.scroll.h, `alto ${label}`).toBeLessThanOrEqual(info.scroll.ch + 1);
      expect(info.actions.bottom, `acciones sobre la barra ${label}`).toBeLessThanOrEqual(info.bar.top + 0.5);
    }
    expect(info.caption?.visible, `rótulo visible ${label}`).toBe(true);
    if (info.caption) {
      expect(overlaps(info.caption, info.text), `rótulo y texto ${label}`).toBe(false);
      expect(overlaps(info.caption, info.brand), `rótulo y marca ${label}`).toBe(false);
      expect(overlaps(info.caption, info.bar), `rótulo y barra ${label}`).toBe(false);
    }

    const visible = info.cards.filter((card) => card.opacity > 0.05);
    expect(visible.length, `tarjetas visibles ${label}`).toBe(size.four ? 4 : 1);
    expect(info.cards.filter((card) => card.active).length, `activa ${label}`).toBe(1);
    if (size.four) {
      for (let i = 0; i < info.cards.length; i++) {
        for (let j = i + 1; j < info.cards.length; j++) {
          expect(overlaps(info.cards[i].rect, info.cards[j].rect), `tarjetas ${label}`).toBe(false);
        }
      }
    }

    const narrow = isNarrowLayout(size.width, size.height);
    const fitted = frame(
      { x: info.figure.left, y: info.figure.top, width: info.figure.width, height: info.figure.height },
      info.view,
      sunAt(relay.sky.sun.x, narrow)
    );
    const unit = (fitted.scale[0] * info.view.width) / 2;
    // Diámetros reales de los logos: esquina 0.704·unit y coordinador 0.640·unit.
    expect(0.704 * unit, `nube de esquina ${label}`).toBeGreaterThanOrEqual(size.logo);
    expect(0.64 * unit, `coordinador ${label}`).toBeGreaterThanOrEqual(size.logo);

    for (const card of visible) {
      const u = (card.rect.left + card.rect.width / 2) / info.view.width;
      const v = 1 - (card.rect.top + card.rect.height / 2) / info.view.height;
      let bg = skyColor(u, v);
      if (card.glass) bg = bg.map((c) => c + (1 - c) * 0.03);
      const fg = parseRgb(card.color);
      const rendered = card.glass ? fg : bg.map((c, i) => c + (fg[i] - c) * card.opacity);
      expect(contrast(rendered, bg), `contraste tarjeta ${label}`).toBeGreaterThanOrEqual(CONTRAST);
    }
  }
});

test('contraste real bajo el texto con eclipse (t=3.75) y con paso y «Coordina» (t=6)', async ({ page }) => {
  test.setTimeout(180000);
  for (const size of [{ width: 1280, height: 720 }, { width: 390, height: 700 }]) {
    await page.setViewportSize(size);
    for (const time of [3.75, 6]) {
      await page.goto(`./?debug=1&t=${time}&w=${size.width}#relay`);
      await waitCloud(page);
      await contrastUnderText(page, size);
    }
  }
});

test('con poco movimiento los logos de las nubes miden al menos 40 px y el rótulo no pisa el texto', async ({ page }) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sizes = [[390, 700], [360, 640], [320, 568], [375, 560], [600, 500]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    await page.goto(`./?debug=1&w=${width}#relay`);
    await expect(page.locator('html')).toHaveAttribute('data-cloud-ready', 'true');
    const info = await page.evaluate(() => {
      const rect = (el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      };
      const section = document.querySelector('#relay');
      const caption = section.querySelector('[data-cloud-caption]');
      return {
        figure: rect(section.querySelector('[data-figure]')),
        text: rect(section.querySelector('.scene-text')),
        caption: caption ? { ...rect(caption), visible: caption.hasAttribute('data-visible') } : null,
        scroll: { w: section.scrollWidth, cw: section.clientWidth },
      };
    });
    const label = `${width}×${height}`;
    const narrow = isNarrowLayout(width, height);
    const fitted = frame(
      { x: info.figure.left, y: info.figure.top, width: info.figure.width, height: info.figure.height },
      { width, height },
      sunAt(relay.sky.sun.x, narrow)
    );
    const unit = (fitted.scale[0] * width) / 2;
    expect(0.608 * unit, `nube reducida ${label}`).toBeGreaterThanOrEqual(40);
    expect(info.caption?.visible, `rótulo visible ${label}`).toBe(true);
    expect(overlaps(info.caption, info.text), `rótulo y texto ${label}`).toBe(false);
    expect(info.scroll.w, `ancho ${label}`).toBeLessThanOrEqual(info.scroll.cw + 1);
  }
});
