/**
 * Sigue el puntero o el dedo sin bloquear el scroll y suaviza su efecto.
 * @returns {{
 *   parallax: [number, number],
 *   touch: [number, number],
 *   readonly push: number,
 *   update: (dt: number, now: number, time: number) => void,
 *   reset: () => void,
 *   destroy: () => void,
 * }}
 */
export function createPointer() {
  const IDLE = 1500;
  /** @type {[number, number]} */
  const parallax = [0, 0];
  /** @type {[number, number]} */
  const touch = [9, 9];
  /** @type {[number, number]} */
  const want = [0, 0];
  let push = 0;
  let held = false;
  let hover = false; // ratón encima sin pulsar
  let last = 0;

  /** @param {PointerEvent} event */
  function track(event) {
    touch[0] = (event.clientX / window.innerWidth) * 2 - 1;
    touch[1] = 1 - (event.clientY / window.innerHeight) * 2;
    want[0] = touch[0];
    want[1] = touch[1];
    held = true;
    hover = event.pointerType === 'mouse' && event.buttons === 0;
    last = performance.now();
  }

  function release() {
    held = false;
    last = performance.now();
  }

  window.addEventListener('pointermove', track, { passive: true });
  window.addEventListener('pointerdown', track, { passive: true });
  window.addEventListener('blur', release);
  const doc = document.documentElement;
  doc.addEventListener('pointerup', release, { passive: true });
  doc.addEventListener('pointercancel', release, { passive: true });
  doc.addEventListener('pointerleave', release, { passive: true });

  /**
   * @param {number} dt  segundos desde el fotograma anterior
   * @param {number} now instante actual en ms
   * @param {number} time segundos acumulados de la escena
   */
  function update(dt, now, time) {
    // La página ocupa toda la ventana: un ratón quieto no saldría nunca; se suelta solo.
    if (held && hover && now - last > IDLE) held = false;
    if (!held && now - last > IDLE) {
      want[0] = Math.sin(time * 0.23) * 0.35;
      want[1] = Math.sin(time * 0.17) * 0.25;
    }
    const easeParallax = 1 - Math.exp(-dt * 2.5);
    parallax[0] += (want[0] - parallax[0]) * easeParallax;
    parallax[1] += (want[1] - parallax[1]) * easeParallax;
    const easePush = 1 - Math.exp(-dt * 7.6);
    push += ((held ? 1 : 0) - push) * easePush;
  }

  function reset() {
    held = false;
    last = 0;
    push = 0;
    want[0] = 0;
    want[1] = 0;
    parallax[0] = 0;
    parallax[1] = 0;
    touch[0] = 9;
    touch[1] = 9;
  }

  function destroy() {
    window.removeEventListener('pointermove', track);
    window.removeEventListener('pointerdown', track);
    window.removeEventListener('blur', release);
    doc.removeEventListener('pointerup', release);
    doc.removeEventListener('pointercancel', release);
    doc.removeEventListener('pointerleave', release);
  }

  return {
    parallax,
    touch,
    get push() {
      return push;
    },
    update,
    reset,
    destroy,
  };
}
