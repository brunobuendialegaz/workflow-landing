import {
  createRng,
  shufflePoints,
  distributeCounts,
  fitPoints,
  writeLine,
  writeQuad,
  writeRectFrame,
  writeArc,
  writeBlob,
} from './shapes.js';

/** @typedef {import('./shapes.js').Vec3} Vec3 */
/** @typedef {readonly [number, number]} Range */

// Cuerpo, aro y cerradura del candado. Reto: escribe el candado a tu manera.
const BODY_HALF_W = 0.46;
const BODY_BOTTOM = -0.62;
const BODY_TOP = 0.08;
const BODY_BACK_Z = -0.14;
const SHACKLE_Y = 0.30;
const SHACKLE_OUT = 0.32;
const SHACKLE_IN = 0.21;
const SHACKLE_BACK_Z = -0.09;
/** @type {Vec3} */ const LOCK_CENTER = [0, -0.17, 0.03];
const LOCK_R = 0.11;
/** @type {Vec3} */ const LOCK_TOP_R = [0.055, -0.265, 0.03];
/** @type {Vec3} */ const LOCK_TOP_L = [-0.055, -0.265, 0.03];
/** @type {Vec3} */ const LOCK_BOT_R = [0.10, -0.44, 0.03];
/** @type {Vec3} */ const LOCK_BOT_L = [-0.10, -0.44, 0.03];

/**
 * Aro del candado: dos arcos y cuatro patas; el reparto sigue la longitud de cada pieza.
 * @param {Float32Array} out @param {number} o @param {number} count @param {number} z
 * @param {Range} tone @param {() => number} rng @returns {number}
 */
function writeShackle(out, o, count, z, tone, rng) {
  /** @type {Vec3} */ const center = [0, SHACKLE_Y, z];
  const legH = SHACKLE_Y - BODY_TOP;
  const weights = [Math.PI * SHACKLE_OUT, Math.PI * SHACKLE_IN, legH, legH, legH, legH];
  const [nOut, nIn, nOutR, nOutL, nInR, nInL] = distributeCounts(count, weights);
  o = writeArc(out, o, nOut, center, [SHACKLE_OUT, 0, 0], [0, SHACKLE_OUT, 0], 0, Math.PI, 0.004, tone, rng);
  o = writeArc(out, o, nIn, center, [SHACKLE_IN, 0, 0], [0, SHACKLE_IN, 0], 0, Math.PI, 0.004, tone, rng);
  o = writeLine(out, o, nOutR, [SHACKLE_OUT, BODY_TOP, z], [SHACKLE_OUT, SHACKLE_Y, z], 0.004, tone, rng);
  o = writeLine(out, o, nOutL, [-SHACKLE_OUT, BODY_TOP, z], [-SHACKLE_OUT, SHACKLE_Y, z], 0.004, tone, rng);
  o = writeLine(out, o, nInR, [SHACKLE_IN, BODY_TOP, z], [SHACKLE_IN, SHACKLE_Y, z], 0.004, tone, rng);
  o = writeLine(out, o, nInL, [-SHACKLE_IN, BODY_TOP, z], [-SHACKLE_IN, SHACKLE_Y, z], 0.004, tone, rng);
  return o;
}

/**
 * Ojo de la cerradura: arco abierto abajo, dos líneas que se abren y base.
 * @param {Float32Array} out @param {number} o @param {number} count
 * @param {Range} tone @param {() => number} rng @returns {number}
 */
function writeKeyhole(out, o, count, tone, rng) {
  const arcLen = LOCK_R * (5 * Math.PI) / 3;
  const sideLen = Math.hypot(LOCK_TOP_R[0] - LOCK_BOT_R[0], LOCK_TOP_R[1] - LOCK_BOT_R[1]);
  const baseLen = LOCK_BOT_R[0] - LOCK_BOT_L[0];
  const [nArc, nRight, nLeft, nBase] = distributeCounts(count, [arcLen, sideLen, sideLen, baseLen]);
  o = writeArc(
    out, o, nArc, LOCK_CENTER, [LOCK_R, 0, 0], [0, LOCK_R, 0],
    -Math.PI / 3, (4 * Math.PI) / 3, 0.004, tone, rng
  );
  o = writeLine(out, o, nRight, LOCK_TOP_R, LOCK_BOT_R, 0.004, tone, rng);
  o = writeLine(out, o, nLeft, LOCK_TOP_L, LOCK_BOT_L, 0.004, tone, rng);
  o = writeLine(out, o, nBase, LOCK_BOT_L, LOCK_BOT_R, 0.004, tone, rng);
  return o;
}

/**
 * Forma del candado visto de frente: 14000 puntos barajados (x, y, z, tono).
 * @param {number} count @param {number} seed @returns {Float32Array}
 */
export function pose(count, seed) {
  const out = new Float32Array(count * 4);
  const rng = createRng(seed);
  const counts = distributeCounts(count, [0.24, 0.08, 0.12, 0.28, 0.08, 0.12, 0.08]);
  const [nBodyFront, nBodyBack, nFill, nShackleFront, nShackleBack, nLock, nHalo] = counts;
  let o = 0;

  /** @type {Vec3} */ const f00 = [-BODY_HALF_W, BODY_BOTTOM, 0];
  /** @type {Vec3} */ const f10 = [BODY_HALF_W, BODY_BOTTOM, 0];
  /** @type {Vec3} */ const f11 = [BODY_HALF_W, BODY_TOP, 0];
  /** @type {Vec3} */ const f01 = [-BODY_HALF_W, BODY_TOP, 0];
  /** @type {Vec3} */ const b00 = [-BODY_HALF_W, BODY_BOTTOM, BODY_BACK_Z];
  /** @type {Vec3} */ const b10 = [BODY_HALF_W, BODY_BOTTOM, BODY_BACK_Z];
  /** @type {Vec3} */ const b11 = [BODY_HALF_W, BODY_TOP, BODY_BACK_Z];
  /** @type {Vec3} */ const b01 = [-BODY_HALF_W, BODY_TOP, BODY_BACK_Z];

  o = writeRectFrame(out, o, nBodyFront, f00, f10, f11, f01, 0.004, [0.55, 0.95], rng);
  o = writeRectFrame(out, o, nBodyBack, b00, b10, b11, b01, 0.004, [0.16, 0.26], rng);

  // Relleno muy tenue por detrás del marco delantero.
  /** @type {Vec3} */ const q00 = [-BODY_HALF_W, BODY_BOTTOM, -0.04];
  /** @type {Vec3} */ const q10 = [BODY_HALF_W, BODY_BOTTOM, -0.04];
  /** @type {Vec3} */ const q11 = [BODY_HALF_W, BODY_TOP, -0.04];
  /** @type {Vec3} */ const q01 = [-BODY_HALF_W, BODY_TOP, -0.04];
  o = writeQuad(out, o, nFill, q00, q10, q11, q01, 0, [0.03, 0.09], rng);

  // Aro delante y copia tenue detrás para dar grosor en z.
  o = writeShackle(out, o, nShackleFront, 0, [0.55, 0.95], rng);
  o = writeShackle(out, o, nShackleBack, SHACKLE_BACK_Z, [0.16, 0.26], rng);

  o = writeKeyhole(out, o, nLock, [0.65, 1], rng);

  const structural = o;
  fitPoints(out, structural, 0.85, 0.68);

  /** @type {Vec3} */ const haloCenter = [0, 0, -0.04];
  /** @type {Vec3} */ const haloRadius = [0.95, 0.7, 0.5];
  o = writeBlob(out, o, nHalo, haloCenter, haloRadius, [0.04, 0.1], rng);

  shufflePoints(out, rng);
  return out;
}

/** @satisfies {import('./index.js').Scene} */
const rules = {
  id: /** @type {const} */ ('rules'),
  sky: {
    front: 'birds',
    top: '#3d2766', mid: '#93456f', bottom: '#b4572f', accent: '#ffbd80',
    glow: /** @type {readonly [string, string, string]} */ (['#ffb066', '#ffe2c4', '#ff8a6a']),
    sun: { x: 0.93, power: 0.5, color: '#ffa85c' }, clouds: 0.45, stars: 0,
    cloudShape: { scale: [0.7, 7.5], cover: 0.52, soft: 0.16, tilt: 0.22, speed: 0.09 },
  },
  poses: [pose],
};

export default rules;
