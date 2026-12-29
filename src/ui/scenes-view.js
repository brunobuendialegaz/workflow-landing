/**
 * @param {readonly string[]} ids
 * @param {string} hash
 * @returns {number}
 */
export function sceneFromHash(ids, hash) {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    // Un hash mal formado se queda tal cual y cae a la escena 0.
  }
  const index = ids.indexOf(id);
  return index < 0 ? 0 : index;
}

/**
 * Índice de la sección más centrada en la ventana.
 * @param {readonly HTMLElement[]} sectionEls
 * @param {number} viewHeight
 * @returns {number}
 */
export function visibleScene(sectionEls, viewHeight) {
  if (!sectionEls.length) return 0;
  const center = viewHeight / 2;
  let nearest = 0;
  let nearestDist = Infinity;
  for (let i = 0; i < sectionEls.length; i++) {
    const rect = sectionEls[i].getBoundingClientRect();
    if (rect.top <= center && rect.bottom > center) return i;
    const dist = Math.abs((rect.top + rect.bottom) / 2 - center);
    if (dist < nearestDist) {
      nearestDist = dist;
      nearest = i;
    }
  }
  return nearest;
}

/**
 * Gestiona qué texto se ve en modo pasos y el scroll normal fuera de él.
 * @param {readonly HTMLElement[]} sectionEls
 * @param {readonly string[]} sceneIds
 */
export function createSceneView(sectionEls, sceneIds) {
  const root = document.documentElement;
  let activeIndex = 0;
  let lastShown = -1;

  /** @param {HTMLElement} el */
  function clearStyles(el) {
    el.style.opacity = '';
    el.style.pointerEvents = '';
    el.inert = false;
  }

  return {
    /** @param {boolean} stepped */
    setStepped(stepped) {
      root.classList.toggle('is-stepped', stepped);
      for (const el of sectionEls) clearStyles(el);
      lastShown = -1;
      if (!stepped) activeIndex = 0;
    },

    /** @param {number} textScene @param {number} textOpacity */
    show(textScene, textOpacity) {
      const index = Math.max(0, Math.min(sectionEls.length - 1, textScene));
      for (let i = 0; i < sectionEls.length; i++) {
        const el = sectionEls[i];
        if (i === index) {
          el.style.opacity = String(textOpacity);
          el.style.pointerEvents = '';
        } else {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
        }
        el.inert = i !== index || textOpacity < 1;
      }
      if (index !== lastShown) {
        sectionEls[index].scrollTop = 0;
        lastShown = index;
      }
      activeIndex = index;
    },

    active() {
      return activeIndex;
    },

    updateScrollable() {
      for (const el of sectionEls) {
        el.toggleAttribute('data-scrollable', el.scrollHeight > el.clientHeight + 2);
      }
    },

    /** @param {number} viewHeight */
    visible(viewHeight) {
      return visibleScene(sectionEls, viewHeight);
    },

    /** @param {number} index */
    scrollToScene(index) {
      const max = Math.min(sectionEls.length, sceneIds.length) - 1;
      const el = sectionEls[Math.max(0, Math.min(max, index))];
      if (!el) return;
      if (root.classList.contains('is-stepped')) {
        el.scrollTop = 0;
        window.scrollTo(0, 0);
      } else {
        window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY);
      }
    },

    destroy() {
      for (const el of sectionEls) clearStyles(el);
    },
  };
}
