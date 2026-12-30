import { test, expect } from '@playwright/test';
import { scenes } from '../src/scenes/index.js';
import { isNarrowLayout, sunAt } from '../src/engine/sky-arc.js';
import { CONTRAST } from '../src/engine/legibility.js';

const SIZES = [
  { width: 1280, height: 720 },
  { width: 390, height: 844 },
];

const INK = '#f2efe9';
const MUTED = '#d6d2cb';

test('el cielo bajo el texto deja leer en las seis franjas (percentil 90, sin disco del sol)', async ({
  page,
}) => {
  test.setTimeout(180000);
  for (const size of SIZES) {
    await page.setViewportSize(size);
    for (const scene of scenes) {
      // La query cambia en cada vuelta para forzar una carga limpia, no un salto de `#`.
      const time = scene.cloudForms ? '&t=3.75' : '';
      await page.goto(`./?debug=1&w=${size.width}&s=${scene.id}${time}#${scene.id}`);
      await expect(page.locator('html')).toHaveAttribute('data-busy', 'false');
      if (scene.cloudForms) {
        await expect(page.locator('html')).toHaveAttribute('data-cloud-ready', 'true');
      }
      await page.waitForTimeout(400);
      const rect = await page.evaluate((id) => {
        const section = document.querySelector(`#${id}`);
        const text = section?.querySelector('.scene-text');
        if (!text) throw new Error('Falta .scene-text');
        const r = text.getBoundingClientRect();
        for (const el of document.querySelectorAll('.scene-text, .brand, .scene-index, .debug-hud, .cloud-caption')) {
          if (el instanceof HTMLElement) el.style.visibility = 'hidden';
        }
        return { x: r.left, y: r.top, width: r.width, height: r.height };
      }, scene.id);
      const clip = {
        x: Math.max(0, Math.floor(rect.x)),
        y: Math.max(0, Math.floor(rect.y)),
        width: Math.min(size.width - Math.max(0, Math.floor(rect.x)), Math.ceil(rect.width), size.width),
        height: Math.min(size.height - Math.max(0, Math.floor(rect.y)), Math.ceil(rect.height), size.height),
      };
      await page.waitForTimeout(50);
      const shot = await page.screenshot({ clip });
      const narrow = isNarrowLayout(size.width, size.height);
      const [sunU, sunV] = sunAt(scene.sky.sun.x, narrow);
      const colors = [
        { color: INK, opacity: 1 },
        { color: MUTED, opacity: 1 },
        { color: scene.sky.accent, opacity: 1 },
      ];
      if (scene.cycle) colors.push({ color: INK, opacity: 0.75 });
      const result = await page.evaluate(
        async ({ url, clip, sun, colors }) => {
          const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
          const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
          const lum = (c) => 0.2126 * lin(c[0]) + 7152 / 10000 * lin(c[1]) + 0.0722 * lin(c[2]);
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
          const scaleX = clip.width / canvas.width;
          const scaleY = clip.height / canvas.height;
          const pixels = [];
          const luminances = [];
          for (let y = 0; y < canvas.height; y++) {
            for (let x = 0; x < canvas.width; x++) {
              const px = x * scaleX;
              const py = y * scaleY;
              if (sun.active && Math.hypot(px - sun.x, py - sun.y) < sun.radius) continue;
              const i = (y * canvas.width + x) * 4;
              const rgb = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
              const l = lum(rgb);
              pixels.push(rgb);
              luminances.push(l);
            }
          }
          luminances.sort((a, b) => a - b);
          const p90Index = Math.floor((luminances.length - 1) * 0.9);
          const target = luminances[p90Index];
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
            p90: target,
            background: closest,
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
          sun: {
            x: sunU * size.width - clip.x,
            y: (1 - sunV) * size.height - clip.y,
            radius: 0.1 * size.height,
            active: scene.sky.sun.power > 0,
          },
          colors,
        }
      );
      expect(result.count, `${scene.id} ${size.width}×${size.height}`).toBeGreaterThan(100);
      for (const contrast of result.contrasts) {
        expect(contrast, `${scene.id} ${size.width}×${size.height}`).toBeGreaterThanOrEqual(CONTRAST);
      }
    }
  }
});
