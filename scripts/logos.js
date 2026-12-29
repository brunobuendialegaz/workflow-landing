// Genera src/scenes/relay-logos.js a partir de los SVG de scripts/logos/.
// Las formas vienen de @lobehub/icons-static-svg (MIT); las marcas son de sus dueños.
// Se ejecuta a mano (`npm run logos`) cuando cambian los logos.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const names = ['claudecode', 'claude', 'opencode', 'antigravity'];
const svgs = {};
for (const name of names) {
  const svg = await readFile(new URL(`./logos/${name}.svg`, import.meta.url), 'utf8');
  const d = svg.match(/<path[^>]*\sd="([^"]+)"/)?.[1];
  if (!d) throw new Error(`No se encontró el trazo de ${name}.svg`);
  svgs[name] = d;
}

const browser = await chromium.launch();
const page = await browser.newPage();
const logos = await page.evaluate((paths) => {
  const ctx = document.createElement('canvas').getContext('2d');

  /** Mulberry32: mismo azar en cada ejecución. @param {number} seed */
  function rng(seed) {
    let state = seed >>> 0;
    return () => {
      state = (state + 0x6d2b79f5) | 0;
      let t = Math.imul(state ^ (state >>> 15), 1 | state);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /** Rejilla con desplazamiento y temblor deterministas; ~400 puntos dentro con evenodd. */
  function sample(d) {
    const path = new Path2D(d);
    let best = [];
    let step = 0.7;
    for (let attempt = 0; attempt < 12; attempt++) {
      const random = rng(7);
      const points = [];
      const offX = random() * step;
      const offY = random() * step;
      for (let y = offY; y < 24; y += step) {
        for (let x = offX; x < 24; x += step) {
          const px = x + (random() - 0.5) * step * 0.6;
          const py = y + (random() - 0.5) * step * 0.6;
          if (ctx.isPointInPath(path, px, py, 'evenodd')) points.push([px, py]);
        }
      }
      if (!best.length || Math.abs(points.length - 400) < Math.abs(best.length - 400)) best = points;
      if (Math.abs(points.length - 400) <= 25) break;
      step *= Math.sqrt(points.length / 400);
      if (step < 0.15) break;
    }
    return best;
  }

  const out = {};
  for (const name of Object.keys(paths)) {
    const raw = [];
    for (const [x, y] of sample(paths[name])) {
      // Milésimas del viewBox 24×24, con la Y invertida para WebGL.
      raw.push(Math.round(((x - 12) / 12) * 1000), Math.round(((12 - y) / 12) * 1000));
    }
    out[name] = raw;
  }
  return out;
}, svgs);
await browser.close();

const lines = [
  '// Generado por scripts/logos.js (`npm run logos`). No editar a mano.',
  '// Formas de @lobehub/icons-static-svg (MIT); las marcas son de sus dueños.',
  '// Coordenadas enteras en milésimas del viewBox 24×24 (eje y hacia arriba).',
  'export const LOGOS = {',
];
for (const name of names) {
  const values = logos[name];
  console.log(`${name}: ${values.length / 2} puntos`);
  lines.push(`  ${name}: new Int16Array([${values.join(',')}]),`);
}
lines.push('};', '');
await writeFile(new URL('../src/scenes/relay-logos.js', import.meta.url), lines.join('\n'));
