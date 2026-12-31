// Recortes de las nubes de mediodía según el texto, la barra y la sección.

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
