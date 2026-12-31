// Máquina pura del ciclo de una escena: sin DOM ni reloj.

// Segundos que tarda una forma en convertirse en la siguiente (menos si el paso es muy corto).
const MORPH = 1.4;

/** @param {number} a @param {number} b @param {number} x @returns {number} */
function smoothstep(a, b, x) {
  if (a === b) return x < a ? 0 : 1;
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

/** @param {number} v @returns {number} */
const sane = (v) => Math.max(0.05, Number(v) || 0.05);

/**
 * Estado del ciclo en un instante (recoger, fundir, pasos y separar).
 * @param {number} time
 * @param {{ ids: readonly string[], gatherDuration: number, mergeDuration: number, stepDurations: readonly number[], splitDuration: number }} config
 * @param {boolean} reduced
 * @returns {import('../scenes/index.js').CycleState}
 */
export function cycleState(time, config, reduced) {
  if (reduced) {
    return {
      step: -1, rest: true, hintStep: 0, phase: 'gather', merge: 0, solo: 0,
      shapeA: 0, shapeB: 0, shapeMix: 1, activeCorner: -1, activeGain: 0, reduced: true,
    };
  }
  const count = Math.max(1, config.ids.length);
  const gather = sane(config.gatherDuration);
  const mergeDur = sane(config.mergeDuration);
  const steps = Array.from({ length: count }, (_, i) =>
    sane(config.stepDurations[Math.min(i, config.stepDurations.length - 1)]));
  const split = sane(config.splitDuration);
  const stepTotal = steps.reduce((a, b) => a + b, 0);
  const total = gather + mergeDur + stepTotal + split;
  const t = ((time % total) + total) % total;
  const base = {
    step: -1, rest: true, hintStep: 0, phase: /** @type {'gather' | 'merge' | 'step' | 'split'} */ ('gather'),
    merge: 0, solo: 0, shapeA: 0, shapeB: 0, shapeMix: 1,
    activeCorner: -1, activeGain: 0, reduced: false,
  };

  if (t < gather) {
    const seg = gather / count;
    const idx = Math.min(count - 1, Math.floor(t / seg));
    const frac = t / seg - idx;
    return {
      ...base, step: idx, rest: false, hintStep: idx, phase: 'gather',
      activeCorner: idx, activeGain: Math.sin(Math.PI * frac),
    };
  }
  let u = t - gather;
  if (u < mergeDur) {
    return { ...base, phase: 'merge', merge: smoothstep(0, mergeDur * 0.8, u), hintStep: 0 };
  }
  u -= mergeDur;
  if (u < stepTotal) {
    let i = 0;
    while (i < count - 1 && u >= steps[i]) u -= steps[i++];
    const solo = i === 0 ? smoothstep(0, Math.min(MORPH, steps[0] * 0.45), u) : 1;
    const morph = Math.min(MORPH, steps[i] * 0.45);
    return {
      ...base, step: i, rest: false, hintStep: i, phase: 'step', merge: 1, solo,
      shapeA: i === 0 ? 0 : i - 1, shapeB: i,
      shapeMix: i === 0 ? 1 : smoothstep(0, morph, u),
    };
  }
  u -= stepTotal;
  const hold = split * (0.65 / 2.1);
  return {
    ...base, phase: 'split', hintStep: count - 1,
    merge: 1 - smoothstep(hold, split, u),
    solo: 1 - smoothstep(0, split * (0.75 / 2.1), u),
    shapeA: count - 1, shapeB: count - 1, shapeMix: 1,
  };
}

/**
 * Transición de las nubes de mediodía: cuánto se ven, el destello del sol y el absorbido.
 * @param {{ fromHas: boolean, toHas: boolean, busy: boolean, progress: number, assembly: number, motion: number, ready: boolean, startAlpha: number }} input
 * @returns {{ formsAlpha: number, sunBoost: number, absorb: [number, number], showCloud: boolean }}
 */
export function cloudTransition({ fromHas, toHas, busy, progress, assembly, motion, ready, startAlpha }) {
  if (!fromHas && !toHas) {
    return { formsAlpha: 0, sunBoost: 0, absorb: [0, 0], showCloud: true };
  }
  let out;
  if (busy && fromHas && !toHas) {
    out = {
      formsAlpha: startAlpha * (1 - smoothstep(0, 0.42, progress)),
      sunBoost: Math.exp(-(((progress - 0.18) / 0.14) ** 2)) * 0.65,
      absorb: /** @type {[number, number]} */ ([1, 0]),
      showCloud: true,
    };
  } else if (busy && !fromHas && toHas) {
    out = {
      formsAlpha: smoothstep(0.62, 1.0, progress),
      sunBoost: Math.exp(-(((progress - 0.72) / 0.14) ** 2)) * 0.85,
      absorb: /** @type {[number, number]} */ ([0, 1]),
      showCloud: true,
    };
  } else {
    out = {
      formsAlpha: motion === 0 ? 1 : smoothstep(0.45, 0.95, assembly),
      sunBoost: motion === 0 ? 0 : Math.exp(-(((assembly - 0.45) / 0.16) ** 2)) * 0.75,
      absorb: /** @type {[number, number]} */ ([0, 1]),
      showCloud: motion > 0 && assembly < 1,
    };
  }
  if (!ready) out.formsAlpha = 0;
  return out;
}
