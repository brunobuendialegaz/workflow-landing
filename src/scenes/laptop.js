import {
  createRng,
  shufflePoints,
  distributeCounts,
  fitPoints,
  writeLine,
  writeQuad,
  writeRectFrame,
  writeRing,
  writeBlob,
} from './shapes.js';

/** @typedef {import('./shapes.js').Vec3} Vec3 */

/** @type {Vec3} */ const S00 = [-0.58, -0.12, -0.16];
/** @type {Vec3} */ const S10 = [0.58, -0.12, -0.16];
/** @type {Vec3} */ const S11 = [0.58, 0.58, -0.30];
/** @type {Vec3} */ const S01 = [-0.58, 0.58, -0.30];
/** @type {Vec3} */ const I00 = [-0.52, -0.06, -0.172];
/** @type {Vec3} */ const I10 = [0.52, -0.06, -0.172];
/** @type {Vec3} */ const I11 = [0.52, 0.52, -0.288];
/** @type {Vec3} */ const I01 = [-0.52, 0.52, -0.288];
/** @type {Vec3} */ const B00 = [-0.58, -0.15, -0.15];
/** @type {Vec3} */ const B10 = [0.58, -0.15, -0.15];
/** @type {Vec3} */ const B11 = [0.58, -0.20, 0.54];
/** @type {Vec3} */ const B01 = [-0.58, -0.20, 0.54];

const YAW = -0.34;
const PITCH = 0.30;

/** Punto (u, v) dentro de un cuadrilátero 3D.
 * @param {Vec3} p00 @param {Vec3} p10 @param {Vec3} p11 @param {Vec3} p01
 * @param {number} u @param {number} v @returns {Vec3} */
function bilinear(p00, p10, p11, p01, u, v) {
  const near = p00[0] + (p10[0] - p00[0]) * u;
  const far = p01[0] + (p11[0] - p01[0]) * u;
  const nearY = p00[1] + (p10[1] - p00[1]) * u;
  const farY = p01[1] + (p11[1] - p01[1]) * u;
  const nearZ = p00[2] + (p10[2] - p00[2]) * u;
  const farZ = p01[2] + (p11[2] - p01[2]) * u;
  return [near + (far - near) * v, nearY + (farY - nearY) * v, nearZ + (farZ - nearZ) * v];
}

/** @param {number} u @param {number} v @returns {Vec3} */
function screenPoint(u, v) {
  return bilinear(I00, I10, I11, I01, u, v);
}

/** @param {number} u @param {number} v @returns {Vec3} */
function deckPoint(u, v) {
  return bilinear(B00, B10, B11, B01, u, v);
}

/** @param {Vec3} a @param {Vec3} b @returns {number} */
function dist(a, b) {
  return Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
}

/** @param {Float32Array} points @param {number} floatCount */
function rotate(points, floatCount) {
  const cy = Math.cos(YAW);
  const sy = Math.sin(YAW);
  const cp = Math.cos(PITCH);
  const sp = Math.sin(PITCH);
  for (let i = 0; i < floatCount; i += 4) {
    const x = points[i];
    const y = points[i + 1];
    const z = points[i + 2];
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    points[i] = x1;
    points[i + 1] = y * cp - z1 * sp;
    points[i + 2] = y * sp + z1 * cp;
  }
}

/**
 * Forma del portátil: 14000 puntos barajados (x, y, z, tono).
 * @param {number} count @param {number} seed @returns {Float32Array}
 */
export function pose(count, seed) {
  const out = new Float32Array(count * 4);
  const rng = createRng(seed);
  const counts = distributeCounts(count, [0.15, 0.08, 0.1, 0.13, 0.06, 0.16, 0.07, 0.14, 0.05, 0.06]);
  const [nScreen, nBezel, nGlass, nContent, nHinge, nBaseEdge, nBaseFill, nKeys, nPad, nHalo] =
    counts;
  let o = 0;

  o = writeRectFrame(out, o, nScreen, S00, S10, S11, S01, 0.007, [0.64, 0.86], rng);
  o = writeRectFrame(out, o, nBezel, I00, I10, I11, I01, 0.005, [0.45, 0.62], rng);
  o = writeQuad(out, o, nGlass, I00, I10, I11, I01, 0.008, [0.12, 0.26], rng);

  /** @type {[number, number, number][]} */
  const lineRows = [[0.8, 0.09, 0.42], [0.66, 0.09, 0.7], [0.53, 0.14, 0.58], [0.39, 0.09, 0.48], [0.25, 0.09, 0.32]];
  /** @type {[Vec3, Vec3][]} */
  const lineEnds = lineRows.map(([v, u0, u1]) => [screenPoint(u0, v), screenPoint(u1, v)]);
  const ringCount = Math.round(nContent * 0.15);
  const lineCounts = distributeCounts(nContent - ringCount, lineEnds.map(([a, b]) => dist(a, b)));
  for (let i = 0; i < lineEnds.length; i++) {
    o = writeLine(out, o, lineCounts[i], lineEnds[i][0], lineEnds[i][1], 0.005, [0.82, 1], rng);
  }
  /** @type {Vec3} */
  const axisU = [(I10[0] - I00[0]) * 0.055, (I10[1] - I00[1]) * 0.055, (I10[2] - I00[2]) * 0.055];
  /** @type {Vec3} */
  const axisV = [(I01[0] - I00[0]) * 0.055, (I01[1] - I00[1]) * 0.055, (I01[2] - I00[2]) * 0.055];
  o = writeRing(out, o, ringCount, screenPoint(0.83, 0.76), axisU, axisV, 0.005, [0.82, 1], rng);

  /** @type {Vec3} */ const hA = [-0.55, -0.135, -0.158];
  /** @type {Vec3} */ const hB = [0.55, -0.135, -0.158];
  /** @type {Vec3} */ const hC = [-0.55, -0.162, -0.145];
  /** @type {Vec3} */ const hD = [0.55, -0.162, -0.145];
  const hingeCounts = distributeCounts(nHinge, [dist(hA, hB), dist(hC, hD)]);
  o = writeLine(out, o, hingeCounts[0], hA, hB, 0.006, [0.58, 0.78], rng);
  o = writeLine(out, o, hingeCounts[1], hC, hD, 0.006, [0.58, 0.78], rng);

  /** @type {[Vec3, Vec3][]} */
  const baseEdges = [
    [B00, B10], [B10, B11], [B11, B01], [B01, B00],
    [[-0.58, -0.255, 0.54], [0.58, -0.255, 0.54]],
    [[-0.58, -0.2, -0.15], [-0.58, -0.255, 0.54]],
    [[0.58, -0.2, -0.15], [0.58, -0.255, 0.54]],
  ];
  const edgeCounts = distributeCounts(nBaseEdge, baseEdges.map(([a, b]) => dist(a, b)));
  for (let i = 0; i < baseEdges.length; i++) {
    const [a, b] = baseEdges[i];
    o = writeLine(out, o, edgeCounts[i], a, b, 0.007, [0.54, 0.76], rng);
  }
  o = writeQuad(out, o, nBaseFill, B00, B10, B11, B01, 0.008, [0.1, 0.22], rng);

  /** @type {[number, number, number][]} */
  const keyRows = [[0.14, 0.09, 0.91], [0.25, 0.09, 0.91], [0.36, 0.09, 0.91], [0.47, 0.09, 0.91], [0.58, 0.24, 0.76]];
  /** @type {[Vec3, Vec3][]} */
  const keyEnds = keyRows.map(([v, u0, u1]) => [deckPoint(u0, v), deckPoint(u1, v)]);
  const dotCount = Math.round(nKeys * 0.08);
  const keyCounts = distributeCounts(nKeys - dotCount, keyEnds.map(([a, b]) => dist(a, b)));
  for (let i = 0; i < keyEnds.length; i++) {
    o = writeLine(out, o, keyCounts[i], keyEnds[i][0], keyEnds[i][1], 0.006, [0.42, 0.68], rng);
  }
  /** @type {Vec3} */ const dotAxisU = [0.022, 0, 0];
  /** @type {Vec3} */ const dotAxisV = [0, 0, 0.022];
  o = writeRing(out, o, dotCount, deckPoint(0.5, 0.36), dotAxisU, dotAxisV, 0.006, [0.94, 1], rng);

  o = writeRectFrame(
    out, o, nPad,
    deckPoint(0.36, 0.7), deckPoint(0.64, 0.7), deckPoint(0.64, 0.92), deckPoint(0.36, 0.92),
    0.005, [0.46, 0.64], rng
  );

  const structural = o;
  rotate(out, structural);
  fitPoints(out, structural, 0.85, 0.68);

  /** @type {Vec3} */ const haloCenter = [0, 0.02, 0];
  /** @type {Vec3} */ const haloRadius = [0.9, 0.68, 0.62];
  o = writeBlob(out, o, nHalo, haloCenter, haloRadius, [0.06, 0.2], rng);

  shufflePoints(out, rng);
  return out;
}

/** @satisfies {import('./index.js').Scene} */
const laptop = {
  id: /** @type {const} */ ('laptop'),
  sky: {
    front: 'dew',
    top: '#0b1222', mid: '#1c2339', bottom: '#4a3f55', accent: '#e8a87c',
    glow: /** @type {readonly [string, string, string]} */ (['#ff8c66', '#b885ff', '#4debf2']),
    sun: { x: -0.12, power: 0, color: '#e8a87c' }, clouds: 0, stars: 1,
    cloudShape: { scale: [0.9, 4.6], cover: 0.48, soft: 0.14, tilt: 0, speed: 0.045 },
  },
  poses: [pose],
};

export default laptop;
