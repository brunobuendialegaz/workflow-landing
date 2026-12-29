/**
 * Pastilla de depuración para ?debug=1. Mide FPS en ventanas de 500 ms.
 * @returns {{
 *   tick: (now: number, count: number, form: number, swirl?: number) => void,
 *   status: (text: string, form?: number, swirl?: number) => void,
 * }}
 */
export function createHud() {
  const el = document.createElement('div');
  el.className = 'debug-hud';
  el.setAttribute('aria-hidden', 'true');
  document.body.append(el);

  let mode = 'fps';
  let start = 0;
  let frames = 0;
  let points = 0;
  /** @type {number | null} Sin motor no hay forma que enseñar. */
  let form = null;
  let swirl = 0;

  const paint = (/** @type {number} */ fps) => {
    const base = mode === 'fps' ? `${fps} fps · ${points} pts` : mode;
    el.textContent =
      form === null ? base : `${base} · forma ${form.toFixed(2)} · remolino ${swirl.toFixed(2)}`;
  };

  return {
    tick(now, count, value, spread = 0) {
      form = value;
      swirl = spread;
      if (mode !== 'fps') return;
      points = count;
      // Un hueco largo es una pausa (pestaña oculta): se empieza a medir de nuevo.
      if (start === 0 || now - start > 2000) {
        start = now;
        frames = 0;
        paint(0);
        return;
      }
      frames += 1;
      const elapsed = now - start;
      if (elapsed >= 500) {
        paint(Math.round((frames * 1000) / elapsed));
        start = now;
        frames = 0;
      }
    },
    status(text, value, spread = 0) {
      if (text) {
        form = value ?? null;
        swirl = spread;
      }
      if (!text) {
        mode = 'fps';
        start = 0;
        frames = 0;
        el.textContent = '';
        return;
      }
      mode = text;
      paint(0);
    },
  };
}
