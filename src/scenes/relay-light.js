// Emisor genérico de luz viva: brillo de nodos, cometa por la ruta y anillo.
// No sabe nada de constelaciones, del DOM ni del reloj; recibe el estado del ciclo.
/** @typedef {readonly [number, number, number]} Vec3 */
/** @typedef {{ id: string, center: Vec3, radius: number, points: Float32Array, route: readonly Vec3[] }} LightNode */
/** @typedef {{ hub: { center: Vec3, radius: number, points: Float32Array }, nodes: readonly LightNode[], ringRadius: number }} LightFigure */
/** @typedef {{ step: number, rest: boolean, travel: number, direction: 1 | -1, comet: number, ring: number, ringAngle: number, nodeGain: number }} LightCycle */
/** @typedef {{ pts: Float32Array, cum: Float32Array, length: number, start: number, end: number }} RouteData */
/** @typedef {{ a: Vec3, b: Vec3, start: number, end: number, length: number }} ThreadSeg */

const TAU = Math.PI * 2;

/** @param {number} n @returns {number} */
const hash = (n) => {
  const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/** @param {Vec3} a @param {Vec3} b @returns {number} */
const distance = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);

/** @param {readonly Vec3[]} route @param {number} hubRadius @param {number} nodeRadius @returns {RouteData} */
function buildRoute(route, hubRadius, nodeRadius) {
  const pts = new Float32Array(route.length * 3);
  const cum = new Float32Array(route.length);
  let total = 0;
  for (let i = 0; i < route.length; i++) {
    pts[i * 3] = route[i][0]; pts[i * 3 + 1] = route[i][1]; pts[i * 3 + 2] = route[i][2];
    if (i > 0) total += distance(route[i - 1], route[i]);
    cum[i] = total;
  }
  const start = Math.min(hubRadius, total);
  return { pts, cum, length: total, start, end: Math.max(start, total - nodeRadius) };
}

/** @param {Float32Array} out @param {number} o @param {{ pts: Float32Array, cum: Float32Array }} data @param {number} d @param {number} jx @param {number} jy @param {number} tone @returns {number} */
function writeAt(out, o, data, d, jx, jy, tone) {
  const { pts, cum } = data;
  let i = 0;
  while (i < cum.length - 2 && d > cum[i + 1]) i++;
  const span = cum[i + 1] - cum[i];
  const f = span > 0 ? Math.min(1, Math.max(0, (d - cum[i]) / span)) : 0;
  const a = i * 3, b = a + 3;
  out[o++] = pts[a] + (pts[b] - pts[a]) * f + jx;
  out[o++] = pts[a + 1] + (pts[b + 1] - pts[a + 1]) * f + jy;
  out[o++] = pts[a + 2] + (pts[b + 2] - pts[a + 2]) * f;
  out[o++] = tone;
  return o;
}

/** @param {Float32Array} out @param {number} o @param {number} count @param {Vec3} center @param {number} radius @param {Float32Array} points @param {number} tone @returns {number} */
function writeLogo(out, o, count, center, radius, points, tone) {
  const total = points.length / 2;
  for (let k = 0; k < count; k++) {
    const idx = Math.min(total - 1, Math.floor((k * total) / count)) * 2;
    out[o++] = center[0] + points[idx] * radius;
    out[o++] = center[1] + points[idx + 1] * radius;
    out[o++] = center[2];
    out[o++] = tone;
  }
  return o;
}

/**
 * Crea el emisor `live` de una figura. `out` es un Float32Array reutilizable (x, y, z, intensidad).
 * @param {LightFigure} figure
 * @returns {(out: Float32Array, input: { cycle: LightCycle, mobile: boolean }) => number}
 */
export function createLight(figure) {
  const { hub, nodes, ringRadius } = figure;
  /** @param {Vec3} p @returns {number} */
  const radiusAt = (p) => {
    if (distance(p, hub.center) < 1e-6) return hub.radius;
    for (const node of nodes) if (distance(p, node.center) < 1e-6) return node.radius;
    return 0;
  };

  /** @type {ThreadSeg[]} */
  const threads = [];
  const seen = new Set();
  for (const node of nodes) {
    for (let i = 0; i < node.route.length - 1; i++) {
      const a = node.route[i], b = node.route[i + 1];
      const ka = a.join(','), kb = b.join(',');
      const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const length = distance(a, b);
      const start = Math.min(radiusAt(a), length);
      const end = Math.max(start, length - radiusAt(b));
      if (end - start > 1e-5) threads.push({ a, b, start, end, length });
    }
  }
  const threadWeights = new Float32Array(threads.length);
  let threadTotal = 0;
  for (let i = 0; i < threads.length; i++) {
    threadTotal += threads[i].end - threads[i].start;
    threadWeights[i] = threadTotal;
  }
  const routes = nodes.map((node) => buildRoute(node.route, hub.radius, node.radius));

  /** @param {Float32Array} out @param {number} o @param {number} count @param {number} gain @returns {number} */
  function writeThreads(out, o, count, gain) {
    if (!threads.length || threadTotal <= 0) return o;
    for (let k = 0; k < count; k++) {
      const target = hash(k * 3.17 + 0.5) * threadTotal;
      let s = 0;
      while (s < threadWeights.length - 1 && target > threadWeights[s]) s++;
      const seg = threads[s];
      const q = hash(k * 7.31 + 2.1);
      const f = seg.length > 0 ? (seg.start + q * (seg.end - seg.start)) / seg.length : 0;
      const spread = Math.sin(q * Math.PI);
      const j = (hash(k * 1.93 + 4.2) - 0.5) * 0.024 * spread;
      const front = seg.length || 1;
      out[o++] = seg.a[0] + (seg.b[0] - seg.a[0]) * f - ((seg.b[1] - seg.a[1]) / front) * j;
      out[o++] = seg.a[1] + (seg.b[1] - seg.a[1]) * f + ((seg.b[0] - seg.a[0]) / front) * j;
      out[o++] = seg.a[2] + (seg.b[2] - seg.a[2]) * f + (hash(k * 5.7 + 1.3) - 0.5) * 0.02 * spread;
      out[o++] = 0.42 * gain;
    }
    return o;
  }

  /** @param {Float32Array} out @param {number} o @param {RouteData} data @param {number} count @param {number} gain @returns {number} */
  function writeRouteBoost(out, o, data, count, gain) {
    const span = data.end - data.start;
    if (span <= 0) return o;
    for (let k = 0; k < count; k++) {
      const q = hash(k * 2.71 + 0.3);
      const spread = Math.sin(q * Math.PI);
      o = writeAt(
        out, o, data, data.start + q * span,
        (hash(k * 4.3 + 1.7) - 0.5) * 0.03 * spread,
        (hash(k * 6.1 + 0.9) - 0.5) * 0.03 * spread,
        0.42 * gain
      );
    }
    return o;
  }

  /**
   * @param {Float32Array} out
   * @param {{ cycle: LightCycle, mobile: boolean }} input
   * @returns {number}
   */
  function live(out, { cycle, mobile }) {
    let o = 0;
    const gain = cycle.nodeGain;
    if (cycle.rest || cycle.step < 0 || !nodes.length) {
      o = writeLogo(out, o, mobile ? 70 : 160, hub.center, hub.radius, hub.points, 0.25 * gain);
      const roleCount = mobile ? 115 : 260;
      for (const node of nodes) o = writeLogo(out, o, roleCount, node.center, node.radius, node.points, 0.85 * gain);
      return writeThreads(out, o, mobile ? 190 : 440, gain) / 4;
    }
    const idx = Math.min(nodes.length - 1, cycle.step);
    const node = nodes[idx], route = routes[idx];
    o = writeLogo(out, o, mobile ? 150 : 320, node.center, node.radius, node.points, 0.85 * gain);
    o = writeRouteBoost(out, o, route, mobile ? 80 : 180, gain);
    // Cometa: cabeza de 4 puntos y cola de 24 que se apaga.
    const head = cycle.travel * route.length;
    for (let h = 0; h < 4; h++) o = writeAt(out, o, route, head, 0, 0, cycle.comet);
    for (let k = 0; k < 24; k++) {
      const d = Math.min(route.length, Math.max(0, head - cycle.direction * k * 0.018 * route.length));
      o = writeAt(out, o, route, d, 0, 0, cycle.comet * (1 - k / 24));
    }
    // Anillo discontinuo: 24 grupos de 2 puntos con hueco, como un trazo a rayas.
    const intensity = 0.7 * cycle.ring;
    const period = TAU / 24;
    for (let g = 0; g < 24; g++) {
      const base = cycle.ringAngle + g * period;
      for (let j = 0; j < 2; j++) {
        const a = base + period * (0.25 + j * 0.25);
        out[o++] = node.center[0] + Math.cos(a) * ringRadius;
        out[o++] = node.center[1] + Math.sin(a) * ringRadius;
        out[o++] = node.center[2];
        out[o++] = intensity;
      }
    }
    return o / 4;
  }

  return live;
}
