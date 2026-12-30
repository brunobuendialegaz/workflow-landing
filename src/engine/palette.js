import { frontWeights } from './fronts.js';

/** @typedef {readonly [number, number, number]} Rgb */
/**
 * @typedef {object} PaletteRgb
 * @property {Rgb} top
 * @property {Rgb} mid
 * @property {Rgb} bottom
 * @property {Rgb} accent
 * @property {readonly [Rgb, Rgb, Rgb]} glow
 * @property {number} sunX
 * @property {number} sunPower
 * @property {Rgb} sunColor
 * @property {number} clouds
 * @property {number[]} front   Pesos de los seis primeros planos
 * @property {Rgb} cloudForm    Escala x, escala y e inclinación
 * @property {Rgb} cloudEdge    Cobertura, suavidad del borde y velocidad
 * @property {number} cloudWhite 0..1: nubes blancas, sin sombra propia y menos apagadas junto al texto
 * @property {number} stars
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
 * Convierte componentes 0..1 a hexadecimal.
 * @param {Rgb} rgb
 * @returns {string}
 */
export function rgbToHex(rgb) {
  /** @param {number} v @returns {string} */
  const hex = (v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0');
  return `#${hex(rgb[0])}${hex(rgb[1])}${hex(rgb[2])}`;
}

/**
 * Convierte los colores de una escena a RGB una sola vez.
 * @param {import('../scenes/index.js').SkyColors} sky
 * @returns {PaletteRgb}
 */
export function toPalette(sky) {
  return {
    top: hexToRgb(sky.top),
    mid: hexToRgb(sky.mid),
    bottom: hexToRgb(sky.bottom),
    accent: hexToRgb(sky.accent),
    glow: [hexToRgb(sky.glow[0]), hexToRgb(sky.glow[1]), hexToRgb(sky.glow[2])],
    sunX: sky.sun.x,
    sunPower: sky.sun.power,
    sunColor: hexToRgb(sky.sun.color),
    clouds: sky.clouds,
    cloudForm: [sky.cloudShape.scale[0], sky.cloudShape.scale[1], sky.cloudShape.tilt],
    cloudEdge: [sky.cloudShape.cover, sky.cloudShape.soft, sky.cloudShape.speed],
    cloudWhite: sky.cloudShape.white ?? 0,
    stars: sky.stars,
    front: frontWeights(sky.front),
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

/** @param {number} a @param {number} b @param {number} t @returns {number} */
function mixNumber(a, b, t) {
  return a + (b - a) * t;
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
    mid: mixRgb(a.mid, b.mid, t),
    bottom: mixRgb(a.bottom, b.bottom, t),
    accent: mixRgb(a.accent, b.accent, t),
    glow: [mixRgb(a.glow[0], b.glow[0], t), mixRgb(a.glow[1], b.glow[1], t), mixRgb(a.glow[2], b.glow[2], t)],
    sunX: mixNumber(a.sunX, b.sunX, t),
    sunPower: mixNumber(a.sunPower, b.sunPower, t),
    sunColor: mixRgb(a.sunColor, b.sunColor, t),
    clouds: mixNumber(a.clouds, b.clouds, t),
    cloudForm: mixRgb(a.cloudForm, b.cloudForm, t),
    cloudEdge: mixRgb(a.cloudEdge, b.cloudEdge, t),
    cloudWhite: mixNumber(a.cloudWhite, b.cloudWhite, t),
    stars: mixNumber(a.stars, b.stars, t),
    front: a.front.map((v, i) => mixNumber(v, b.front[i], t)),
  };
}
