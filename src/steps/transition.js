/** @typedef {1 | -1} Dir */

// Fases de una transición en segundos. Un gesto lanza la animación completa.
export const TIMING = { textOut: 0.25, swirlOut: 0.55, swirlIn: 0.62, textIn: 0.35 };
export const SWIRL_STRENGTH = 1;

const OUT_START = 0.08;
const PEAK = OUT_START + TIMING.swirlOut;
const SETTLE = PEAK + TIMING.swirlIn;
const TEXT_IN_START = SETTLE - 0.1;
const TOTAL = TEXT_IN_START + TIMING.textIn;
const MIX_START = OUT_START + TIMING.swirlOut * 0.55;
const MIX_END = PEAK + TIMING.swirlIn * 0.5;

/**
 * @typedef {object} Snapshot
 * @property {number} from
 * @property {number} to
 * @property {Dir} dir
 * @property {number} mix
 * @property {number} skyMix
 * @property {number} spread
 * @property {number} turn
 * @property {number} textScene
 * @property {number} textOpacity
 * @property {boolean} busy
 */

/** @param {number} t @returns {number} */
function clamp01(t) {
  return Math.min(1, Math.max(0, t));
}

/** @param {number} t @returns {number} */
function easeOutCubic(t) {
  return 1 - (1 - t) ** 3;
}

/** @param {number} t @returns {number} */
function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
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
  /** @type {Dir} */
  let dir = 1;
  let elapsed = 0;
  let busy = false;

  /** @param {number} target @param {Dir} direction */
  function begin(target, direction) {
    from = current;
    to = target;
    dir = direction;
    elapsed = 0;
    busy = true;
  }

  /** @returns {Snapshot} */
  function snapshot() {
    if (!busy) {
      return {
        from: current,
        to: current,
        dir,
        mix: 0,
        skyMix: 0,
        spread: 0,
        turn: 0,
        textScene: current,
        textOpacity: 1,
        busy: false,
      };
    }

    const textOut = 1 - smoothstep(0, TIMING.textOut, elapsed);
    const textIn = smoothstep(TEXT_IN_START, TOTAL, elapsed);
    const textScene = elapsed < TEXT_IN_START ? from : to;
    const textOpacity = elapsed < TEXT_IN_START ? textOut : textIn;

    let spread = 0;
    if (elapsed >= OUT_START && elapsed < PEAK) {
      spread = easeOutCubic(clamp01((elapsed - OUT_START) / (PEAK - OUT_START)));
    } else if (elapsed >= PEAK && elapsed < SETTLE) {
      spread = 1 - easeInOutCubic(clamp01((elapsed - PEAK) / (SETTLE - PEAK)));
    }

    return {
      from,
      to,
      dir,
      mix: smoothstep(MIX_START, MIX_END, elapsed),
      skyMix: smoothstep(TIMING.textOut, SETTLE, elapsed),
      spread,
      turn: clamp01(elapsed / TOTAL),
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
      begin(target, target > current ? 1 : -1);
      return true;
    },

    /** @param {number} index @returns {boolean} */
    goTo(index) {
      if (busy) return false;
      if (!Number.isInteger(index) || index < 0 || index > last || index === current) return false;
      begin(index, index > current ? 1 : -1);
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

export const DERIVED = { outStart: OUT_START, peak: PEAK, settle: SETTLE, textInStart: TEXT_IN_START, total: TOTAL };

/** @typedef {ReturnType<typeof createStepper>} Stepper */
