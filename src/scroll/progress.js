/** @typedef {{ top: number, height: number, poseCount: number }} Section */
/** @typedef {{ scene: number, poseA: number, poseB: number, mix: number }} Progress */

// Reposo en los extremos de cada tramo: da una pausa al llegar a una pose.
export const HOLD = 0.12;

/**
 * Suavizado 0..1 con reposo en ambos extremos del tramo.
 * @param {number} u @returns {number}
 */
function ease(u) {
  const t = Math.min(1, Math.max(0, (u - HOLD) / (1 - 2 * HOLD)));
  return t * t * (3 - 2 * t);
}

/**
 * Con poco movimiento no hay mezcla: se salta a la pose dominante.
 * @param {Progress} progress @returns {Progress}
 */
export function settle(progress) {
  const pose = progress.mix >= 0.5 ? progress.poseB : progress.poseA;
  return { scene: progress.scene, poseA: pose, poseB: pose, mix: 0 };
}

/**
 * Traduce la posición de scroll a las dos poses que se mezclan y cuánto.
 * @param {number} scrollY
 * @param {number} viewHeight
 * @param {readonly Section[]} sections
 * @returns {Progress}
 */
export function computeProgress(scrollY, viewHeight, sections) {
  if (sections.length === 0) return { scene: 0, poseA: 0, poseB: 0, mix: 0 };

  /** @type {{ start: number, end: number, from: number, to: number }[]} */
  const segments = [];
  /** @type {number[]} */
  const poseScene = [];
  let base = 0;
  // En móvil, al esconderse las barras el alto visible crece y el scroll máximo se queda
  // antes del top de la última sección: el tramo hacia ella tiene que acabar ahí.
  const final = sections[sections.length - 1];
  const maxScroll = final.top + final.height - viewHeight;

  for (let i = 0; i < sections.length; i++) {
    const section = sections[i];
    for (let p = 0; p < section.poseCount; p++) poseScene.push(i);
    const last = i === sections.length - 1;
    const nextTop = last ? section.top + section.height : sections[i + 1].top;
    const leave = last
      ? section.top + Math.max(0, section.height - viewHeight)
      : Math.max(section.top, nextTop - viewHeight);

    if (section.poseCount > 1) {
      const span = leave - section.top;
      for (let p = 0; p < section.poseCount - 1; p++) {
        segments.push({
          start: section.top + (span * p) / (section.poseCount - 1),
          end: section.top + (span * (p + 1)) / (section.poseCount - 1),
          from: base + p,
          to: base + p + 1,
        });
      }
    }

    if (!last) {
      segments.push({
        start: leave,
        end: i + 1 === sections.length - 1 ? Math.max(leave, Math.min(nextTop, maxScroll)) : nextTop,
        from: base + section.poseCount - 1,
        to: base + section.poseCount,
      });
    }

    base += section.poseCount;
  }

  let current = 0;
  for (const seg of segments) {
    if (scrollY >= seg.end) {
      current = seg.to;
      continue;
    }
    // scrollY > start y scrollY < end garantiza end > start: nunca se divide por cero.
    if (scrollY > seg.start) {
      const mix = ease((scrollY - seg.start) / (seg.end - seg.start));
      const scene = mix >= 0.5 ? poseScene[seg.to] : poseScene[seg.from];
      return { scene, poseA: seg.from, poseB: seg.to, mix };
    }
    break;
  }

  return { scene: poseScene[current] ?? 0, poseA: current, poseB: current, mix: 0 };
}
