/**
 * Arco del sol a lo largo del día (puro). Coordenadas u, v en 0..1; v = 0 abajo.
 */

/**
 * Misma regla que las dos columnas de `scenes.css`: estrecho si cabe en una.
 * @param {number} w
 * @param {number} h
 * @returns {boolean}
 */
export function isNarrowLayout(w, h) {
  return w < 640 || w < h;
}

/**
 * Posición del sol para un avance x del día.
 * @param {number} x
 * @param {boolean} narrow
 * @returns {[number, number]}
 */
export function sunAt(x, narrow) {
  if (!narrow) return [x, 0.68 - 1.7 * (x - 0.58) ** 2];
  const t = Math.min(1, Math.max(0, x));
  const s = Math.sin(Math.PI * t);
  const u = x - 0.19 * s * (0.4 + 0.6 * s);
  return [u, 0.76 - 2 * (u - 0.52) ** 2];
}
