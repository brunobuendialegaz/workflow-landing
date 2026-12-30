import {
  createRng,
  shufflePoints,
  distributeCounts,
  fitPoints,
  writeLine,
  writeRing,
  writeBlob,
} from './shapes.js';
import { STARS, LINES } from './care-stars.js';
import { BEARS } from './care-bears.js';

/** @typedef {import('./shapes.js').Vec3} Vec3 */
/** @typedef {readonly [number, number]} Range */
/** @typedef {import('./care-stars.js').Star} Star */
/** @typedef {import('./care-stars.js').Line} Line */

// Las cinco grandes llevan anillo; las menores solo núcleo.
const RING_MIN_RADIUS = 0.055;
const RING_SCALE = 1.6;
const LINE_GAP = 0.03;
const LINE_JITTER = 0.0025;
const STAR_WEIGHT = 100;
const CORE_SHARE = 0.68;
const RING_SHARE = 0.32;
const HALO_WEIGHT = 0.45;
const GLINT_BASE_TONE = 0.95;
const GLINT_TIP_TONE = 0.4;
const GLINT_INNER = 1.1;
const GLINT_LENGTH = 3.2;
const GLINT_JITTER = 0.0015;

/** @param {Star} star @returns {boolean} */
function hasRing(star) {
  return star.radius >= RING_MIN_RADIUS;
}

/**
 * Hueco libre alrededor de una estrella: su anillo (o núcleo) más un margen.
 * @param {Star} star @returns {number}
 */
export function starGap(star) {
  return (hasRing(star) ? star.radius * RING_SCALE : star.radius) + LINE_GAP;
}

/**
 * Recorta el segmento entre dos estrellas para dejar hueco en sus extremos.
 * Devuelve null si están tan cerca que no queda línea.
 * @param {Star} from @param {Star} to
 * @returns {{ start: Vec3, end: Vec3, length: number } | null}
 */
export function clipLine(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const dist = Math.hypot(dx, dy, dz);
  const gapFrom = starGap(from);
  const gapTo = starGap(to);
  if (!(dist > gapFrom + gapTo)) return null;
  const ux = dx / dist;
  const uy = dy / dist;
  const uz = dz / dist;
  /** @type {Vec3} */
  const start = [from.x + ux * gapFrom, from.y + uy * gapFrom, from.z + uz * gapFrom];
  /** @type {Vec3} */
  const end = [to.x - ux * gapTo, to.y - uy * gapTo, to.z - uz * gapTo];
  return { start, end, length: dist - gapFrom - gapTo };
}

/**
 * Destello corto de una estrella: puntos a lo largo de un rayo, más tenues hacia la punta.
 * @param {Float32Array} out @param {number} o @param {number} count
 * @param {Star} star @param {number} angle @param {number} inner @param {number} outer
 * @param {() => number} rng @returns {number}
 */
function writeGlint(out, o, count, star, angle, inner, outer, rng) {
  const ux = Math.cos(angle);
  const uy = Math.sin(angle);
  for (let i = 0; i < count; i++) {
    const t = rng();
    const d = inner + (outer - inner) * t;
    out[o++] = star.x + ux * d + (rng() * 2 - 1) * GLINT_JITTER;
    out[o++] = star.y + uy * d + (rng() * 2 - 1) * GLINT_JITTER;
    out[o++] = star.z + (rng() * 2 - 1) * GLINT_JITTER;
    out[o++] = GLINT_TIP_TONE + (GLINT_BASE_TONE - GLINT_TIP_TONE) * (1 - t);
  }
  return o;
}

/**
 * Forma de la constelación: 14000 puntos barajados (x, y, z, tono).
 * @param {number} count @param {number} seed
 * @param {readonly Star[]} [stars] @param {readonly Line[]} [lines]
 * @returns {Float32Array}
 */
export function pose(count, seed, stars = STARS, lines = LINES) {
  const out = new Float32Array(count * 4);
  const rng = createRng(seed);
  /** @type {Map<string, Star>} */
  const byId = new Map();
  for (const star of stars) {
    if (byId.has(star.id)) {
      throw new Error(`La estrella "${star.id}" está repetida en STARS de care.`);
    }
    byId.set(star.id, star);
  }

  const spans = [];
  for (const line of lines) {
    const from = byId.get(line.from);
    if (!from) {
      throw new Error(`La línea de care nombra la estrella "${line.from}", que no existe en STARS.`);
    }
    const to = byId.get(line.to);
    if (!to) {
      throw new Error(`La línea de care nombra la estrella "${line.to}", que no existe en STARS.`);
    }
    const span = clipLine(from, to);
    if (span) spans.push({ ...span, tone: line.tone });
  }

  const approval = byId.get('approval');
  const weights = [];
  for (const star of stars) {
    const base = star.radius * star.radius * STAR_WEIGHT;
    if (hasRing(star)) {
      weights.push(base * CORE_SHARE, base * RING_SHARE);
    } else {
      weights.push(base);
    }
  }
  for (const span of spans) weights.push(span.length * span.tone);
  if (approval) {
    for (let i = 0; i < 4; i++) weights.push(approval.radius);
  }
  weights.push(HALO_WEIGHT);

  const counts = distributeCounts(count, weights);
  let w = 0;
  let o = 0;
  for (const star of stars) {
    /** @type {Vec3} */ const center = [star.x, star.y, star.z];
    /** @type {Vec3} */ const radius = [star.radius, star.radius, star.radius * 0.6];
    /** @type {Range} */ const coreTone = [star.tone * 0.75, star.tone];
    o = writeBlob(out, o, counts[w++], center, radius, coreTone, rng);
    if (hasRing(star)) {
      const ringR = star.radius * RING_SCALE;
      /** @type {Range} */ const ringTone = [star.tone * 0.55, star.tone * 0.85];
      o = writeRing(out, o, counts[w++], center, [ringR, 0, 0], [0, ringR, 0], 0.003, ringTone, rng);
    }
  }

  for (const span of spans) {
    /** @type {Range} */ const tone = [span.tone * 0.85, span.tone];
    o = writeLine(out, o, counts[w++], span.start, span.end, LINE_JITTER, tone, rng);
  }

  if (approval) {
    const inner = approval.radius * GLINT_INNER;
    const outer = approval.radius * GLINT_LENGTH;
    for (let i = 0; i < 4; i++) {
      o = writeGlint(out, o, counts[w++], approval, (i * Math.PI) / 2, inner, outer, rng);
    }
  }

  const structural = o;
  fitPoints(out, structural, 0.85, 0.68);

  /** @type {Vec3} */ const haloCenter = [0, 0, -0.04];
  /** @type {Vec3} */ const haloRadius = [0.95, 0.72, 0.5];
  o = writeBlob(out, o, counts[w++], haloCenter, haloRadius, [0.04, 0.1], rng);

  shufflePoints(out, rng);
  return out;
}

/** @satisfies {import('./index.js').Scene} */
const care = {
  id: /** @type {const} */ ('care'),
  sky: {
    front: 'fireflies',
    top: '#0d0a2e', mid: '#17153f', bottom: '#1d1b52', accent: '#b9c8ff',
    glow: /** @type {readonly [string, string, string]} */ (['#dfe6ff', '#9fb2ff', '#6f7fe0']),
    sun: { x: 1.16, power: 0, color: '#ffa85c' }, clouds: 0, stars: 1,
    cloudShape: { scale: [0.7, 7.5], cover: 0.52, soft: 0.16, tilt: 0.22, speed: 0.09 },
  },
  poses: [pose],
  skyChart: BEARS,
};

export default care;
