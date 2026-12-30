import { MAX_POINTS, mixFrame, captionPosition } from './engine/frame.js';
import { resizeCanvas } from './engine/gl.js';
import { mixPalette } from './engine/palette.js';
import { isNarrowLayout } from './engine/sky-arc.js';
import { layoutChart, mixChart } from './engine/sky-chart.js';
import { cycleState, cloudTransition } from './steps/cycle.js';
import { measureLayout } from './ui/measure.js';
import { cloudClip, captionClear } from './ui/cloud-clip.js';

/**
 * @typedef {object} LoopOptions
 * @property {WebGL2RenderingContext} gl
 * @property {HTMLCanvasElement} canvas
 * @property {HTMLElement} root
 * @property {{ draw: (state: import('./engine/renderer.js').RenderState) => void, isCloudFormsReady: () => boolean }} renderer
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
 * @property {(sceneIndex: number, step: number, rest: boolean, hintStep: number) => void} onCycle
 * @property {(visible: boolean) => void} onCaption
 * @property {(index: number, x: number, y: number) => void} onCaptionPos
 * @property {number | null} [debugTime]
 * @property {(now: number, count: number, form: number) => void} onFrame
 * @property {(count: number, form: number) => void} onStatic
 */

/**
 * Reloj y dibujo: estado de cada fotograma, encaje y bucle de animación.
 * @param {LoopOptions} options
 */
export function createLoop({
  gl, canvas, root, renderer, sectionEls, stepper, view, pointer, palettes, maxLums, scenes,
  getMotion, isStepped, isPaused, onSettle, onCycle, onCaption, onCaptionPos, debugTime = null,
  onFrame, onStatic,
}) {
  /** @type {import('./engine/frame.js').Frame[]} */ let frames = [];
  /** @type {number[]} */ let edges = [];
  /** @type {(import('./scenes/index.js').SkyChart | null)[]} */ let charts = [];
  let bar = 0, narrow = false, viewWidth = 0, viewHeight = 0, ready = false, raf = 0, lastTs = 0, time = 0;
  let cycleTime = debugTime ?? 0, lastScene = -1, cloudStartAlpha = 0, count = MAX_POINTS, forma = 0, dpr = 1, aspect = 1;
  const cloudIndex = scenes.findIndex((s) => s.cloudForms);
  const sunAnchors = scenes.map((s) => (s.cloudForms ? s.sky.sun.x : null));
  let assembly = debugTime !== null || getMotion() === 0 ? 1 : 0;
  /** @type {number[]} */
  const scenePose = [];
  let poseTotal = 0;
  for (const scene of scenes) {
    scenePose.push(poseTotal);
    poseTotal += scene.poses.length;
  }

  function measure() {
    if (!viewWidth || !viewHeight) return;
    const viewSize = { width: viewWidth, height: viewHeight };
    const measured = measureLayout(sectionEls, viewSize, sunAnchors);
    frames = measured.frames; edges = measured.edges; bar = measured.bar;
    narrow = isNarrowLayout(viewWidth, viewHeight);
    charts = scenes.map((s, i) =>
      s.skyChart ? layoutChart(s.skyChart, measured.skySlots[i], viewSize, narrow) : null);
    if (cloudIndex >= 0) {
      const cap = captionPosition(frames[cloudIndex], viewSize, getMotion() === 0);
      onCaptionPos(cloudIndex, cap.x, cap.y);
    }
  }

  /** @returns {import('./engine/renderer.js').RenderState} */
  function state() {
    const snap = stepper.snapshot();
    const { from, to } = snap;
    const motion = getMotion(), stepped = isStepped();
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
    const fromHas = Boolean(scenes[from].cloudForms), toHas = Boolean(scenes[to].cloudForms);
    const cloudScene = fromHas && !toHas ? from : toHas ? to : snap.textScene;
    const sceneCycle = scenes[cloudScene]?.cycle;
    const cycle = sceneCycle ? cycleState(motion === 0 ? 0 : cycleTime, sceneCycle, motion === 0) : null;
    const ct = cloudTransition({
      fromHas, toHas, busy: snap.busy, progress: snap.progress, assembly, motion,
      ready: renderer.isCloudFormsReady(), startAlpha: cloudStartAlpha,
    });
    if (toHas) cloudStartAlpha = ct.formsAlpha;
    let showCaption = ct.formsAlpha > 0.5 && Boolean(cycle && (cycle.reduced || cycle.solo > 0.55));
    const scrolls = sectionEls[cloudIndex]?.hasAttribute('data-scrollable');
    if (((motion === 0 && narrow) || scrolls) && !captionClear(sectionEls, cloudIndex)) showCaption = false;
    onCaption(showCaption);
    if (stepped) {
      onCycle(snap.textScene, cycle ? cycle.step : -1, cycle ? cycle.rest : true,
        cycle ? cycle.hintStep : 0);
    }
    const { chart, alpha } = mixChart(charts, from, to, snap.skyMix);
    const hasForms = cloudScene >= 0 && Boolean(scenes[cloudScene].cloudForms) && Boolean(cycle);
    const clip = hasForms
      ? cloudClip({ sectionEls, sceneIndex: cloudScene, narrow, motion, stepped, edges, viewHeight })
      : { clipEdge: 1, clipTop: 1 };
    const sunCover = ct.formsAlpha * (cycle ? (cycle.reduced ? 0.5 : cycle.merge) : 0);
    const cloudForms = hasForms && cycle ? {
      alpha: ct.formsAlpha, merge: cycle.merge, solo: cycle.solo,
      shapeA: cycle.shapeA, shapeB: cycle.shapeB, shapeMix: cycle.shapeMix,
      activeCorner: cycle.activeCorner, activeGain: cycle.activeGain, reduced: cycle.reduced,
    } : null;
    return {
      time, motion, form: assembly, dpr, aspect,
      parallax: motion ? pointer.parallax : [0, 0], touch: motion ? pointer.touch : [9, 9],
      push: motion ? pointer.push : 0,
      offset: fitted.offset, scale: fitted.scale, pointSize: fitted.pointSize, count: fitted.count,
      poseA: scenePose[from], poseB: scenePose[to], mix: snap.progress, seed: snap.seed,
      palette: mixPalette(palettes[from], palettes[to], snap.skyMix),
      narrow, edge, bar, maxLum, skyChart: chart, skyChartAlpha: alpha,
      busy: snap.busy, showCloud: ct.showCloud, absorb: ct.absorb,
      sunCover, sunBoost: ct.sunBoost, clipEdge: clip.clipEdge, clipTop: clip.clipTop, cloudForms,
    };
  }

  function draw() {
    if (!ready) return;
    const current = state();
    renderer.draw(current);
    count = current.showCloud ? current.count : 0;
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
    const paused = isPaused(), wasBusy = stepper.snapshot().busy;
    stepper.advance(Math.min(rawDt, 0.25));
    const snap = stepper.snapshot();
    if (wasBusy && !snap.busy) onSettle(snap.to);
    if (!paused) time += dt;
    // El montaje inicial no se queda a medias: avanza también durante una transición pedida
    // y al terminar estando en pausa se da por completo.
    if (!paused || snap.busy) assembly = Math.min(1, assembly + dt / 2.6);
    if (wasBusy && !snap.busy && paused) assembly = 1;
    if (!snap.busy && snap.to !== lastScene) {
      cycleTime = debugTime ?? 0; lastScene = snap.to;
    } else if (debugTime === null && !paused && !snap.busy && assembly >= 1 && scenes[snap.to].cycle) {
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
    viewWidth = size.width; viewHeight = size.height; dpr = size.dpr; aspect = size.width / size.height;
    measure();
    view.updateScrollable();
    ready = true;
    draw();
    staticStatus();
  }

  return {
    layout, draw, measure, staticStatus,
    start() {
      if (raf || getMotion() === 0 || document.hidden) return;
      lastTs = 0; raf = requestAnimationFrame(tick);
    },
    stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0; lastTs = 0;
    },
    setStatic() { assembly = 1; },
    getViewHeight() { return viewHeight; },
    isReady() { return ready; },
  };
}
