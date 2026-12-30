// Recortes de las nubes de mediodía y visibilidad del rótulo según el texto que tapan.

/** @param {number} v @returns {number} */
const clamp01 = (v) => Math.min(1, Math.max(0, v));

/**
 * Bordes reales del texto y de la sección para recortar las nubes (lee el DOM).
 * @param {{ sectionEls: readonly HTMLElement[], sceneIndex: number, narrow: boolean, motion: number, stepped: boolean, edges: readonly number[], viewHeight: number }} input
 * @returns {{ clipEdge: number, clipTop: number }}
 */
export function cloudClip({ sectionEls, sceneIndex, narrow, motion, stepped, edges, viewHeight }) {
  const section = sectionEls[sceneIndex];
  let clipEdge = edges[sceneIndex] ?? 1;
  let clipTop = 1;
  if (narrow && motion === 0 && !stepped) {
    const rect = section?.querySelector('.scene-text')?.getBoundingClientRect();
    if (rect) clipEdge = clamp01(1 - rect.top / viewHeight);
  } else if (narrow && stepped && section?.hasAttribute('data-scrollable')) {
    clipEdge = clamp01((edges[sceneIndex] ?? 1) + section.scrollTop / viewHeight);
  }
  if (motion === 0 && !stepped) {
    const rect = section?.getBoundingClientRect();
    if (rect) clipTop = clamp01(1 - rect.top / viewHeight);
  }
  return { clipEdge, clipTop };
}

/**
 * ¿El rótulo del coordinador queda libre del texto de su sección o de la anterior?
 * @param {readonly HTMLElement[]} sectionEls
 * @param {number} cloudIndex
 * @returns {boolean}
 */
export function captionClear(sectionEls, cloudIndex) {
  const cap = sectionEls[cloudIndex]?.querySelector('[data-cloud-caption]')?.getBoundingClientRect();
  if (!cap) return true;
  return ![cloudIndex - 1, cloudIndex].some((i) => {
    const txt = sectionEls[i]?.querySelector('.scene-text')?.getBoundingClientRect();
    return Boolean(
      txt && txt.left < cap.right && txt.right > cap.left && txt.top < cap.bottom && txt.bottom > cap.top
    );
  });
}
