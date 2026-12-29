import { frame } from '../engine/frame.js';

/** @typedef {import('../engine/frame.js').Frame} Frame */
/** @typedef {import('../engine/frame.js').ViewSize} ViewSize */

/**
 * Mide el encaje de la figura de cada sección relativo a su caja. Lee el DOM; no dibuja.
 * @param {readonly Element[]} sectionEls
 * @param {ViewSize} view
 * @returns {Frame[]}
 */
export function measureFrames(sectionEls, view) {
  /** @type {Frame[]} */
  const frames = [];
  for (const section of sectionEls) {
    const figure = section.querySelector('[data-figure]');
    if (!figure) throw new Error('Falta [data-figure] en la sección.');
    const rect = section.getBoundingClientRect();
    const figRect = figure.getBoundingClientRect();
    const box = {
      x: figRect.left,
      // Con el texto desplazado por dentro, la figura se mide como si estuviera arriba del todo.
      y: figRect.top - rect.top + section.scrollTop,
      width: figRect.width,
      height: Math.min(figRect.height, view.height),
    };
    frames.push(frame(box, view));
  }
  return frames;
}
