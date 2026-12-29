import { scenes } from './scenes/index.js';
import { MAX_POINTS, mixFrame } from './engine/frame.js';
import { createContext, resizeCanvas } from './engine/gl.js';
import { toPalette } from './engine/palette.js';
import { createRenderer } from './engine/renderer.js';
import { createPointer } from './ui/pointer.js';
import { computeProgress, settle } from './scroll/progress.js';
import { measureLayout } from './scroll/measure.js';
import { createHud } from './debug.js';

const params = new URLSearchParams(window.location.search);
const hud = params.get('debug') === '1' ? createHud() : null;
const scene = scenes[0];
const sceneSky = toPalette(scene.sky);
const root = document.documentElement;

function fallback() {
  hud?.status('fallback CSS · 0 pts');
}

function start() {
  const stage = document.querySelector('[data-stage]');
  const sectionEls = [...document.querySelectorAll('[data-scene]')];
  /** @type {Element[]} */
  const figureEls = [];
  for (const section of sectionEls) {
    const figure = section.querySelector('[data-figure]');
    if (figure) figureEls.push(figure);
  }
  if (!stage || sectionEls.length === 0 || figureEls.length !== sectionEls.length) {
    console.warn('Falta la estructura de la escena.');
    fallback();
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'stage-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  const pointer = createPointer();

  try {
    const context = createContext(canvas);
    if (!context) throw new Error('WebGL2 no disponible.');
    const gl = context;
    const poses = scenes.flatMap((s) => s.poses.map((p) => p(MAX_POINTS, 7)));
    const poseCounts = scenes.map((s) => s.poses.length);
    const poseScene = scenes.flatMap((s, index) => s.poses.map(() => index));
    const renderer = createRenderer(gl, poses);
    root.classList.add('has-canvas');
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

    let motion = mq.matches ? 0 : 1;
    let assembly = motion === 0 ? 1 : 0;
    let raf = 0;
    let lastTs = 0;
    let time = 0;
    let count = MAX_POINTS;
    let forma = 0;
    let dpr = 1;
    let aspect = 1;
    let viewHeight = 0;
    let ready = false;
    /** @type {import('./scroll/progress.js').Section[]} */
    let sections = [];
    /** @type {import('./engine/frame.js').Frame[]} */
    let frames = [];
    let shownPose = 0;

    /** @returns {import('./engine/renderer.js').RenderState} */
    function state() {
      const progress = computeProgress(window.scrollY, viewHeight, sections);
      const { poseA, poseB, mix } = motion ? progress : settle(progress);
      shownPose = poseA;
      const fitted = mixFrame(frames[poseScene[poseA]], frames[poseScene[poseB]], mix);
      forma = poseA + (poseB - poseA) * mix;
      return {
        time,
        motion,
        form: assembly,
        dpr,
        aspect,
        parallax: motion ? pointer.parallax : [0, 0],
        touch: motion ? pointer.touch : [9, 9],
        push: motion ? pointer.push : 0,
        offset: fitted.offset,
        scale: fitted.scale,
        pointSize: fitted.pointSize,
        count: fitted.count,
        poseA,
        poseB,
        mix,
        palette: sceneSky,
      };
    }

    function draw() {
      if (!ready) return;
      const current = state();
      count = current.count;
      renderer.draw(current);
    }

    function staticStatus() {
      if (motion === 0) hud?.status(`estático · ${count} pts`, forma);
    }

    /** @param {number} now */
    function tick(now) {
      raf = 0;
      if (lastTs === 0) lastTs = now;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      time += dt;
      assembly = Math.min(1, assembly + dt / 2.6);
      pointer.update(dt, now, time);
      draw();
      hud?.tick(now, count, forma);
      raf = requestAnimationFrame(tick);
    }

    function stopLoop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastTs = 0;
    }

    function startLoop() {
      if (raf || motion === 0 || document.hidden) return;
      lastTs = 0;
      raf = requestAnimationFrame(tick);
    }

    function layout() {
      const size = resizeCanvas(gl, canvas);
      if (!size.width || !size.height) return;
      const measured = measureLayout(sectionEls, poseCounts, size);
      sections = measured.sections;
      frames = measured.frames;
      viewHeight = size.height;
      dpr = size.dpr;
      aspect = size.width / size.height;
      ready = true;
      draw();
      staticStatus();
    }

    function onScroll() {
      if (motion !== 0 || !ready) return;
      if (settle(computeProgress(window.scrollY, viewHeight, sections)).poseA === shownPose) return;
      draw();
      staticStatus();
    }

    function onVisibility() {
      if (document.hidden) {
        stopLoop();
        pointer.reset();
      } else {
        startLoop();
      }
    }

    function onMotionChange() {
      pointer.reset();
      if (mq.matches) {
        motion = 0;
        assembly = 1;
        stopLoop();
        draw();
        staticStatus();
      } else {
        motion = 1;
        hud?.status('');
        startLoop();
      }
    }

    const observer = new ResizeObserver(layout);
    observer.observe(canvas);
    for (const el of [...sectionEls, ...figureEls]) observer.observe(el);
    window.addEventListener('resize', layout);
    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    mq.addEventListener('change', onMotionChange);
    // Si la gráfica se pierde, nos quedamos en el degradado CSS hasta recargar.
    canvas.addEventListener('webglcontextlost', () => {
      stopLoop();
      pointer.destroy();
      root.classList.remove('has-canvas');
      observer.disconnect();
      window.removeEventListener('resize', layout);
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('visibilitychange', onVisibility);
      mq.removeEventListener('change', onMotionChange);
      canvas.remove();
      fallback();
    });

    layout();
    if (motion !== 0) startLoop();
  } catch (error) {
    canvas.remove();
    pointer.destroy();
    root.classList.remove('has-canvas');
    console.warn(error instanceof Error ? error.message : error);
    fallback();
  }
}

if (params.get('nowebgl') === '1') {
  fallback();
} else {
  start();
}
