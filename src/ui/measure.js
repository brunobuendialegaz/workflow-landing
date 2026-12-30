import { frame } from '../engine/frame.js';
import { isNarrowLayout } from '../engine/sky-arc.js';

/** @typedef {import('../engine/frame.js').Frame} Frame */
/** @typedef {import('../engine/frame.js').ViewSize} ViewSize */

/**
 * Mide encajes, borde del texto y altura de la barra. Lee el DOM; no dibuja.
 * @param {readonly Element[]} sectionEls
 * @param {ViewSize} view
 * @returns {{ frames: Frame[], edges: number[], bar: number }}
 */
export function measureLayout(sectionEls, view) {
  /** @type {Frame[]} */
  const frames = [];
  const narrow = isNarrowLayout(view.width, view.height);
  const edges = [];
  for (const section of sectionEls) {
    const figure = section.querySelector('[data-figure]');
    if (!figure) throw new Error('Falta [data-figure] en la sección.');
    const text = section.querySelector('.scene-text');
    if (!text) throw new Error('Falta .scene-text en la sección.');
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
    const textRect = text.getBoundingClientRect();
    const raw = narrow ? 1 - textRect.top / view.height : textRect.right / view.width;
    edges.push(Math.min(1, Math.max(0, raw)));
  }
  const index = document.querySelector('[data-scene-index]');
  const barHeight = index ? index.getBoundingClientRect().height : 0;
  return { frames, edges, bar: Math.min(1, barHeight / view.height) };
}
