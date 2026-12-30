// Mapas de distancias de los logos: puro para calcular, navegador para rasterizar.
export const SDF_CELL = 128;
export const SDF_SPREAD = 0.75;

/**
 * Transforma de Felzenszwalb en una dimensión sobre `f` (longitud n).
 * @param {Float32Array} f @param {number} n @param {Float32Array} d @param {Int32Array} v @param {Float32Array} z
 */
function edt1(f, n, d, v, z) {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    while (s <= z[k]) {
      k--;
      s = ((f[q] + q * q) - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k]);
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) k++;
    const p = v[k];
    d[q] = (q - p) * (q - p) + f[p];
  }
}

/**
 * Distancia euclídea al cuadrado de cada píxel a la máscara (0 dentro, máxima fuera).
 * @param {ArrayLike<number | boolean>} mask  n × n en filas, verdadero dentro
 * @param {number} n
 * @returns {Float32Array}
 */
export function edt2d(mask, n) {
  const out = new Float32Array(n * n);
  const f = new Float32Array(n);
  const d = new Float32Array(n);
  const v = new Int32Array(n);
  const z = new Float32Array(n + 1);
  for (let i = 0; i < n * n; i++) out[i] = mask[i] ? 0 : 1e12;
  for (let x = 0; x < n; x++) {
    for (let y = 0; y < n; y++) f[y] = out[y * n + x];
    edt1(f, n, d, v, z);
    for (let y = 0; y < n; y++) out[y * n + x] = d[y];
  }
  for (let y = 0; y < n; y++) {
    const row = y * n;
    for (let x = 0; x < n; x++) f[x] = out[row + x];
    edt1(f, n, d, v, z);
    for (let x = 0; x < n; x++) out[row + x] = d[x];
  }
  return out;
}

/**
 * SDF con signo: negativo dentro, positivo fuera, codificado en 0..255 sobre [-spread, spread].
 * @param {ArrayLike<number | boolean>} inside
 * @param {number} [size]
 * @param {number} [spread]
 * @returns {Uint8Array}
 */
export function maskToSdf(inside, size = SDF_CELL, spread = SDF_SPREAD) {
  const outside = new Uint8Array(size * size);
  for (let i = 0; i < outside.length; i++) outside[i] = inside[i] ? 0 : 1;
  const distOut = edt2d(inside, size);
  const distIn = edt2d(outside, size);
  const out = new Uint8Array(size * size);
  const half = size / 2;
  for (let i = 0; i < out.length; i++) {
    const sd = (Math.sqrt(distOut[i]) - Math.sqrt(distIn[i])) / half;
    const t = Math.max(-1, Math.min(1, sd / spread));
    out[i] = Math.round((t * 0.5 + 0.5) * 255);
  }
  return out;
}

/** @type {HTMLCanvasElement | null} */
let canvas = null;
/** @type {CanvasRenderingContext2D | null} */
let ctx = null;

/**
 * Pinta un trazo SVG en un lienzo de `size × size` y devuelve su máscara.
 * @param {string} d
 * @param {number} [size]
 * @returns {Uint8Array}
 */
export function rasterizePath(d, size = SDF_CELL) {
  if (!canvas) {
    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d', { willReadFrequently: true });
  }
  if (!ctx) throw new Error('No se pudo crear el lienzo 2D del SDF');
  if (canvas.width !== size || canvas.height !== size) {
    canvas.width = size;
    canvas.height = size;
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  const scale = (size * 0.8) / 24;
  ctx.scale(scale, scale);
  ctx.translate(-12, -12);
  ctx.fillStyle = '#fff';
  ctx.fill(new Path2D(d), 'evenodd');
  ctx.restore();
  const px = ctx.getImageData(0, 0, size, size).data;
  const mask = new Uint8Array(size * size);
  for (let i = 0; i < mask.length; i++) mask[i] = px[i * 4] > 127 ? 1 : 0;
  return mask;
}

/**
 * Calcula un logo por turno libre y avisa de cada celda. Devuelve cómo cancelar.
 * @param {readonly string[]} shapes
 * @param {{ immediate?: boolean, onCell?: (index: number, data: Uint8Array) => void, onDone?: () => void }} [options]
 * @returns {() => void}
 */
export function scheduleSdfAtlas(shapes, { immediate = false, onCell, onDone } = {}) {
  let index = 0;
  let cancelled = false;
  /** @type {number} */ let handle = 0;
  const useIdle = !immediate && typeof requestIdleCallback === 'function';
  /** @param {() => void} fn @returns {number} */
  const schedule = (fn) => (useIdle ? requestIdleCallback(fn, { timeout: 200 }) : setTimeout(fn, 0));
  /** @param {number} id */
  const cancel = (id) => {
    if (useIdle && typeof cancelIdleCallback === 'function') cancelIdleCallback(id);
    else clearTimeout(id);
  };
  function step() {
    if (cancelled) return;
    if (index >= shapes.length) {
      onDone?.();
      return;
    }
    const i = index++;
    const mask = rasterizePath(shapes[i], SDF_CELL);
    if (cancelled) return;
    onCell?.(i, maskToSdf(mask, SDF_CELL, SDF_SPREAD));
    handle = schedule(step);
  }
  handle = schedule(step);
  return () => {
    cancelled = true;
    if (handle) cancel(handle);
  };
}
