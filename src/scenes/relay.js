import { createRng, shufflePoints } from './shapes.js';
import { LOGOS } from './relay-logos.js';

// Duración en segundos de cada paso (Planificar, Criticar, Escribir, Revisar).
// Reto: cambia estos números para dar más o menos tiempo a cada paso.
export const STEP_DURATIONS = [2.25, 2.25, 2.25, 2.25];

/**
 * Esfera solar compacta de partículas: `count` puntos barajados (x, y, z, tono).
 * @param {number} count @param {number} seed @returns {Float32Array}
 */
export function pose(count, seed) {
  const out = new Float32Array(count * 4);
  const rng = createRng(seed);
  for (let i = 0; i < count; i++) {
    const o = i * 4;
    const cosT = rng() * 2 - 1;
    const sinT = Math.sqrt(1 - cosT * cosT);
    const phi = rng() * Math.PI * 2;
    const r = 0.22 * Math.cbrt(rng());
    out[o] = r * sinT * Math.cos(phi);
    out[o + 1] = r * cosT;
    out[o + 2] = r * sinT * Math.sin(phi);
    out[o + 3] = 0.35 + rng() * 0.3;
  }
  shufflePoints(out, rng);
  return out;
}

/** @satisfies {import('./index.js').Scene} */
const relay = {
  id: /** @type {const} */ ('relay'),
  sky: {
    front: 'flare',
    top: '#1561ac', mid: '#2c86c8', bottom: '#3a9284', accent: '#ffe6a0',
    glow: /** @type {readonly [string, string, string]} */ (['#fff18a', '#c8f0ff', '#7ce2f5']),
    sun: { x: 0.66, power: 0.65, color: '#ffe6a0' }, clouds: 0.4, stars: 0,
    cloudShape: { scale: [1.5, 2.2], cover: 0.51, soft: 0.09, tilt: 0, speed: 0.07 },
  },
  poses: [pose],
  cloudForms: {
    shapes: [LOGOS.antigravity, LOGOS.claude, LOGOS.opencode, LOGOS.claudecode],
    coordinator: 3,
    corners: [0, 1, 2, 0],
    steps: [0, 1, 2, 0],
  },
  cycle: {
    ids: ['planner', 'critic', 'writer', 'reviewer'],
    gatherDuration: 2.4,
    mergeDuration: 1.5,
    stepDurations: STEP_DURATIONS,
    splitDuration: 2.1,
  },
};
export default relay;
