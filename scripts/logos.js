// Genera src/scenes/relay-logos.js a partir de los SVG de scripts/logos/.
// Las formas vienen de @lobehub/icons-static-svg (MIT); las marcas son de sus dueños.
// Se ejecuta a mano (`npm run logos`) cuando cambian los logos.
import { readFile, writeFile } from 'node:fs/promises';

const names = ['antigravity', 'claude', 'opencode', 'claudecode'];
const lines = [
  '// Generado por scripts/logos.js (`npm run logos`). No editar a mano.',
  '// Formas de @lobehub/icons-static-svg (MIT); las marcas son de sus dueños.',
  '// Trazos SVG en el viewBox 24×24 (se dibujan con evenodd).',
  'export const LOGOS = {',
];
for (const name of names) {
  const svg = await readFile(new URL(`./logos/${name}.svg`, import.meta.url), 'utf8');
  const d = svg.match(/<path[^>]*\sd="([^"]+)"/)?.[1];
  if (!d) throw new Error(`No se encontró el trazo de ${name}.svg`);
  lines.push(`  ${name}: '${d}',`);
}
lines.push('};', '');
await writeFile(new URL('../src/scenes/relay-logos.js', import.meta.url), lines.join('\n'));
