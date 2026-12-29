/**
 * Pastilla de depuración para ?debug=1. Mide FPS en ventanas de 500 ms.
 * @returns {{ tick: (now: number, count: number) => void, status: (text: string) => void }}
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

  const paint = (/** @type {number} */ fps) => {
    el.textContent = mode === 'fps' ? `${fps} fps · ${points} pts` : mode;
  };

  return {
    tick(now, count) {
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
    status(text) {
      if (!text) {
        mode = 'fps';
        start = 0;
        frames = 0;
        el.textContent = '';
        return;
      }
      mode = text;
      el.textContent = text;
    },
  };
}
