import { test, expect } from '@playwright/test';
import { frame } from '../src/engine/frame.js';
import { hexToRgb } from '../src/engine/palette.js';
import { maxSkyLum, limitColor, CONTRAST } from '../src/engine/legibility.js';
import { cycleState } from '../src/steps/cycle.js';
import relay, { figure, pose } from '../src/scenes/relay.js';

const SIZES = [
  { width: 1280, height: 720, logo: 48, four: true },
  { width: 960, height: 540, logo: 48, four: true },
  { width: 1024, height: 500, four: false },
  { width: 844, height: 390, logo: 36, four: false },
  { width: 390, height: 700, logo: 36, four: false },
  { width: 375, height: 560, logo: 26, four: false },
  { width: 600, height: 500, four: false, allowScroll: true },
];

const MODEL = [];
const cloud = pose(14000, 7);
for (let i = 0; i < cloud.length; i += 4) MODEL.push([cloud[i], cloud[i + 1], cloud[i + 2]]);
const liveBuffer = new Float32Array(2048 * 4);
for (let t = 0; t < 14; t += 0.5) {
  const n = relay.live?.(liveBuffer, { cycle: cycleState(t, relay.cycle ?? { ids: [], stepDuration: 3, restDuration: 2 }, false), mobile: false }) ?? 0;
  for (let i = 0; i < n * 4; i += 4) MODEL.push([liveBuffer[i], liveBuffer[i + 1], liveBuffer[i + 2]]);
}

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

/** Desbordamiento máximo de la figura transformada (yaw ±0.3, ladeo ±0.09, balanceo ±0.035). */
function overflow(box, unit) {
  const cx = box.left + box.width / 2;
  const cy = box.top + box.height / 2;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const yaw of [-0.3, 0.3]) {
    for (const pitch of [-0.09, 0.09]) {
      for (const sway of [-0.035, 0.035]) {
        const cyaw = Math.cos(yaw);
        const syaw = Math.sin(yaw);
        const cp = Math.cos(pitch);
        const sp = Math.sin(pitch);
        for (const [x, y, z] of MODEL) {
          const x1 = x * cyaw + z * syaw;
          const z1 = -x * syaw + z * cyaw;
          const ry = y * cp - z1 * sp;
          const rz = y * sp + z1 * cp;
          const depth = 2.6 / Math.max(3.2 - rz, 0.6);
          const px = cx + x1 * depth * unit;
          const py = cy - (ry + sway) * depth * unit;
          if (px < minX) minX = px;
          if (px > maxX) maxX = px;
          if (py < minY) minY = py;
          if (py > maxY) maxY = py;
        }
      }
    }
  }
  return {
    x: Math.max(box.left - minX, maxX - box.right) / box.width,
    y: Math.max(box.top - minY, maxY - box.bottom) / box.height,
  };
}

test('encaje de relay en siete tamaños: sin solapes ni desbordes, logo legible y contraste', async ({ page }) => {
  test.setTimeout(120000);
  for (const size of SIZES) {
    await page.setViewportSize({ width: size.width, height: size.height });
    await page.goto(`./?debug=1&size=${size.width}#relay`);
    await expect(page.locator('html')).toHaveAttribute('data-busy', 'false');
    await page.waitForTimeout(650);
    const info = await page.evaluate(() => {
      const rect = (el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height };
      };
      const section = document.querySelector('#relay');
      const li = [...section.querySelectorAll('[data-cycle-steps] li')];
      return {
        view: { width: innerWidth, height: innerHeight },
        figure: rect(section.querySelector('[data-figure]')),
        text: rect(section.querySelector('.scene-text')),
        brand: rect(document.querySelector('.brand')),
        bar: rect(document.querySelector('[data-scene-index]')),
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

    const box = { x: info.figure.left, y: info.figure.top, width: info.figure.width, height: info.figure.height };
    const fitted = frame(box, info.view);
    const unit = (fitted.scale[0] * info.view.width) / 2;
    if (size.logo) {
      // El shader añade perspectiva: en z = 0 encoge a 2.6 / 3.2.
      const diameter = 2 * figure.nodes[0].radius * unit * (2.6 / 3.2);
      expect(diameter, `diámetro de logo ${label}`).toBeGreaterThanOrEqual(size.logo);
    }
    const out = overflow(info.figure, unit);
    expect(out.x, `desborde x ${label}`).toBeLessThanOrEqual(0.03);
    expect(out.y, `desborde y ${label}`).toBeLessThanOrEqual(0.03);

    for (const card of visible) {
      const u = (card.rect.left + card.rect.width / 2) / info.view.width;
      const v = 1 - (card.rect.top + card.rect.height / 2) / info.view.height;
      let bg = skyColor(u, v);
      if (card.glass) bg = bg.map((c) => c + (1 - c) * 0.03);
      const fg = parseRgb(card.color);
      const rendered = card.glass ? fg : bg.map((c, i) => c + (fg[i] - c) * card.opacity);
      expect(contrast(rendered, bg), `contraste ${label}`).toBeGreaterThanOrEqual(CONTRAST);
    }
  }
});
