import { visibleScene } from './scenes-view.js';

/**
 * Barra inferior con las franjas del día y la marca que sigue a la escena activa.
 * @param {HTMLElement} navEl
 * @param {readonly HTMLElement[]} sectionEls
 * @param {(id: string) => void} onSelect
 */
export function createSceneIndex(navEl, sectionEls, onSelect) {
  const trackNode = navEl.querySelector('[data-index-track]');
  if (!(trackNode instanceof HTMLElement)) throw new Error('Falta [data-index-track] en el índice.');
  const track = /** @type {HTMLElement} */ (trackNode);
  /** @type {Map<string, HTMLElement>} */
  const items = new Map();
  for (const li of track.querySelectorAll('[data-slot]')) {
    if (li instanceof HTMLElement && li.dataset.slot) items.set(li.dataset.slot, li);
  }
  let currentId = '';
  let ready = false;
  let raf = 0;

  /** @param {string} id */
  function place(id) {
    const item = items.get(id);
    if (!item) return;
    track.style.setProperty('--mark-x', `${item.offsetLeft}px`);
    track.style.setProperty('--mark-y', `${item.offsetTop}px`);
    track.style.setProperty('--mark-w', `${item.offsetWidth}px`);
    track.style.setProperty('--mark-h', `${item.offsetHeight}px`);
  }

  /** @param {string} id */
  function select(id) {
    if (!items.has(id)) return;
    currentId = id;
    for (const [slot, item] of items) {
      const link = item.querySelector('.index-link');
      if (!link) continue;
      if (slot === id) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
    place(id);
    const section = sectionEls.find((el) => el.dataset.scene === id);
    const accent = section?.style.getPropertyValue('--sky-accent').trim();
    if (accent) navEl.style.setProperty('--sky-accent', accent);
    else navEl.style.removeProperty('--sky-accent');
    if (!ready) {
      ready = true;
      navEl.dataset.ready = '';
      raf = requestAnimationFrame(() => {
        raf = 0;
        navEl.dataset.animated = '';
      });
    }
  }

  function onScroll() {
    if (document.documentElement.classList.contains('is-stepped')) return;
    const index = visibleScene(sectionEls, window.innerHeight);
    const id = sectionEls[index]?.dataset.scene;
    if (id && id !== currentId) select(id);
  }

  /** @param {MouseEvent} event */
  function onClick(event) {
    if (!document.documentElement.classList.contains('is-stepped')) return;
    const target = event.target instanceof Element ? event.target.closest('.index-link') : null;
    if (!target) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const slotEl = target.closest('[data-slot]');
    const id = slotEl instanceof HTMLElement ? slotEl.dataset.slot : undefined;
    if (!id) return;
    event.preventDefault();
    onSelect(id);
  }

  const observer = new ResizeObserver(() => {
    if (currentId) place(currentId);
  });
  observer.observe(track);
  navEl.addEventListener('click', onClick);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  return {
    select,
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      observer.disconnect();
      navEl.removeEventListener('click', onClick);
      window.removeEventListener('scroll', onScroll);
    },
  };
}
