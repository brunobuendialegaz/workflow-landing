import { createWheelGate } from '../steps/wheel.js';

/**
 * @typedef {object} InputOptions
 * @property {() => HTMLElement | undefined} getActiveSection
 * @property {() => boolean} isBusy
 * @property {number} count
 * @property {(dir: 1 | -1) => void} onStep
 * @property {(index: number) => void} onGoTo
 */

/** @param {Element | undefined} el @param {number} dir @returns {boolean} */
function canScroll(el, dir) {
  if (!(el instanceof HTMLElement)) return false;
  if (dir > 0) return el.scrollTop + el.clientHeight < el.scrollHeight - 1;
  if (dir < 0) return el.scrollTop > 1;
  return false;
}

function isZoomed() {
  return (window.visualViewport?.scale ?? 1) > 1.01;
}

/** @param {EventTarget | null} target @returns {boolean} */
function isField(target) {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('input,select,textarea,[contenteditable]'));
}

/** @param {EventTarget | null} target @returns {boolean} */
function isButton(target) {
  if (!(target instanceof Element)) return false;
  return Boolean(target.closest('button,summary,[role="button"]'));
}

/**
 * Rueda, dedo y teclado para avanzar una escena por gesto. Respeta el scroll interno del texto.
 * @param {InputOptions} options
 * @returns {{ setEnabled: (enabled: boolean) => void, destroy: () => void }}
 */
export function createInput({ getActiveSection, isBusy, count, onStep, onGoTo }) {
  const gate = createWheelGate();
  let enabled = false;
  let tracking = false;
  let internal = false;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let startScrollTop = 0;

  /** @param {WheelEvent} event */
  function onWheel(event) {
    if (isZoomed()) return;
    if (event.ctrlKey || event.metaKey) return;
    if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;

    let dy = event.deltaY;
    if (event.deltaMode === 1) dy *= 40;
    else if (event.deltaMode === 2) dy *= window.innerHeight;
    if (dy === 0) return;

    const busy = isBusy();
    if (!busy && canScroll(getActiveSection(), dy)) {
      gate.block(dy, event.timeStamp);
      return;
    }
    event.preventDefault();
    const result = gate.feed(dy, event.timeStamp, busy);
    if (result !== 0) onStep(result);
  }

  /** @param {TouchEvent} event */
  function onTouchStart(event) {
    if (isZoomed() || event.touches.length !== 1) {
      tracking = false;
      return;
    }
    const touch = event.touches[0];
    const section = getActiveSection();
    tracking = true;
    internal = false;
    startX = touch.clientX;
    startY = touch.clientY;
    startTime = event.timeStamp;
    startScrollTop = section instanceof HTMLElement ? section.scrollTop : 0;
  }

  /** @param {TouchEvent} event */
  function onTouchMove(event) {
    if (!tracking || isZoomed()) return;
    if (event.touches.length !== 1) {
      tracking = false;
      return;
    }
    if (internal) return;
    const touch = event.touches[0];
    const dir = startY - touch.clientY > 0 ? 1 : -1;
    if (Math.abs(touch.clientY - startY) > 4 && canScroll(getActiveSection(), dir)) internal = true;
  }

  /** @param {TouchEvent} event */
  function onTouchEnd(event) {
    if (!tracking) return;
    tracking = false;
    if (isZoomed() || internal) return;
    const section = getActiveSection();
    if (section instanceof HTMLElement && section.scrollTop !== startScrollTop) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - startX;
    const dy = startY - touch.clientY;
    const duration = event.timeStamp - startTime;
    if (Math.abs(dy) < 45 || Math.abs(dy) <= Math.abs(dx) * 1.2 || duration >= 600) return;
    const dir = dy > 0 ? 1 : -1;
    if (canScroll(section, dir)) return;
    onStep(dir);
  }

  function onTouchCancel() {
    tracking = false;
  }

  /** @param {KeyboardEvent} event */
  function onKeyDown(event) {
    if (isZoomed()) return;
    if (event.defaultPrevented || event.repeat) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Tab') return;
    if (isField(event.target)) return;

    const isSpace = event.key === ' ' || event.code === 'Space';
    if (isButton(event.target) && (isSpace || event.key === 'Enter')) return;
    if (event.shiftKey && !isSpace) return;

    /** @type {1 | -1 | 0} */
    let dir = 0;
    let go = -1;
    if (event.key === 'ArrowDown' || event.key === 'PageDown') dir = 1;
    else if (event.key === 'ArrowUp' || event.key === 'PageUp') dir = -1;
    else if (isSpace) dir = event.shiftKey ? -1 : 1;
    else if (event.key === 'Home') go = 0;
    else if (event.key === 'End') go = count - 1;
    else return;

    // Durante la transición el texto que se va tampoco se desplaza.
    if (isBusy()) {
      event.preventDefault();
      return;
    }

    const section = getActiveSection();
    if (go !== -1) dir = go === 0 ? -1 : 1;
    if (canScroll(section, dir)) {
      event.preventDefault();
      if (section instanceof HTMLElement) {
        const top = go !== -1 ? (go === 0 ? -section.scrollHeight : section.scrollHeight) : dir * section.clientHeight * 0.85;
        section.scrollBy({ top });
      }
      return;
    }

    event.preventDefault();
    if (go !== -1) onGoTo(go);
    else if (dir !== 0) onStep(dir);
  }

  function attach() {
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('touchcancel', onTouchCancel, { passive: true });
    window.addEventListener('keydown', onKeyDown);
  }

  function detach() {
    window.removeEventListener('wheel', onWheel);
    window.removeEventListener('touchstart', onTouchStart);
    window.removeEventListener('touchmove', onTouchMove);
    window.removeEventListener('touchend', onTouchEnd);
    window.removeEventListener('touchcancel', onTouchCancel);
    window.removeEventListener('keydown', onKeyDown);
    tracking = false;
  }

  /** @param {boolean} next */
  function setEnabled(next) {
    if (next === enabled) return;
    enabled = next;
    if (enabled) attach();
    else detach();
  }

  setEnabled(true);

  return {
    setEnabled,
    destroy() {
      setEnabled(false);
    },
  };
}
