/** @typedef {readonly [number, number, number]} Vec3 */
/** @typedef {readonly [number, number]} Range */

const TAU = Math.PI * 2;

/** Generador pseudoaleatorio determinista (Mulberry32).
 * @param {number} seed @returns {() => number} */
export function createRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Reparte `total` puntos según pesos y garantiza que la suma sea exacta.
 * @param {number} total @param {readonly number[]} weights @returns {number[]} */
export function distributeCounts(total, weights) {
  const sum = weights.reduce((acc, w) => acc + w, 0);
  const raw = weights.map((w) => (sum > 0 ? total * (w / sum) : 0));
  const counts = raw.map((v) => Math.floor(v));
  let rest = total - counts.reduce((acc, value) => acc + value, 0);
  const order = raw
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; rest > 0; k = (k + 1) % order.length) {
    counts[order[k].i] += 1;
    rest -= 1;
  }
  return counts;
}

/** Baraja los puntos (bloques de 4 floats) con Fisher-Yates.
 * @param {Float32Array} points @param {() => number} rng @returns {Float32Array} */
export function shufflePoints(points, rng) {
  for (let i = points.length / 4 - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    for (let k = 0; k < 4; k++) {
      const a = i * 4 + k;
      const b = j * 4 + k;
      const tmp = points[a];
      points[a] = points[b];
      points[b] = tmp;
    }
  }
  return points;
}

/** @param {Range} tone @param {() => number} rng @returns {number} */
function pickTone(tone, rng) {
  return tone[0] + rng() * (tone[1] - tone[0]);
}

/** Escribe un punto con ruido y tono.
 * @param {Float32Array} out @param {number} offset @param {Vec3} point
 * @param {number} jitter @param {Range} tone @param {() => number} rng @returns {number} */
function writePoint(out, offset, point, jitter, tone, rng) {
  out[offset++] = point[0] + (rng() * 2 - 1) * jitter;
  out[offset++] = point[1] + (rng() * 2 - 1) * jitter;
  out[offset++] = point[2] + (rng() * 2 - 1) * jitter;
  out[offset++] = pickTone(tone, rng);
  return offset;
}

/** Escribe `count` puntos a lo largo del segmento a→b.
 * @param {Float32Array} out @param {number} offset @param {number} count
 * @param {Vec3} a @param {Vec3} b @param {number} jitter @param {Range} tone
 * @param {() => number} rng @returns {number} */
export function writeLine(out, offset, count, a, b, jitter, tone, rng) {
  for (let i = 0; i < count; i++) {
    const t = rng();
    /** @type {Vec3} */
    const point = [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
      a[2] + (b[2] - a[2]) * t,
    ];
    offset = writePoint(out, offset, point, jitter, tone, rng);
  }
  return offset;
}

/** Muestra `count` puntos en un cuadrilátero 3D (interpolación bilineal).
 * @param {Float32Array} out @param {number} offset @param {number} count
 * @param {Vec3} p00 @param {Vec3} p10 @param {Vec3} p11 @param {Vec3} p01
 * @param {number} jitter @param {Range} tone @param {() => number} rng @returns {number} */
export function writeQuad(out, offset, count, p00, p10, p11, p01, jitter, tone, rng) {
  for (let i = 0; i < count; i++) {
    const u = rng();
    const v = rng();
    /** @type {[number, number, number]} */
    const point = [0, 0, 0];
    for (let k = 0; k < 3; k++) {
      const near = p00[k] + (p10[k] - p00[k]) * u;
      const far = p01[k] + (p11[k] - p01[k]) * u;
      point[k] = near + (far - near) * v;
    }
    offset = writePoint(out, offset, point, jitter, tone, rng);
  }
  return offset;
}

/** Reparte `count` puntos en las 4 aristas de un cuadrilátero según su longitud.
 * @param {Float32Array} out @param {number} offset @param {number} count
 * @param {Vec3} p00 @param {Vec3} p10 @param {Vec3} p11 @param {Vec3} p01
 * @param {number} jitter @param {Range} tone @param {() => number} rng @returns {number} */
export function writeRectFrame(out, offset, count, p00, p10, p11, p01, jitter, tone, rng) {
  /** @type {[Vec3, Vec3][]} */
  const edges = [
    [p00, p10],
    [p10, p11],
    [p11, p01],
    [p01, p00],
  ];
  const lengths = edges.map(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  const counts = distributeCounts(count, lengths);
  for (let i = 0; i < edges.length; i++) {
    offset = writeLine(out, offset, counts[i], edges[i][0], edges[i][1], jitter, tone, rng);
  }
  return offset;
}

/** Arco de elipse en el plano que forman dos ejes base, del ángulo `from` a `to`.
 * @param {Float32Array} out @param {number} offset @param {number} count
 * @param {Vec3} center @param {Vec3} axisU @param {Vec3} axisV
 * @param {number} from @param {number} to
 * @param {number} jitter @param {Range} tone @param {() => number} rng @returns {number} */
export function writeArc(out, offset, count, center, axisU, axisV, from, to, jitter, tone, rng) {
  for (let i = 0; i < count; i++) {
    const angle = from + rng() * (to - from);
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    /** @type {Vec3} */
    const point = [
      center[0] + axisU[0] * c + axisV[0] * s,
      center[1] + axisU[1] * c + axisV[1] * s,
      center[2] + axisU[2] * c + axisV[2] * s,
    ];
    offset = writePoint(out, offset, point, jitter, tone, rng);
  }
  return offset;
}

/** Anillo elíptico completo (arco de 0 a 2π).
 * @param {Float32Array} out @param {number} offset @param {number} count
 * @param {Vec3} center @param {Vec3} axisU @param {Vec3} axisV
 * @param {number} jitter @param {Range} tone @param {() => number} rng @returns {number} */
export function writeRing(out, offset, count, center, axisU, axisV, jitter, tone, rng) {
  return writeArc(out, offset, count, center, axisU, axisV, 0, TAU, jitter, tone, rng);
}

/** Nube elipsoidal suave centrada en `center`.
 * @param {Float32Array} out @param {number} offset @param {number} count
 * @param {Vec3} center @param {Vec3} radius @param {Range} tone
 * @param {() => number} rng @returns {number} */
export function writeBlob(out, offset, count, center, radius, tone, rng) {
  for (let i = 0; i < count; i++) {
    const cosT = rng() * 2 - 1;
    const sinT = Math.sqrt(1 - cosT * cosT);
    const phi = rng() * TAU;
    const r = Math.cbrt(rng());
    /** @type {Vec3} */
    const point = [
      center[0] + radius[0] * r * sinT * Math.cos(phi),
      center[1] + radius[1] * r * cosT,
      center[2] + radius[2] * r * sinT * Math.sin(phi),
    ];
    offset = writePoint(out, offset, point, 0, tone, rng);
  }
  return offset;
}

/** Centra en x e y y escala x, y, z por igual los primeros `floatCount` floats.
 * @param {Float32Array} points @param {number} floatCount
 * @param {number} maxX @param {number} maxY */
export function fitPoints(points, floatCount, maxX, maxY) {
  let minX = Infinity;
  let maxXv = -Infinity;
  let minY = Infinity;
  let maxYv = -Infinity;
  for (let i = 0; i < floatCount; i += 4) {
    if (points[i] < minX) minX = points[i];
    if (points[i] > maxXv) maxXv = points[i];
    if (points[i + 1] < minY) minY = points[i + 1];
    if (points[i + 1] > maxYv) maxYv = points[i + 1];
  }
  const cx = (minX + maxXv) / 2;
  const cy = (minY + maxYv) / 2;
  const halfX = Math.max((maxXv - minX) / 2, 1e-6);
  const halfY = Math.max((maxYv - minY) / 2, 1e-6);
  const scale = Math.min(maxX / halfX, maxY / halfY);
  for (let i = 0; i < floatCount; i += 4) {
    points[i] = (points[i] - cx) * scale;
    points[i + 1] = (points[i + 1] - cy) * scale;
    points[i + 2] *= scale;
  }
}
