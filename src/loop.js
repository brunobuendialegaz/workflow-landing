import { MAX_POINTS, MAX_LIVE_POINTS, isSmallView, mixFrame } from './engine/frame.js';
import { resizeCanvas } from './engine/gl.js';
import { mixPalette } from './engine/palette.js';
import { isNarrowLayout } from './engine/sky-arc.js';
import { layoutChart, mixChart } from './engine/sky-chart.js';
import { cycleState } from './steps/cycle.js';
import { measureLayout } from './ui/measure.js';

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
 * @property {readonly number[]} maxLums
 * @property {readonly import('./scenes/index.js').Scene[]} scenes
 * @property {() => number} getMotion
 * @property {() => boolean} isStepped
 * @property {() => boolean} isPaused
 * @property {(index: number) => void} onSettle
 * @property {(sceneIndex: number, step: number, rest: boolean) => void} onCycle
 * @property {(now: number, count: number, form: number) => void} onFrame
 * @property {(count: number, form: number) => void} onStatic
 */

/**
 * Reloj y dibujo: estado de cada fotograma, encaje y bucle de animación.
 * @param {LoopOptions} options
 */
export function createLoop({
  gl, canvas, root, renderer, sectionEls, stepper, view, pointer, palettes, maxLums, scenes,
  getMotion, isStepped, isPaused, onSettle, onCycle, onFrame, onStatic,
}) {
  /** @type {import('./engine/frame.js').Frame[]} */ let frames = [];
  /** @type {number[]} */ let edges = [];
  /** @type {(import('./scenes/index.js').SkyChart | null)[]} */ let charts = [];
  let bar = 0;
  let narrow = false;
  let viewWidth = 0, viewHeight = 0;
  let ready = false;
  let raf = 0;
  let lastTs = 0;
  let time = 0;
  let cycleTime = 0;
  let lastScene = -1;
  let assembly = getMotion() === 0 ? 1 : 0;
  let count = MAX_POINTS;
  let forma = 0;
  let dpr = 1;
  let aspect = 1;
  const liveBuffer = new Float32Array(MAX_LIVE_POINTS * 4);

  /** @type {number[]} */
  const scenePose = [];
  let poseTotal = 0;
  for (const scene of scenes) {
    scenePose.push(poseTotal);
    poseTotal += scene.poses.length;
  }

  function measure() {
    if (!viewWidth || !viewHeight) return;
    const measured = measureLayout(sectionEls, { width: viewWidth, height: viewHeight });
    frames = measured.frames;
    edges = measured.edges;
    bar = measured.bar;
    narrow = isNarrowLayout(viewWidth, viewHeight);
    charts = scenes.map((s, i) =>
      s.skyChart ? layoutChart(s.skyChart, measured.skySlots[i], { width: viewWidth, height: viewHeight }, narrow) : null);
  }

  /** @returns {import('./engine/renderer.js').RenderState} */
  function state() {
    const snap = stepper.snapshot();
    const { from, to } = snap;
    const motion = getMotion();
    const stepped = isStepped();
    const fitted = mixFrame(frames[from], frames[to], snap.mix);
    forma = from + (to - from) * snap.mix;
    // Cada extremo se resuelve antes de mezclar: una sección desplazable no da un salto a mitad.
    const edgeOf = (/** @type {number} */ i) => (sectionEls[i]?.hasAttribute('data-scrollable') ? 1 : edges[i]);
    const edge = motion === 0 || !stepped ? 1 : edgeOf(from) + (edgeOf(to) - edgeOf(from)) * snap.skyMix;
    const maxLum = maxLums[from] + (maxLums[to] - maxLums[from]) * snap.skyMix;
    if (stepped) {
      view.show(snap.textScene, snap.textOpacity);
      root.dataset.busy = snap.busy ? 'true' : 'false';
    }
    const liveAlpha = snap.busy ? (snap.textScene === from ? snap.textOpacity : 0) : 1;
    const textScene = scenes[snap.textScene];
    const cycle = textScene.cycle
      ? cycleState(motion === 0 ? 0 : cycleTime, textScene.cycle, motion === 0)
      : null;
    if (stepped) onCycle(snap.textScene, cycle ? cycle.step : -1, cycle ? cycle.rest : true);
    const { chart, alpha } = mixChart(charts, from, to, snap.skyMix);
    let liveCount = 0;
    const liveFn = textScene.live;
    if (liveFn && cycle && liveAlpha > 0) {
      liveCount = liveFn(liveBuffer, { cycle, mobile: isSmallView({ width: viewWidth, height: viewHeight }) });
    }
    return {
      time, motion, form: assembly, dpr, aspect,
      parallax: motion ? pointer.parallax : [0, 0],
      touch: motion ? pointer.touch : [9, 9],
      push: motion ? pointer.push : 0,
      offset: fitted.offset, scale: fitted.scale, pointSize: fitted.pointSize, count: fitted.count,
      poseA: scenePose[from], poseB: scenePose[to], mix: snap.progress, seed: snap.seed,
      palette: mixPalette(palettes[from], palettes[to], snap.skyMix),
      narrow, edge, bar, maxLum,
      livePoints: liveCount > 0 ? liveBuffer : null,
      liveCount,
      liveAlpha: liveCount > 0 ? liveAlpha : 0,
      skyChart: chart, skyChartAlpha: alpha,
    };
  }

  function draw() {
    if (!ready) return;
    const current = state();
    count = current.count;
    renderer.draw(current);
  }

  function staticStatus() {
    if (getMotion() === 0) onStatic(count, forma);
  }

  /** @param {number} now */
  function tick(now) {
    raf = 0;
    if (lastTs === 0) lastTs = now;
    const rawDt = (now - lastTs) / 1000;
    lastTs = now;
    const dt = Math.min(rawDt, 0.05);
    const paused = isPaused();
    const wasBusy = stepper.snapshot().busy;
    stepper.advance(Math.min(rawDt, 0.25));
    const snap = stepper.snapshot();
    if (wasBusy && !snap.busy) onSettle(snap.to);
    if (!paused) time += dt;
    // El montaje inicial no se queda a medias: avanza también durante una transición pedida
    // y al terminar estando en pausa se da por completo.
    if (!paused || snap.busy) assembly = Math.min(1, assembly + dt / 2.6);
    if (wasBusy && !snap.busy && paused) assembly = 1;
    if (!snap.busy && snap.to !== lastScene) {
      cycleTime = 0;
      lastScene = snap.to;
    } else if (!paused && !snap.busy && assembly >= 1 && scenes[snap.to].cycle) {
      cycleTime += dt;
    }
    pointer.update(dt, now, time);
    draw();
    onFrame(now, count, forma);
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
