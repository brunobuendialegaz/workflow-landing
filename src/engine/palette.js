/** @typedef {readonly [number, number, number]} Rgb */
/** @typedef {{ top: Rgb, bottom: Rgb, accent: Rgb, glow: readonly [Rgb, Rgb, Rgb] }} PaletteRgb */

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
  };
}
