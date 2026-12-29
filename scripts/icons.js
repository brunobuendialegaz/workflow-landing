// Genera en public/ el icono de pestaña, el del móvil y la miniatura para compartir.
// Se ejecuta a mano (`npm run icons`) cuando cambia el logo, el nombre o el título.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { viewBox, tiles, dot, ink, dotColor } from '../src/brand/mark.js';

const out = new URL('../public/', import.meta.url);
const copy = JSON.parse(await readFile(new URL('../src/content/es.json', import.meta.url), 'utf8'));
const night = '#0b1222';

const shapes =
  tiles.map((d) => `<path d="${d}" fill="${ink}"/>`).join('') +
  `<circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r}" fill="${dotColor}"/>`;

/** Cuadrado oscuro con el logo dentro. @param {number} radius esquinas, sobre 40 */
const icon = (radius) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">` +
  `<rect width="40" height="40" rx="${radius}" fill="${night}"/>` +
  `<svg x="4.5" y="4.5" width="31" height="31" viewBox="${viewBox}">${shapes}</svg></svg>`;

const card = `<div style="width:1200px;height:630px;display:flex;flex-direction:column;align-items:center;
  justify-content:center;font-family:system-ui,sans-serif;color:${ink};
  background:linear-gradient(${night} 25%,#2d324c)">
  <svg viewBox="${viewBox}" width="200" height="200">${shapes}</svg>
  <div style="margin-top:56px;font-size:76px;font-weight:300">${copy.page.brand}</div>
  <div style="margin-top:16px;font-size:36px;color:#d6d2cb">${copy.page.title}</div>
</div>`;

await writeFile(new URL('favicon.svg', out), `${icon(9)}\n`);

const browser = await chromium.launch();
const page = await browser.newPage();

/** @param {string} name @param {string} html @param {number} width @param {number} height */
async function png(name, html, width, height) {
  await page.setViewportSize({ width, height });
  await page.setContent(`<style>body{margin:0}body>svg{display:block;width:100vw}</style>${html}`);
  await page.screenshot({ path: new URL(name, out).pathname, omitBackground: true });
}

await png('favicon-32.png', icon(9), 32, 32);
// iOS redondea las esquinas por su cuenta: aquí van rectas.
await png('apple-touch-icon.png', icon(0), 180, 180);
await png('og.png', card, 1200, 630);
await browser.close();
