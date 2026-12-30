import {
  createRng,
  shufflePoints,
  distributeCounts,
  fitPoints,
  writeLine,
  writeRing,
  writeBlob,
} from './shapes.js';

/** @typedef {import('./shapes.js').Vec3} Vec3 */

// Altura del arco sobre el tablero. Reto: pruébala a 0 o negativa.
const ARCH = 0.42;
const HALF_SPAN = 0.5;
const DECK_Y = -0.14;
const ARCH_SEGMENTS = 12;
const TIES = [-0.6, -0.3, 0, 0.3, 0.6];

// Dos extremos: el derecho (el ThinkPad) es algo mayor.
/** @type {Vec3} */ const LEFT = [-0.62, -0.02, 0];
/** @type {Vec3} */ const RIGHT = [0.66, -0.02, 0];
/** @type {Vec3} */ const LEFT_U = [0.17, 0, 0];
/** @type {Vec3} */ const LEFT_V = [0, 0.17, 0];
/** @type {Vec3} */ const RIGHT_U = [0.2, 0, 0];
/** @type {Vec3} */ const RIGHT_V = [0, 0.2, 0];

/** @param {number} u @param {number} z @returns {Vec3} */
function archPoint(u, z) {
  return [u * HALF_SPAN, DECK_Y + ARCH * (1 - u * u), z];
}

/**
 * Arco como polilínea; el tono crece de izquierda a derecha.
 * @param {Float32Array} out @param {number} o @param {number} count @param {number} z
 * @param {() => number} rng @returns {number}
 */
function writeArch(out, o, count, z, rng) {
  const counts = distributeCounts(count, new Array(ARCH_SEGMENTS).fill(1));
  for (let s = 0; s < ARCH_SEGMENTS; s++) {
    const u0 = -1 + (2 * s) / ARCH_SEGMENTS;
    const u1 = -1 + (2 * (s + 1)) / ARCH_SEGMENTS;
    const lo = 0.35 + 0.65 * (s / ARCH_SEGMENTS);
    const hi = 0.35 + 0.65 * ((s + 1) / ARCH_SEGMENTS);
    o = writeLine(out, o, counts[s], archPoint(u0, z), archPoint(u1, z), 0.004, [lo, hi], rng);
  }
  return o;
}

/**
 * Forma del puente: 14000 puntos barajados (x, y, z, tono).
 * @param {number} count @param {number} seed @returns {Float32Array}
 */
export function pose(count, seed) {
  const out = new Float32Array(count * 4);
  const rng = createRng(seed);
  const counts = distributeCounts(count, [0.06, 0.1, 0.07, 0.13, 0.15, 0.13, 0.1, 0.09, 0.17]);
  const [nLeftCore, nLeftRing, nRightCore, nRightRing, nArchFront, nArchBack, nDeck, nTies, nHalo] =
    counts;
  let o = 0;

  o = writeBlob(out, o, nLeftCore, LEFT, [0.085, 0.085, 0.055], [0.78, 1], rng);
  o = writeRing(out, o, nLeftRing, LEFT, LEFT_U, LEFT_V, 0.005, [0.62, 0.95], rng);
  o = writeBlob(out, o, nRightCore, RIGHT, [0.105, 0.105, 0.06], [0.82, 1], rng);
  o = writeRing(out, o, nRightRing, RIGHT, RIGHT_U, RIGHT_V, 0.005, [0.66, 0.98], rng);

  // Arco delante y detrás para dar grosor en z.
  o = writeArch(out, o, nArchFront, 0.055, rng);
  o = writeArch(out, o, nArchBack, -0.055, rng);

  // Tablero horizontal tenue entre los dos extremos.
  /** @type {Vec3} */ const deckA = [-HALF_SPAN, DECK_Y, 0];
  /** @type {Vec3} */ const deckB = [HALF_SPAN, DECK_Y, 0];
  o = writeLine(out, o, nDeck, deckA, deckB, 0.004, [0.12, 0.22], rng);

  // Pocos tirantes verticales entre tablero y arco.
  const tieCounts = distributeCounts(nTies, TIES.map(() => 1));
  for (let i = 0; i < TIES.length; i++) {
    const u = TIES[i];
    const x = u * HALF_SPAN;
    o = writeLine(out, o, tieCounts[i], [x, DECK_Y, 0], archPoint(u, 0), 0.004, [0.3, 0.48], rng);
  }

  const structural = o;
  fitPoints(out, structural, 0.85, 0.68);

  /** @type {Vec3} */ const haloCenter = [0, 0, -0.04];
  /** @type {Vec3} */ const haloRadius = [0.95, 0.72, 0.5];
  o = writeBlob(out, o, nHalo, haloCenter, haloRadius, [0.04, 0.1], rng);

  shufflePoints(out, rng);
  return out;
}

/** @satisfies {import('./index.js').Scene} */
const request = {
  id: /** @type {const} */ ('request'),
  sky: {
    front: 'seeds',
    top: '#154a92', mid: '#2470ad', bottom: '#2f8064', accent: '#ffdc80',
    glow: /** @type {readonly [string, string, string]} */ (['#ffe08a', '#d6e8f4', '#7fd0ea']),
    sun: { x: 0.4, power: 0.4, color: '#ffdc80' }, clouds: 0.8, stars: 0,
    cloudShape: { scale: [2.6, 3.8], cover: 0.55, soft: 0.07, tilt: 0, speed: 0.13, white: 1 },
  },
  poses: [pose],
};

export default request;
