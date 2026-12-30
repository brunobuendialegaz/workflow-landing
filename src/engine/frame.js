export const MAX_POINTS = 14000;
export const MOBILE_POINTS = 5000;

/** @typedef {{ x: number, y: number, width: number, height: number }} Box */
/** @typedef {{ width: number, height: number }} ViewSize */
/**
 * @typedef {object} Frame
 * @property {[number, number]} offset
 * @property {[number, number]} scale
 * @property {number} pointSize
 * @property {number} count
 */

/**
 * Pantalla pequeña (móvil vertical u horizontal, o apaisado bajo): menos puntos.
 * @param {ViewSize} view
 * @returns {boolean}
 */
export function isSmallView(view) {
  return view.width < 768 || view.height < 500;
}

/**
 * Encuadre de la figura a partir de su caja en pantalla y del tamaño CSS del lienzo.
 * Con `anchor` ([u, v] del sol), centra la composición en ese punto y la encaja alrededor.
 * @param {Box} box
 * @param {ViewSize} view
 * @param {[number, number] | null} [anchor]
 * @returns {Frame}
 */
export function frame(box, view, anchor = null) {
  let cx = box.x + box.width / 2;
  let cy = box.y + box.height / 2;
  let unit;
  if (anchor) {
    cx = anchor[0] * view.width;
    cy = (1 - anchor[1]) * view.height;
    const availX = Math.max(0, Math.min(cx - box.x, box.x + box.width - cx) - 8);
    const availY = Math.max(0, Math.min(cy - box.y, box.y + box.height - cy) - 8);
    unit = Math.min(availX / 1.08, availY / 0.92, 340);
  } else {
    unit = Math.min(box.width / 1.9, box.height / 1.6, 420);
  }
  /** @type {[number, number]} */
  const offset = [(cx / view.width) * 2 - 1, 1 - (cy / view.height) * 2];
  /** @type {[number, number]} */
  const scale = [(unit * 2) / view.width, (unit * 2) / view.height];
  const pointSize = Math.min(3, Math.max(2, unit / 160));
  const count = isSmallView(view) ? MOBILE_POINTS : MAX_POINTS;
  return { offset, scale, pointSize, count };
}

/**
 * Posición en px del rótulo «Coordina», bajo Claude Code.
 * @param {Frame} fitted
 * @param {ViewSize} view
 * @param {boolean} reduced
 * @returns {{ x: number, y: number }}
 */
export function captionPosition(fitted, view, reduced) {
  const qx = reduced ? 0 : -0.72;
  const qy = reduced ? -0.44 : -0.76;
  const xNdc = fitted.offset[0] + qx * fitted.scale[0];
  const yNdc = fitted.offset[1] + qy * fitted.scale[1];
  return { x: ((xNdc + 1) * view.width) / 2, y: ((1 - yNdc) * view.height) / 2 };
}

/**
 * Mezcla dos encajes; el número de puntos sale del primero.
 * @param {Frame} a
 * @param {Frame} b
 * @param {number} t
 * @returns {Frame}
 */
export function mixFrame(a, b, t) {
  return {
    offset: [a.offset[0] + (b.offset[0] - a.offset[0]) * t, a.offset[1] + (b.offset[1] - a.offset[1]) * t],
    scale: [a.scale[0] + (b.scale[0] - a.scale[0]) * t, a.scale[1] + (b.scale[1] - a.scale[1]) * t],
    pointSize: a.pointSize + (b.pointSize - a.pointSize) * t,
    count: a.count,
  };
}
