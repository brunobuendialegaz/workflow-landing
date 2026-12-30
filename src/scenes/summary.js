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

// Sobre visto de frente, proporción 1.5:1 y sin rotación: el shader ya lo balancea.
/** @type {Vec3} */ const F00 = [-0.6, -0.4, 0];
/** @type {Vec3} */ const F10 = [0.6, -0.4, 0];
/** @type {Vec3} */ const F11 = [0.6, 0.4, 0];
/** @type {Vec3} */ const F01 = [-0.6, 0.4, 0];
// Marco trasero algo más atrás en z para dar grosor.
/** @type {Vec3} */ const B00 = [-0.6, -0.4, -0.14];
/** @type {Vec3} */ const B10 = [0.6, -0.4, -0.14];
/** @type {Vec3} */ const B11 = [0.6, 0.4, -0.14];
/** @type {Vec3} */ const B01 = [-0.6, 0.4, -0.14];
// Punta de la solapa, cerca del centro y algo adelantada.
/** @type {Vec3} */ const TIP = [0, -0.06, 0.05];
/** @type {Vec3} */ const SEAL = [0, -0.06, 0.07];
// Los pliegues acaban bajo el sello: si suben más, cruzan la solapa (los puntos se suman).
/** @type {Vec3} */ const FOLD = [0, -0.17, 0.02];

/**
 * Forma del sobre: 14000 puntos barajados (x, y, z, tono).
 * @param {number} count @param {number} seed @returns {Float32Array}
 */
export function pose(count, seed) {
  const out = new Float32Array(count * 4);
  const rng = createRng(seed);
  const counts = distributeCounts(count, [0.22, 0.1, 0.1, 0.2, 0.17, 0.09, 0.06]);
  const [nFront, nBack, nFill, nFlap, nFolds, nSeal, nHalo] = counts;
  let o = 0;

  o = writeRectFrame(out, o, nFront, F00, F10, F11, F01, 0.006, [0.7, 0.9], rng);
  o = writeRectFrame(out, o, nBack, B00, B10, B11, B01, 0.006, [0.15, 0.3], rng);
  o = writeQuad(out, o, nFill, F00, F10, F11, F01, 0.006, [0.05, 0.14], rng);

  // Solapa en V desde las esquinas superiores hasta la punta: la línea más luminosa.
  const flapCounts = distributeCounts(nFlap, [1, 1]);
  o = writeLine(out, o, flapCounts[0], F01, TIP, 0.005, [0.88, 1], rng);
  o = writeLine(out, o, flapCounts[1], F11, TIP, 0.005, [0.88, 1], rng);

  // Pliegues diagonales desde las esquinas inferiores.
  const foldCounts = distributeCounts(nFolds, [1, 1]);
  o = writeLine(out, o, foldCounts[0], F00, FOLD, 0.006, [0.45, 0.65], rng);
  o = writeLine(out, o, foldCounts[1], F10, FOLD, 0.006, [0.45, 0.65], rng);

  /** @type {Vec3} */ const sealU = [0.11, 0, 0];
  /** @type {Vec3} */ const sealV = [0, 0.11, 0];
  o = writeRing(out, o, nSeal, SEAL, sealU, sealV, 0.004, [0.82, 1], rng);

  const structural = o;
  fitPoints(out, structural, 0.85, 0.68);

  /** @type {Vec3} */ const haloCenter = [0, 0, -0.05];
  /** @type {Vec3} */ const haloRadius = [0.95, 0.75, 0.5];
  o = writeBlob(out, o, nHalo, haloCenter, haloRadius, [0.05, 0.18], rng);

  shufflePoints(out, rng);
  return out;
}

/** @satisfies {import('./index.js').Scene} */
const summary = {
  id: /** @type {const} */ ('summary'),
  sky: {
    front: 'dust',
    top: '#193f75', mid: '#47608f', bottom: '#a8814f', accent: '#ffd58a',
    glow: /** @type {readonly [string, string, string]} */ (['#ffcf73', '#cdd6e2', '#7eb4f2']),
    sun: { x: 0.08, power: 0.46, color: '#ffd58a' }, clouds: 0.4, stars: 0,
    cloudShape: { scale: [0.9, 4.6], cover: 0.48, soft: 0.14, tilt: 0, speed: 0.045 },
  },
  poses: [pose],
};

export default summary;
