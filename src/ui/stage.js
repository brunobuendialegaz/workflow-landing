/**
 * Lee stage, secciones y figuras del HTML y comprueba que cuadran.
 * @param {number} sceneCount
 * @returns {{ stage: Element, sectionEls: HTMLElement[], figureEls: Element[] } | null}
 */
export function readStage(sceneCount) {
  const stage = document.querySelector('[data-stage]');
  const sectionEls = [...document.querySelectorAll('[data-scene]')].filter((el) => el instanceof HTMLElement);
  /** @type {Element[]} */
  const figureEls = [];
  for (const section of sectionEls) {
    const figure = section.querySelector('[data-figure]');
    if (figure) figureEls.push(figure);
  }
  if (!stage || sectionEls.length !== sceneCount || figureEls.length !== sectionEls.length) return null;
  return { stage, sectionEls, figureEls };
}
