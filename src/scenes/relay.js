import { createRng, shufflePoints, distributeCounts } from './shapes.js';
import { LOGOS as LOGO_PATHS } from './relay-logos.js';
import { createLight } from './relay-light.js';

/** @typedef {import('./shapes.js').Vec3} Vec3 */

// Constelación del Cisne en una caja de 100×100 (y hacia abajo) y magnitud de cada estrella.
/** @type {Record<string, readonly [number, number, number]>} */
const STARS = {
  den: [42, 28, 4], sad: [55, 46, 3.5], eta: [72, 64, 1.8], alb: [90, 89, 3],
  gie: [39, 68, 3], zet: [21, 81, 2.2], mu: [0, 86, 1.8], del: [80, 29, 3],
  iot: [87, 10, 1.8], kap: [99, 0, 1.8],
};
const S = 0.0163, LOGO_R = 0.15, HUB_R = 0.16, RING_R = 0.19, CX = 49.5, CY = 44.5;

/** @type {Record<string, Vec3>} */
const POS = {};
for (const [id, [x, y]] of Object.entries(STARS)) POS[id] = [(x - CX) * S, (CY - y) * S, 0];

/** En sentido horario desde arriba a la izquierda: Deneb, Kap, Albireo y Mu. */
/** @type {{ id: string, star: string, logo: string, route: readonly string[] }[]} */
const ROLES = [
  { id: 'planner', star: 'den', logo: 'antigravity', route: ['sad', 'den'] },
  { id: 'critic', star: 'kap', logo: 'claude', route: ['sad', 'del', 'iot', 'kap'] },
  { id: 'writer', star: 'alb', logo: 'opencode', route: ['sad', 'eta', 'alb'] },
  { id: 'reviewer', star: 'mu', logo: 'antigravity', route: ['sad', 'gie', 'zet', 'mu'] },
];

/** @type {Record<string, Float32Array>} */
const LOGO_POINTS = {};
for (const [name, raw] of Object.entries(LOGO_PATHS)) {
  const points = new Float32Array(raw.length);
  for (let i = 0; i < raw.length; i++) points[i] = raw[i] / 1000;
  LOGO_POINTS[name] = points;
}
const INTERMEDIATE = ['eta', 'gie', 'zet', 'del', 'iot'];
const ALL_STARS = Object.keys(STARS);
/** @param {string} id @returns {Vec3} */
const at = (id) => POS[id];

export const figure = {
  hub: { center: POS.sad, radius: HUB_R, points: LOGO_POINTS.claudecode },
  nodes: ROLES.map((role) => ({
    id: role.id, center: POS[role.star], radius: LOGO_R,
    points: LOGO_POINTS[role.logo], route: role.route.map(at),
  })),
  ringRadius: RING_R,
};

/** @type {{ center: Vec3, radius: number }[]} */
const ZONES = [
  { center: figure.hub.center, radius: HUB_R },
  ...figure.nodes.map((node) => ({ center: node.center, radius: LOGO_R })),
];

/** @param {number} x @param {number} y @param {number} factor @returns {boolean} */
function clear(x, y, factor) {
  for (const zone of ZONES) {
    const dx = x - zone.center[0], dy = y - zone.center[1], r = zone.radius * factor;
    if (dx * dx + dy * dy < r * r) return false;
  }
  return true;
}

// Los 9 hilos de polvo salen de la unión de las 4 rutas, sin repetir tramos.
/** @type {[Vec3, Vec3][]} */
const LINKS = [];
{
  const seen = new Set();
  for (const role of ROLES) {
    for (let i = 0; i < role.route.length - 1; i++) {
      const a = role.route[i], b = role.route[i + 1];
      const key = a < b ? `${a}|${b}` : `${b}|${a}`;
      if (seen.has(key)) continue;
      seen.add(key);
      LINKS.push([POS[a], POS[b]]);
    }
  }
}

/** @param {Float32Array} out @param {number} o @param {Vec3} center @param {number} radius @param {Float32Array} points @param {number} count @param {() => number} rng @returns {number} */
function writeLogoCloud(out, o, center, radius, points, count, rng) {
  const total = points.length / 2;
  for (let i = 0; i < count; i++) {
    const idx = (i % total) * 2;
    out[o++] = center[0] + points[idx] * radius + (rng() - 0.5) * 0.002;
    out[o++] = center[1] + points[idx + 1] * radius + (rng() - 0.5) * 0.002;
    out[o++] = 0;
    out[o++] = 0.50 + rng() * 0.18;
  }
  return o;
}

/**
 * Constelación del Cisne con logos en partículas: `count` puntos barajados (x, y, z, tono).
 * @param {number} count @param {number} seed @returns {Float32Array}
 */
export function pose(count, seed) {
  const out = new Float32Array(count * 4);
  const rng = createRng(seed);
  let o = 0;
  /** @type {(x: number, y: number, z: number, tone: number) => void} */
  const put = (x, y, z, tone) => {
    out[o++] = x; out[o++] = y; out[o++] = z; out[o++] = tone;
  };
  const [nWay, nThread, nCloud, nMid, nHub, ...roleCounts] = distributeCounts(count, [
    0.285, 0.24, 0.11, 0.06, 0.045, 0.065, 0.065, 0.065, 0.065,
  ]);
  // Vía Láctea: banda diagonal de Deneb a Albireo con grieta oscura.
  const A = POS.den, B = POS.alb;
  const dx = B[0] - A[0], dy = B[1] - A[1], d = Math.hypot(dx, dy), wid = d * 0.17;
  for (let placed = 0; placed < nWay;) {
    const t = rng() * 1.18 - 0.1;
    const g = (rng() + rng() + rng() - 1.5) / 1.5;
    let w = g * (1 + Math.sin(t * 9) * 0.25);
    if (Math.abs(w) < 0.12 && t > 0.3) w += 0.28;
    const x = A[0] + dx * t - (dy / d) * w * wid;
    const y = A[1] + dy * t + (dx / d) * w * wid;
    const z = (rng() * 2 - 1) * 0.14, tone = 0.06 + rng() * 0.18;
    if (!clear(x, y, 1.15)) continue;
    put(x, y, z, tone);
    placed++;
  }
  // Hilos de polvo: 9 tramos, más anchos en el centro.
  const linkCounts = distributeCounts(nThread, LINKS.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1])));
  for (let i = 0; i < LINKS.length; i++) {
    const [a, b] = LINKS[i];
    const lx = b[0] - a[0], ly = b[1] - a[1], len = Math.hypot(lx, ly) || 1;
    for (let done = 0; done < linkCounts[i];) {
      const t = rng();
      const off = (rng() * 2 - 1) * (0.012 + 0.04 * Math.sin(t * Math.PI));
      const x = a[0] + lx * t - (ly / len) * off;
      const y = a[1] + ly * t + (lx / len) * off;
      const z = (rng() * 2 - 1) * 0.04, tone = 0.2 + rng() * 0.24;
      if (!clear(x, y, 1.0)) continue;
      put(x, y, z, tone);
      done++;
    }
  }
  // Nube en cada estrella, proporcional a su magnitud y fuera de los logos.
  const logoStars = new Set(['sad', ...ROLES.map((role) => role.star)]);
  const cloudCounts = distributeCounts(nCloud, ALL_STARS.map((id) => STARS[id][2]));
  for (let i = 0; i < ALL_STARS.length; i++) {
    const id = ALL_STARS[i], c = POS[id], mag = STARS[id][2];
    const r = (logoStars.has(id) ? 0.15 : 0.09) + mag * 0.02;
    for (let done = 0; done < cloudCounts[i];) {
      const cosT = rng() * 2 - 1;
      const sinT = Math.sqrt(1 - cosT * cosT);
      const phi = rng() * Math.PI * 2;
      const rho = Math.cbrt(rng()) * r;
      const x = c[0] + rho * sinT * Math.cos(phi);
      const y = c[1] + rho * cosT;
      const z = c[2] + rho * sinT * Math.sin(phi) * 0.45;
      const tone = 0.1 + rng() * 0.18;
      if (!clear(x, y, 1.15)) continue;
      put(x, y, z, tone);
      done++;
    }
  }
  // Estrellas intermedias: núcleo denso y cruz de difracción en las de magnitud ≥ 3.
  const midCounts = distributeCounts(nMid, INTERMEDIATE.map((id) => STARS[id][2]));
  for (let i = 0; i < INTERMEDIATE.length; i++) {
    const id = INTERMEDIATE[i], c = POS[id];
    const cross = STARS[id][2] >= 3 ? Math.round(midCounts[i] * 0.25) : 0;
    for (let k = 0; k < midCounts[i] - cross; k++) {
      const rho = Math.sqrt(rng()) * 0.032, phi = rng() * Math.PI * 2;
      put(c[0] + Math.cos(phi) * rho, c[1] + Math.sin(phi) * rho, 0, 0.68 + rng() * 0.28);
    }
    for (let k = 0; k < cross; k++) {
      const len = (rng() * 2 - 1) * 0.055, horizontal = k % 2 === 0;
      put(
        c[0] + (horizontal ? len : (rng() - 0.5) * 0.003),
        c[1] + (horizontal ? (rng() - 0.5) * 0.003 : len),
        0, 0.68 + rng() * 0.22
      );
    }
  }
  // Logos en partículas, en z = 0 y con tono base visible aunque no estén activos.
  o = writeLogoCloud(out, o, figure.hub.center, HUB_R, figure.hub.points, nHub, rng);
  for (let i = 0; i < figure.nodes.length; i++) {
    const node = figure.nodes[i];
    o = writeLogoCloud(out, o, node.center, node.radius, node.points, roleCounts[i], rng);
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
  cycle: { ids: figure.nodes.map((node) => node.id), stepDuration: 3, restDuration: 2 },
  live: createLight(figure),
};
export default relay;
