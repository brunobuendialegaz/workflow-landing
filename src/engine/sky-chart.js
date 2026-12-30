/** @typedef {import('../scenes/index.js').SkyChartData} SkyChartData */
/** @typedef {import('../scenes/index.js').SkyChart} SkyChart */
/** @typedef {import('../scenes/index.js').SkyStar} SkyStar */
/** @typedef {import('./sky-slot.js').SkySlot} SkySlot */
/** @typedef {{ x: number, y: number, mag: number }} Projected */

/**
 * Proyecta estrellas a un plano en grados, con +y hacia abajo (azimutal polar).
 * @param {readonly SkyStar[]} stars
 * @param {number} hour
 * @returns {Map<string, Projected>}
 */
export function projectChart(stars, hour) {
  /** @type {Map<string, Projected>} */
  const out = new Map();
  for (const star of stars) {
    const r = 90 - star.dec;
    const ha = ((hour - star.ra) * Math.PI) / 12;
    out.set(star.id, { x: -r * Math.sin(ha), y: -r * Math.cos(ha), mag: star.mag });
  }
  return out;
}

/**
 * Coloca un dibujo del cielo en su caja libre y lo pasa a NDC.
 * @param {SkyChartData} data
 * @param {SkySlot | null} slot
 * @param {{ width: number, height: number }} view
 * @param {boolean} narrow
 * @returns {SkyChart | null}
 */
export function layoutChart(data, slot, view, narrow) {
  const ids = new Set(data.stars.map((star) => star.id));
  if (ids.size !== data.stars.length) {
    throw new Error('El dibujo del cielo repite una estrella.');
  }
  for (const [from, to] of data.links) {
    for (const id of [from, to]) {
      if (!ids.has(id)) {
        throw new Error(`El enlace del dibujo del cielo nombra la estrella "${id}", que no existe.`);
      }
    }
  }
  for (const id of data.span) {
    if (!ids.has(id)) {
      throw new Error(`El span del dibujo del cielo nombra la estrella "${id}", que no existe.`);
    }
  }
  if (!slot) return null;

  const insetX = 4 + 0.006 * view.width;
  const insetY = 4 + 0.006 * view.height;
  const x0 = slot.x + insetX;
  const y0 = slot.y + insetY;
  const w = slot.width - insetX * 2;
  const h = slot.height - insetY * 2;
  if (w <= 0 || h <= 0) return null;

  const hour = narrow ? data.hours.narrow : data.hours.columns;
  const projected = projectChart(data.stars, hour);
  const spanFrom = /** @type {Projected} */ (projected.get(data.span[0]));
  const spanTo = /** @type {Projected} */ (projected.get(data.span[1]));
  const span = Math.hypot(spanFrom.x - spanTo.x, spanFrom.y - spanTo.y);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of projected.values()) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const k = Math.min(w / spanX, h / spanY, data.maxPx / span);
  // Negada a propósito: con datos degenerados (NaN) tampoco se pinta.
  if (!(span * k >= data.minPx)) return null;

  const left = x0 + (w - spanX * k) * slot.align;
  const top = y0 + (h - spanY * k) * slot.align;
  /** @param {Projected} p @returns {[number, number]} */
  const toNdc = (p) => {
    const px = left + (p.x - minX) * k;
    const py = top + (p.y - minY) * k;
    return [(px / view.width) * 2 - 1, 1 - (py / view.height) * 2];
  };

  const lines = new Float32Array(data.links.length * 4);
  let li = 0;
  for (const [fromId, toId] of data.links) {
    const from = toNdc(/** @type {Projected} */ (projected.get(fromId)));
    const to = toNdc(/** @type {Projected} */ (projected.get(toId)));
    lines[li++] = from[0];
    lines[li++] = from[1];
    lines[li++] = to[0];
    lines[li++] = to[1];
  }

  const haloCount = data.stars.filter((star) => star.mag < 2.5).length;
  const points = new Float32Array((data.stars.length + haloCount) * 4);
  let pi = 0;
  for (const star of data.stars) {
    if (star.mag >= 2.5) continue;
    const p = toNdc(/** @type {Projected} */ (projected.get(star.id)));
    const r = Math.max(1.1, 3.6 - star.mag * 0.62);
    points[pi++] = p[0];
    points[pi++] = p[1];
    points[pi++] = r * 9;
    points[pi++] = 0.24;
  }
  for (const star of data.stars) {
    const p = toNdc(/** @type {Projected} */ (projected.get(star.id)));
    const r = Math.max(1.1, 3.6 - star.mag * 0.62);
    points[pi++] = p[0];
    points[pi++] = p[1];
    points[pi++] = r * 3.2;
    points[pi++] = Math.min(0.95, Math.max(0.65, 0.72 + Math.max(0, 3.5 - star.mag) * 0.12));
  }
  return { points, lines };
}

/**
 * Elige el dibujo del cielo entre dos escenas y su opacidad.
 * @param {readonly (SkyChart | null)[]} charts
 * @param {number} from
 * @param {number} to
 * @param {number} t
 * @returns {{ chart: SkyChart | null, alpha: number }}
 */
export function mixChart(charts, from, to, t) {
  const a = charts[from] ?? null;
  const b = charts[to] ?? null;
  return {
    chart: b ?? a ?? null,
    alpha: b ? (a ? 1 : t) : (a ? 1 - t : 0),
  };
}
