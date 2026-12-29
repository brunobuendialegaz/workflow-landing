export const MAX_POINTS = 14000;

/** @typedef {{ x: number, y: number, width: number, height: number }} Box */
/** @typedef {{ width: number, height: number }} ViewSize */

/**
 * Encuadre de la figura a partir de su caja en pantalla y del tamaño CSS del lienzo.
 * @param {Box} box
 * @param {ViewSize} view
 * @returns {{ offset: [number, number], scale: [number, number], pointSize: number, count: number }}
 */
export function frame(box, view) {
  const unit = Math.min(box.width / 1.9, box.height / 1.6, 420);
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  /** @type {[number, number]} */
  const offset = [(cx / view.width) * 2 - 1, 1 - (cy / view.height) * 2];
  /** @type {[number, number]} */
  const scale = [(unit * 2) / view.width, (unit * 2) / view.height];
  const pointSize = Math.min(3, Math.max(2, unit / 160));
  const count = view.width < 768 ? 5000 : MAX_POINTS;
  return { offset, scale, pointSize, count };
}
