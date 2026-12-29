import { MAX_POINTS, mixFrame } from './engine/frame.js';
import { resizeCanvas } from './engine/gl.js';
import { mixPalette } from './engine/palette.js';
import { measureFrames } from './ui/measure.js';

/**
 * @typedef {object} LoopOptions
 * @property {WebGL2RenderingContext} gl
 * @property {HTMLCanvasElement} canvas
 * @property {HTMLElement} root
 * @property {{ draw: (state: import('./engine/renderer.js').RenderState) => void }} renderer
 * @property {readonly HTMLElement[]} sectionEls
 * @property {import('./steps/transition.js').Stepper} stepper
 * @property {ReturnType<typeof import('./ui/scenes-view.js').createSceneView>} view
 * @property {ReturnType<typeof import('./ui/pointer.js').createPointer>} pointer
 * @property {readonly import('./engine/palette.js').PaletteRgb[]} palettes
 * @property {readonly number[]} scenePose
 * @property {() => number} getMotion
 * @property {() => boolean} isStepped
 * @property {(index: number) => void} onSettle
 * @property {(now: number, count: number, form: number, swirl: number) => void} onFrame
 * @property {(count: number, form: number, swirl: number) => void} onStatic
 */

/**
 * Reloj y dibujo: estado de cada fotograma, encaje y bucle de animación.
 * @param {LoopOptions} options
 */
export function createLoop({
  gl, canvas, root, renderer, sectionEls, stepper, view, pointer, palettes, scenePose,
  getMotion, isStepped, onSettle, onFrame, onStatic,
}) {
  /** @type {import('./engine/frame.js').Frame[]} */
  let frames = [];
  let viewWidth = 0;
  let viewHeight = 0;
  let ready = false;
  let raf = 0;
  let lastTs = 0;
  let time = 0;
  let assembly = getMotion() === 0 ? 1 : 0;
  let count = MAX_POINTS;
  let forma = 0;
  let dpr = 1;
  let aspect = 1;
  let maxSpread = 0;

  function measure() {
    if (viewWidth && viewHeight) frames = measureFrames(sectionEls, { width: viewWidth, height: viewHeight });
  }

  /** @returns {import('./engine/renderer.js').RenderState} */
  function state() {
    const snap = stepper.snapshot();
    const { from, to } = snap;
    const motion = getMotion();
    const fitted = mixFrame(frames[from], frames[to], snap.mix);
    forma = from + (to - from) * snap.mix;
    if (snap.busy) maxSpread = Math.max(maxSpread, snap.spread);
    if (isStepped()) {
      view.show(snap.textScene, snap.textOpacity);
      root.dataset.busy = snap.busy ? 'true' : 'false';
    }
    return {
      time, motion, form: assembly, dpr, aspect,
      parallax: motion ? pointer.parallax : [0, 0],
      touch: motion ? pointer.touch : [9, 9],
      push: motion ? pointer.push : 0,
      offset: fitted.offset, scale: fitted.scale, pointSize: fitted.pointSize, count: fitted.count,
      poseA: scenePose[from], poseB: scenePose[to], mix: snap.mix,
      spread: snap.spread, turn: snap.turn, swirlDir: snap.dir,
      palette: mixPalette(palettes[from], palettes[to], snap.skyMix),
    };
  }

  function draw() {
    if (!ready) return;
    const current = state();
    count = current.count;
    renderer.draw(current);
  }

  function staticStatus() {
    if (getMotion() === 0) onStatic(count, forma, maxSpread);
  }

  /** @param {number} now */
  function tick(now) {
    raf = 0;
    if (lastTs === 0) lastTs = now;
    const rawDt = (now - lastTs) / 1000;
    lastTs = now;
    const dt = Math.min(rawDt, 0.05);
    time += dt;
    assembly = Math.min(1, assembly + dt / 2.6);
    const wasBusy = stepper.snapshot().busy;
    stepper.advance(Math.min(rawDt, 0.25));
    const snap = stepper.snapshot();
    if (wasBusy && !snap.busy) onSettle(snap.to);
    pointer.update(dt, now, time);
    draw();
    onFrame(now, count, forma, maxSpread);
    raf = requestAnimationFrame(tick);
  }

  function layout() {
    const size = resizeCanvas(gl, canvas);
    if (!size.width || !size.height) return;
    viewWidth = size.width;
    viewHeight = size.height;
    dpr = size.dpr;
    aspect = size.width / size.height;
    measure();
    view.updateScrollable();
    ready = true;
    draw();
    staticStatus();
  }

  return {
    layout,
    draw,
    measure,
    staticStatus,
    start() {
      if (raf || getMotion() === 0 || document.hidden) return;
      lastTs = 0;
      raf = requestAnimationFrame(tick);
    },
    stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastTs = 0;
    },
    resetSpread() {
      maxSpread = 0;
    },
    setStatic() {
      assembly = 1;
    },
    getViewHeight() {
      return viewHeight;
    },
    isReady() {
      return ready;
    },
  };
}
