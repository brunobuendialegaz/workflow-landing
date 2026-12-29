import laptop from './laptop.js';
import summary from './summary.js';

/**
 * Colores del cielo de una escena, en hexadecimal.
 * @typedef {object} SkyColors
 * @property {string} top
 * @property {string} bottom
 * @property {string} accent
 * @property {readonly [string, string, string]} glow
 */

/**
 * Genera una forma como lista plana de puntos (x, y, z, tono).
 * @typedef {(count: number, seed: number) => Float32Array} PoseFn
 */

/**
 * Contrato de una escena.
 * @typedef {object} Scene
 * @property {string} id
 * @property {SkyColors} sky
 * @property {number} length
 * @property {readonly PoseFn[]} poses
 */

// Única lista de escenas y su orden. Para añadir o quitar una, edita solo esto.
export const scenes = [laptop, summary];
