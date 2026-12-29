// Fases de una transición en segundos. Un gesto lanza la animación completa.
export const TIMING = { textOut: 0.3, morph: 2, textIn: 0.45 };
// Cuánto se alejan las partículas de su camino recto. 0 = van directas.
export const DRIFT_STRENGTH = 1;

const MORPH_START = TIMING.textOut * 0.5;
const MORPH_END = MORPH_START + TIMING.morph;
const TEXT_IN_START = Math.max(TIMING.textOut, MORPH_END - 0.3);
const TOTAL = Math.max(MORPH_END, TEXT_IN_START + TIMING.textIn);

/**
 * @typedef {object} Snapshot
 * @property {number} from
 * @property {number} to
 * @property {number} progress  Avance lineal de la figura; cada partícula lo suaviza a su ritmo
 * @property {number} mix       El mismo avance suavizado, para el encaje de la figura
 * @property {number} skyMix
 * @property {number} seed      Cambia en cada paso para que no se repita el dibujo
 * @property {number} textScene
 * @property {number} textOpacity
 * @property {boolean} busy
 */

/** @param {number} t @returns {number} */
function clamp01(t) {
  return Math.min(1, Math.max(0, t));
}

/** @param {number} a @param {number} b @param {number} x @returns {number} */
function smoothstep(a, b, x) {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
}

/**
 * Máquina de estados del paso entre escenas. Pura: sin DOM ni reloj.
 * @param {number} count
 * @param {number} [initial]
 */
export function createStepper(count, initial = 0) {
  const last = Math.max(0, count - 1);
  let current = Math.max(0, Math.min(last, Math.round(initial)));
  let from = current;
  let to = current;
  let seed = 0;
  let elapsed = 0;
  let busy = false;

  /** @param {number} target */
  function begin(target) {
    from = current;
    to = target;
    seed += 1;
    elapsed = 0;
    busy = true;
  }

  /** @returns {Snapshot} */
  function snapshot() {
    if (!busy) {
      return {
        from: current,
        to: current,
        progress: 0,
        mix: 0,
        skyMix: 0,
        seed,
        textScene: current,
        textOpacity: 1,
        busy: false,
      };
    }

    const textOut = 1 - smoothstep(0, TIMING.textOut, elapsed);
    const textIn = smoothstep(TEXT_IN_START, TOTAL, elapsed);
    const textScene = elapsed < TEXT_IN_START ? from : to;
    const textOpacity = elapsed < TEXT_IN_START ? textOut : textIn;
    const progress = clamp01((elapsed - MORPH_START) / TIMING.morph);

    return {
      from,
      to,
      progress,
      mix: smoothstep(0, 1, progress),
      skyMix: smoothstep(MORPH_START, MORPH_END, elapsed),
      seed,
      textScene,
      textOpacity,
      busy: true,
    };
  }

  return {
    /** @param {number} delta @returns {boolean} */
    step(delta) {
      if (busy || !Number.isInteger(delta)) return false;
      const target = current + delta;
      if (target < 0 || target > last || target === current) return false;
      begin(target);
      return true;
    },

    /** @param {number} index @returns {boolean} */
    goTo(index) {
      if (busy) return false;
      if (!Number.isInteger(index) || index < 0 || index > last || index === current) return false;
      begin(index);
      return true;
    },

    /** @param {number} index */
    jumpTo(index) {
      const target = Math.max(0, Math.min(last, Math.round(index)));
      current = target;
      from = target;
      to = target;
      elapsed = 0;
      busy = false;
    },

    /** @param {number} dt */
    advance(dt) {
      if (!busy) return;
      if (dt > 0) elapsed += dt;
      if (elapsed >= TOTAL) {
        current = to;
        from = current;
        to = current;
        elapsed = 0;
        busy = false;
      }
    },

    snapshot,
  };
}

export const DERIVED = { morphStart: MORPH_START, morphEnd: MORPH_END, textInStart: TEXT_IN_START, total: TOTAL };

/** @typedef {ReturnType<typeof createStepper>} Stepper */
