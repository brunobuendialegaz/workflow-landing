/** @typedef {import('./palette.js').Rgb} Rgb */

// 3:1 y no 4,5 (AA): así el degradado bajo el texto casi no se nota (decisión 016).
export const CONTRAST = 3;
// Margen para el mar y el primer plano, que se suman encima del cielo.
const MARGIN = 0.85;
const WEIGHTS = [0.2126, 0.7152, 0.0722];
const SUBSETS = [[0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];

/** @param {number} c @returns {number} */
export function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** @param {number} c @returns {number} */
export function linearToSrgb(c) {
  return c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055;
}

/** @param {Rgb} rgb @returns {number} */
export function relativeLuminance(rgb) {
  return WEIGHTS[0] * srgbToLinear(rgb[0]) + WEIGHTS[1] * srgbToLinear(rgb[1]) + WEIGHTS[2] * srgbToLinear(rgb[2]);
}

/** @param {Rgb} a @param {Rgb} b @returns {number} */
export function contrastRatio(a, b) {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Baja el color hasta `maxLum` conservando el tono; si ya cabe, no lo toca.
 * @param {Rgb} rgb
 * @param {number} maxLum
 * @returns {Rgb}
 */
export function limitColor(rgb, maxLum) {
  const lum = relativeLuminance(rgb);
  if (lum <= maxLum) return rgb;
  const scale = maxLum / lum;
  return [
    linearToSrgb(srgbToLinear(rgb[0]) * scale),
    linearToSrgb(srgbToLinear(rgb[1]) * scale),
    linearToSrgb(srgbToLinear(rgb[2]) * scale),
  ];
}

/**
 * Colores de luminancia `m` en los que mirar: las esquinas del corte del cubo RGB (dos canales a
 * 0 o 1 y el tercero despejado) y las mezclas a partes iguales.
 * @param {number} m @returns {Rgb[]}
 */
function samples(m) {
  /** @type {Rgb[]} */ const out = [];
  for (let free = 0; free < 3; free++) {
    for (let bits = 0; bits < 4; bits++) {
      const lin = [0, 0, 0];
      let rest = m;
      [0, 1, 2].filter((i) => i !== free).forEach((i, k) => {
        lin[i] = (bits >> k) & 1;
        rest -= WEIGHTS[i] * lin[i];
      });
      lin[free] = rest / WEIGHTS[free];
      if (lin[free] >= 0 && lin[free] <= 1) out.push([linearToSrgb(lin[0]), linearToSrgb(lin[1]), linearToSrgb(lin[2])]);
    }
  }
  for (const subset of SUBSETS) {
    const y = m / subset.reduce((sum, i) => sum + WEIGHTS[i], 0);
    if (y > 1) continue;
    const v = linearToSrgb(y);
    out.push([subset.includes(0) ? v : 0, subset.includes(1) ? v : 0, subset.includes(2) ? v : 0]);
  }
  return out;
}

/**
 * Peor contraste de un texto (con opacidad) sobre cualquier fondo con luminancia `m`.
 * @param {Rgb} fg @param {number} alpha @param {number} m @returns {number}
 */
function worstContrast(fg, alpha, m) {
  let worst = Infinity;
  for (const bg of samples(m)) {
    /** @type {Rgb} */ const text = [
      alpha * fg[0] + (1 - alpha) * bg[0],
      alpha * fg[1] + (1 - alpha) * bg[1],
      alpha * fg[2] + (1 - alpha) * bg[2],
    ];
    worst = Math.min(worst, contrastRatio(text, bg));
  }
  return worst;
}

/** @param {Rgb} fg @param {number} alpha @returns {number} */
function maxLumFor(fg, alpha) {
  if (alpha >= 1) return (relativeLuminance(fg) + 0.05) / CONTRAST - 0.05;
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 40; i++) {
    const m = (lo + hi) / 2;
    if (worstContrast(fg, alpha, m) >= CONTRAST) lo = m;
    else hi = m;
  }
  return lo;
}

/**
 * Luminancia máxima del cielo legible con los colores de texto de la escena.
 * El primer color es el de las tarjetas; con `cycle` se comprueban al 75 %.
 * @param {readonly Rgb[]} colors
 * @param {boolean} hasCycle
 * @returns {number}
 */
export function maxSkyLum(colors, hasCycle = false) {
  let max = Infinity;
  for (const color of colors) max = Math.min(max, maxLumFor(color, 1));
  if (hasCycle && colors[0]) max = Math.min(max, maxLumFor(colors[0], 0.75));
  return Math.max(0, max * MARGIN - 1e-4);
}
