/** @typedef {readonly [number, number, number]} Rgb */
/**
 * @typedef {object} PaletteRgb
 * @property {Rgb} top
 * @property {Rgb} bottom
 * @property {Rgb} accent
 * @property {readonly [Rgb, Rgb, Rgb]} glow
 * @property {number} sparkle
 */

/**
 * Convierte un color hexadecimal a componentes 0..1.
 * @param {string} hex
 * @returns {Rgb}
 */
export function hexToRgb(hex) {
  const value = parseInt(hex.replace('#', ''), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

/**
 * Convierte los colores de una escena a RGB una sola vez.
 * @param {import('../scenes/index.js').SkyColors} sky
 * @returns {PaletteRgb}
 */
export function toPalette(sky) {
  return {
    top: hexToRgb(sky.top),
    bottom: hexToRgb(sky.bottom),
    accent: hexToRgb(sky.accent),
    glow: [hexToRgb(sky.glow[0]), hexToRgb(sky.glow[1]), hexToRgb(sky.glow[2])],
    sparkle: sky.sparkle ?? 0,
  };
}

/** @param {Rgb} a @param {Rgb} b @param {number} t @returns {Rgb} */
function mixRgb(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

/**
 * Mezcla dos paletas; en los extremos devuelve la paleta original sin crear objetos.
 * @param {PaletteRgb} a
 * @param {PaletteRgb} b
 * @param {number} t
 * @returns {PaletteRgb}
 */
export function mixPalette(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    top: mixRgb(a.top, b.top, t),
    bottom: mixRgb(a.bottom, b.bottom, t),
    accent: mixRgb(a.accent, b.accent, t),
    glow: [mixRgb(a.glow[0], b.glow[0], t), mixRgb(a.glow[1], b.glow[1], t), mixRgb(a.glow[2], b.glow[2], t)],
    sparkle: a.sparkle + (b.sparkle - a.sparkle) * t,
  };
}
