// Pasos resaltados y botón de pausa: sirve para cualquier escena.

/**
 * Sincroniza `[data-cycle-steps]` y `[data-cycle-pause]` de cada sección.
 * La pausa sobrevive a los cambios de escena (y a un cambio en caliente de
 * movimiento reducido); solo se quita al pulsar otra vez o al destruir.
 * El paso activo se guarda aquí; el bucle avisa en cada fotograma mientras hay pasos.
 * @param {readonly HTMLElement[]} sectionEls
 */
export function createControls(sectionEls) {
  /** @type {{ index: number, list: HTMLElement, items: HTMLElement[] }[]} */
  const lists = [];
  /** @type {HTMLElement[]} */
  const buttons = [];
  sectionEls.forEach((section, index) => {
    const list = section.querySelector('[data-cycle-steps]');
    if (list instanceof HTMLElement) {
      const items = [...list.children].filter((el) => el instanceof HTMLElement);
      lists.push({ index, list, items });
    }
    for (const button of section.querySelectorAll('[data-cycle-pause]')) {
      if (button instanceof HTMLElement) buttons.push(button);
    }
  });

  let paused = false;
  // Último paso pintado: el bucle avisa en cada fotograma y casi nunca cambia.
  let lastIndex = -1;
  let lastStep = -1;
  let lastRest = false;
  let lastHint = 0;

  /** @param {boolean} next */
  function setPressed(next) {
    paused = next;
    for (const button of buttons) button.setAttribute('aria-pressed', next ? 'true' : 'false');
  }

  function onPause() {
    setPressed(!paused);
  }

  for (const button of buttons) {
    button.setAttribute('aria-pressed', 'false');
    button.addEventListener('click', onPause);
  }

  function clearMarks() {
    for (const entry of lists) {
      entry.list.removeAttribute('data-cycle-rest');
      for (const item of entry.items) item.removeAttribute('data-active');
    }
  }

  function clear() {
    lastIndex = -1;
    lastStep = -1;
    lastRest = false;
    lastHint = 0;
    clearMarks();
  }

  return {
    /** @param {number} index @param {number} step @param {boolean} rest @param {number} [hintStep] */
    setCycle(index, step, rest, hintStep = 0) {
      if (index === lastIndex && step === lastStep && rest === lastRest && hintStep === lastHint) return;
      lastIndex = index;
      lastStep = step;
      lastRest = rest;
      lastHint = hintStep;
      clearMarks();
      const entry = lists.find((candidate) => candidate.index === index);
      if (!entry) return;
      if (rest) {
        entry.list.setAttribute('data-cycle-rest', '');
        const item = entry.items[Math.min(hintStep, entry.items.length - 1)];
        if (item) item.setAttribute('data-active', 'true');
      } else if (step >= 0 && step < entry.items.length) {
        entry.items[step].setAttribute('data-active', 'true');
      }
    },

    isPaused() {
      return paused;
    },

    clear,

    destroy() {
      clear();
      setPressed(false);
      for (const button of buttons) button.removeEventListener('click', onPause);
    },
  };
}
