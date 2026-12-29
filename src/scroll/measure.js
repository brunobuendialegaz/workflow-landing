import { frame } from '../engine/frame.js';

/** @typedef {import('./progress.js').Section} Section */
/** @typedef {import('../engine/frame.js').Frame} Frame */
/** @typedef {import('../engine/frame.js').ViewSize} ViewSize */

/**
 * Mide las secciones y el encaje de cada figura. Lee el DOM; no dibuja.
 * @param {readonly Element[]} sectionEls
 * @param {readonly number[]} poseCounts
 * @param {ViewSize} view
 * @returns {{ sections: Section[], frames: Frame[] }}
 */
export function measureLayout(sectionEls, poseCounts, view) {
  /** @type {Section[]} */
  const sections = [];
  /** @type {Frame[]} */
  const frames = [];

  for (let i = 0; i < sectionEls.length; i++) {
    const section = sectionEls[i];
    const rect = section.getBoundingClientRect();
    sections.push({
      top: rect.top + window.scrollY,
      height: rect.height,
      poseCount: poseCounts[i],
    });

    const figure = section.querySelector('[data-figure]');
    if (!figure) throw new Error('Falta [data-figure] en la sección.');
    const figRect = figure.getBoundingClientRect();
    // El lienzo es fijo: la caja se mide relativa a su sección, no al documento.
    const box = {
      x: figRect.left,
      y: figRect.top - rect.top,
      width: figRect.width,
      height: Math.min(figRect.height, view.height),
    };
    frames.push(frame(box, view));
  }

  return { sections, frames };
}
