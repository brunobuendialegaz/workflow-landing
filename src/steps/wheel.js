// Umbrales de la rueda/panel táctil: una muesca o un gesto corto = un paso.
const SILENCE_MS = 200;
const NOTCH_MS = 80;
const NOTCH_DELTA = 50;
const REVERSE_DELTA = 30;
const STEP_DELTA = 30;

/**
 * Filtro de rueda por tiempo: separa un gesto intencional de su inercia.
 * @returns {{
 *   feed: (dy: number, now: number, busy: boolean) => -1 | 0 | 1,
 *   block: (dy: number, now: number) => void,
 * }}
 */
export function createWheelGate() {
  /** @type {number | null} */
  let last = null;
  let prevGap = Infinity;
  let locked = false;
  let lockedSign = 0;
  let acc = 0;

  return {
    feed(dy, now, busy) {
      const gap = last === null ? Infinity : now - last;

      /** @param {-1 | 0 | 1} result @returns {-1 | 0 | 1} */
      function done(result) {
        prevGap = gap;
        last = now;
        return result;
      }

      if (gap > SILENCE_MS) {
        locked = false;
        acc = 0;
      }

      if (busy) {
        locked = true;
        if (dy !== 0) lockedSign = Math.sign(dy);
        acc = 0;
        return done(0);
      }

      if (locked) {
        const sign = Math.sign(dy);
        const consecutiveNotch = gap >= NOTCH_MS && prevGap >= NOTCH_MS && Math.abs(dy) >= NOTCH_DELTA;
        const reverse = lockedSign !== 0 && sign === -lockedSign && Math.abs(dy) >= REVERSE_DELTA;
        if (!consecutiveNotch && !reverse) return done(0);
        locked = false;
        lockedSign = 0;
      }

      if (dy === 0) return done(0);
      if (acc !== 0 && Math.sign(dy) !== Math.sign(acc)) acc = 0;
      acc += dy;
      if (Math.abs(acc) >= STEP_DELTA) {
        /** @type {-1 | 1} */
        const sign = acc > 0 ? 1 : -1;
        acc = 0;
        locked = true;
        lockedSign = sign;
        return done(sign);
      }
      return done(0);
    },

    /** El texto se desplaza por dentro: ese sentido no puede cambiar de escena. */
    block(dy, now) {
      prevGap = last === null ? Infinity : now - last;
      last = now;
      locked = true;
      lockedSign = Math.sign(dy);
      acc = 0;
    },
  };
}
