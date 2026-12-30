import { frame } from '../engine/frame.js';
import { isNarrowLayout, sunAt } from '../engine/sky-arc.js';
import { skySlot } from '../engine/sky-slot.js';

/** @typedef {import('../engine/frame.js').Frame} Frame */
/** @typedef {import('../engine/frame.js').ViewSize} ViewSize */
/** @typedef {import('../engine/sky-slot.js').SkySlot} SkySlot */

/**
 * Mide encajes, borde del texto, altura de la barra y cajas libres del cielo. Lee el DOM; no dibuja.
 * @param {readonly Element[]} sectionEls
 * @param {ViewSize} view
 * @param {readonly (number | null | undefined)[]} [sunAnchors]  Avance del sol de cada escena (si usa nubes)
 * @returns {{ frames: Frame[], edges: number[], bar: number, skySlots: (SkySlot | null)[] }}
 */
export function measureLayout(sectionEls, view, sunAnchors = []) {
  /** @type {Frame[]} */
  const frames = [];
  const narrow = isNarrowLayout(view.width, view.height);
  /** @type {number[]} */ const edges = [];
  /** @type {(SkySlot | null)[]} */
  const skySlots = [];
  const brandEl = document.querySelector('.brand');
  const brandRect = brandEl?.getBoundingClientRect();
  const brand = brandRect
    ? { left: brandRect.left, top: brandRect.top + window.scrollY, bottom: brandRect.bottom + window.scrollY }
    : { left: view.width - 8, top: 0, bottom: 48 };
  const index = document.querySelector('[data-scene-index]');
  const indexRect = index ? index.getBoundingClientRect() : null;
  const barHeight = indexRect ? indexRect.height : 0;
  const barTop = indexRect ? indexRect.top : view.height;
  sectionEls.forEach((section, i) => {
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
    const anchor = sunAnchors[i] == null ? null : sunAt(sunAnchors[i], narrow);
    const fitted = frame(box, view, anchor);
    frames.push(fitted);
    const scrollable = section.scrollHeight > section.clientHeight + 2 || rect.height > view.height + 2;
    skySlots.push(
      skySlot({ figureBox: box, figureFrame: fitted, view, narrow, brand, barTop, scrollable })
    );
    const textRect = text.getBoundingClientRect();
    const raw = narrow ? 1 - textRect.top / view.height : textRect.right / view.width;
    edges.push(Math.min(1, Math.max(0, raw)));
  });
  return { frames, edges, bar: Math.min(1, barHeight / view.height), skySlots };
}
