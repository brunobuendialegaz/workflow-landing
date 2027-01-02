import { scenes } from './scenes/index.js';
import { MAX_POINTS } from './engine/frame.js';
import { createContext } from './engine/gl.js';
import { toPalette, hexToRgb } from './engine/palette.js';
import { maxSkyLum } from './engine/legibility.js';
import { createRenderer } from './engine/renderer.js';
import { createPointer } from './ui/pointer.js';
import { createInput } from './ui/input.js';
import { createSceneView, sceneFromHash } from './ui/scenes-view.js';
import { createSceneIndex } from './ui/scene-index.js';
import { readStage } from './ui/stage.js';
import { createControls } from './ui/controls.js';
import { createStepper } from './steps/transition.js';
import { createLoop } from './loop.js';
import { createHud } from './debug.js';
const params = new URLSearchParams(window.location.search);
const hud = params.get('debug') === '1' ? createHud() : null;
const root = document.documentElement;
/** @type {string[]} */ const sceneIds = scenes.map((s) => s.id);
const cloudIndex = scenes.findIndex((s) => s.cloudForms);
const cloudForms = scenes[cloudIndex]?.cloudForms ?? null;
const palettes = scenes.map((s) => toPalette(s.sky));
const css = getComputedStyle(root);
const maxLums = scenes.map((s) => maxSkyLum([hexToRgb(css.getPropertyValue('--ink').trim()), hexToRgb(css.getPropertyValue('--ink-muted').trim()), hexToRgb(s.sky.accent)], Boolean(s.cycle)));
const tRaw = params.get('debug') === '1' ? params.get('t') : null;
const debugTime = tRaw !== null && tRaw.trim() !== '' && Number.isFinite(Number(tRaw)) ? Math.max(0, Number(tRaw)) : null;
const fallback = () => hud?.status('fallback CSS · 0 pts'); const stageDom = readStage(scenes.length);
const sectionEls = stageDom?.sectionEls ?? [];
const indexNav = document.querySelector('[data-scene-index]');
/** @type {(id: string) => void} */ let goTo = () => {};
const sceneBar = indexNav instanceof HTMLElement ? createSceneIndex(indexNav, sectionEls, (id) => goTo(id)) : null;
function start() {
  if (!stageDom) {
    console.warn('Falta la estructura de la escena.');
    fallback();
    return;
  }
  const { stage, figureEls } = stageDom;
  const canvas = document.createElement('canvas');
  canvas.className = 'stage-canvas'; canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  const pointer = createPointer(), stepper = createStepper(scenes.length, 0);
  const view = createSceneView(sectionEls, sceneIds), controls = createControls(sectionEls);
  /** @type {ReturnType<typeof createLoop> | null} */ let loop = null;
  let stepped = false, motion = 1;

  /** @param {() => boolean} move @returns {boolean} */
  function startStep(move) {
    if (!move()) return false;
    if (stepped) root.dataset.busy = 'true';
    sceneBar?.select(sceneIds[stepper.snapshot().to]);
    return true;
  }
  const onGoTo = (/** @type {number} */ target) => startStep(() => stepper.goTo(target));
  goTo = (id) => onGoTo(sceneIds.indexOf(id));
  const input = createInput({
    getActiveSection: () => sectionEls[view.active()],
    isBusy: () => stepper.snapshot().busy,
    count: scenes.length,
    onStep: (dir) => startStep(() => stepper.step(dir)),
    onGoTo,
  });
  input.setEnabled(false);
  /** Única salida del modo pasos: reduced motion, contexto perdido o fallo de arranque.
   * @param {number} dest */
  function leaveSteps(dest) {
    stepped = false;
    stepper.jumpTo(dest);
    sceneBar?.select(sceneIds[stepper.snapshot().to]);
    input.setEnabled(false);
    controls.clear();
    view.setStepped(false);
    loop?.measure();
    view.scrollToScene(dest);
    root.removeAttribute('data-busy');
  }
  /** @type {ReturnType<typeof createRenderer> | undefined} */ let renderer;
  try {
    const context = createContext(canvas);
    if (!context) throw new Error('WebGL2 no disponible.');
    const gl = context;
    const poses = scenes.flatMap((s) => s.poses.map((p) => p(MAX_POINTS, 7)));
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    motion = mq.matches ? 0 : 1;
    const initialScene = sceneFromHash(sceneIds, location.hash);
    renderer = createRenderer(gl, poses, cloudForms, {
      immediate: motion === 0 && initialScene === cloudIndex,
      onReady: () => {
        root.dataset.cloudReady = 'true';
        if (motion === 0 && stepper.snapshot().to === cloudIndex) loop?.draw();
      },
    });
    root.classList.add('has-canvas');

    /** @param {number} index */
    const syncHash = (index) => history.replaceState(null, '', `${location.pathname}${location.search}#${sceneIds[index]}`);
    loop = createLoop({
      gl, canvas, root, renderer, sectionEls, stepper, view, pointer, palettes, maxLums, scenes,
      getMotion: () => motion, isStepped: () => stepped, isPaused: controls.isPaused,
      onSettle: syncHash, onCycle: controls.setCycle,
      debugTime,
      onFrame: (now, pts, form) => hud?.tick(now, pts, form),
      onStatic: (pts, form) => hud?.status(`estático · ${pts} pts`, form),
    });
    function onScroll() {
      if (motion !== 0 || !loop?.isReady()) return;
      const scene = view.visible(loop.getViewHeight());
      const changed = scene !== stepper.snapshot().to;
      if (changed) {
        stepper.jumpTo(scene);
        loop.draw();
        loop.staticStatus();
      } else if (scenes[scene].cloudForms) loop.draw();
    }
    function onVisibility() {
      if (!document.hidden) return loop?.start();
      loop?.stop();
      pointer.reset();
    }
    /** @param {number} dest */
    function enterSteps(dest) {
      stepped = true;
      stepper.jumpTo(dest);
      sceneBar?.select(sceneIds[stepper.snapshot().to]);
      view.setStepped(true);
      view.show(dest, 1);
      input.setEnabled(true);
      window.scrollTo(0, 0);
      view.scrollToScene(dest);
      root.dataset.busy = 'false';
    }

    const syncZoom = () => root.classList.toggle('is-zoomed', (window.visualViewport?.scale ?? 1) > 1.01);
    function onMotionChange() {
      pointer.reset();
      if (mq.matches) {
        motion = 0;
        loop?.setStatic();
        leaveSteps(stepper.snapshot().to);
        loop?.stop();
        loop?.draw();
        loop?.staticStatus();
      } else {
        motion = 1;
        hud?.status('');
        enterSteps(stepper.snapshot().to);
        loop?.layout();
        syncHash(stepper.snapshot().to);
        loop?.start();
      }
    }
    const onHash = () => {
      if (stepped) startStep(() => stepper.goTo(sceneFromHash(sceneIds, location.hash)));
    };
    const relayout = () => loop?.layout();
    if (motion !== 0) enterSteps(initialScene);
    loop.layout();
    if (motion !== 0) loop.start();
    else onScroll();
    const observer = new ResizeObserver(relayout);
    observer.observe(canvas);
    for (const el of [...sectionEls, ...figureEls]) observer.observe(el);
    window.addEventListener('resize', relayout);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('hashchange', onHash);
    document.addEventListener('visibilitychange', onVisibility);
    mq.addEventListener('change', onMotionChange);
    window.visualViewport?.addEventListener('resize', syncZoom);
    syncZoom();

    // Si la gráfica se pierde, nos quedamos en el degradado CSS hasta recargar.
    canvas.addEventListener('webglcontextlost', () => {
      loop?.stop();
      renderer?.destroy();
      root.removeAttribute('data-cloud-ready');
      pointer.destroy();
      leaveSteps(stepper.snapshot().to);
      input.destroy(); controls.destroy(); view.destroy();
      root.classList.remove('has-canvas', 'is-zoomed');
      observer.disconnect();
      window.removeEventListener('resize', relayout);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('hashchange', onHash);
      document.removeEventListener('visibilitychange', onVisibility);
      mq.removeEventListener('change', onMotionChange);
      window.visualViewport?.removeEventListener('resize', syncZoom);
      canvas.remove();
      fallback();
    });
  } catch (error) {
    loop?.stop(); loop = null;
    leaveSteps(sceneFromHash(sceneIds, location.hash));
    input.destroy(); controls.destroy(); view.destroy(); pointer.destroy(); renderer?.destroy();
    canvas.remove();
    root.classList.remove('has-canvas'); root.removeAttribute('data-cloud-ready');
    console.warn(error instanceof Error ? error.message : error);
    fallback();
  }
}
if (params.get('nowebgl') === '1') fallback();
else start();
