/**
 * @typedef {object} SkySlot
 * @property {number} x
 * @property {number} y
 * @property {number} width
 * @property {number} height
 * @property {number} align 0 = arriba/izquierda, 0.5 = centrado
 */

// Alcance dibujado de la figura, en unidades de frame.scale: medido con la perspectiva
// y el vaivén de cloud.vert.glsl (núcleo en z = 0 y halo con algo de fondo).
export const FIGURE_REACH_X = 0.7;
export const FIGURE_REACH_Y = 0.62;

/**
 * Caja libre de la pantalla para un dibujo del cielo, sin pisar figura, texto, marca ni barra.
 * Puro: no lee el DOM.
 * @param {object} input
 * @param {{ x: number, y: number, width: number, height: number }} input.figureBox
 * @param {import('./frame.js').Frame} input.figureFrame
 * @param {{ width: number, height: number }} input.view
 * @param {boolean} input.narrow
 * @param {{ left: number, top: number, bottom: number }} input.brand
 * @param {number} input.barTop
 * @param {boolean} input.scrollable
 * @returns {SkySlot | null}
 */
export function skySlot({ figureBox, figureFrame, view, narrow, brand, barTop, scrollable }) {
  const cx = ((figureFrame.offset[0] + 1) / 2) * view.width;
  const cy = ((1 - figureFrame.offset[1]) / 2) * view.height;
  const halfW = (FIGURE_REACH_X * figureFrame.scale[0] * view.width) / 2;
  const halfH = (FIGURE_REACH_Y * figureFrame.scale[1] * view.height) / 2;
  const drawnRight = cx + halfW;
  const drawnTop = cy - halfH;
  /** @type {SkySlot} */
  let slot;
  if (!narrow) {
    const left = drawnRight + 14;
    const right = view.width - 8;
    const top = brand.bottom + 8;
    const bottom = barTop - 12;
    slot = { x: left, y: top, width: right - left, height: bottom - top, align: 0.5 };
  } else {
    if (scrollable) return null;
    const left = figureBox.x;
    const right = brand.left - 8;
    const top = brand.top + 4;
    const bottom = drawnTop - 4;
    slot = { x: left, y: top, width: right - left, height: bottom - top, align: 0 };
  }
  if (slot.width <= 0 || slot.height <= 0) return null;
  return slot;
}
