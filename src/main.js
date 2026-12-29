import { scenes } from './scenes/index.js';
import { MAX_POINTS, frame } from './engine/frame.js';
import { createContext, resizeCanvas } from './engine/gl.js';
import { toPalette } from './engine/palette.js';
import { createRenderer } from './engine/renderer.js';
import { createPointer } from './ui/pointer.js';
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
  const figure = document.querySelector('[data-figure]');
  if (!stage || !figure) {
    console.warn('Falta la estructura de la escena.');
    fallback();
    return;
  }

  const canvas = document.createElement('canvas');
  canvas.className = 'stage-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  stage.append(canvas);
  const figureEl = figure;
  const pointer = createPointer();

  try {
    const context = createContext(canvas);
    if (!context) throw new Error('WebGL2 no disponible.');
    const gl = context;
    const points = scene.poses[0](MAX_POINTS, 7);
    const renderer = createRenderer(gl, points);
    root.classList.add('has-canvas');
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');

    let motion = mq.matches ? 0 : 1;
    let assembly = motion === 0 ? 1 : 0;
    let raf = 0;
    let lastTs = 0;
    let time = 0;
    let count = MAX_POINTS;
    let aspect = 1;
    let dpr = 1;
    /** @type {[number, number]} */
    let offset = [0, 0];
    /** @type {[number, number]} */
    let scale = [1, 1];
    let pointSize = 2.5;

    /** @returns {import('./engine/renderer.js').RenderState} */
    function state() {
      return {
        time,
        motion,
        form: assembly,
        dpr,
        aspect,
        parallax: motion ? pointer.parallax : [0, 0],
        touch: motion ? pointer.touch : [9, 9],
        push: motion ? pointer.push : 0,
        offset,
        scale,
        pointSize,
        count,
        palette: sceneSky,
      };
    }

    function draw() {
      renderer.draw(state());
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
      hud?.tick(now, count);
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
      const rect = figureEl.getBoundingClientRect();
      // Con scrollY se mide como si la página estuviera arriba: el lienzo está fijo.
      const box = {
        x: rect.left,
        y: rect.top + window.scrollY,
        width: rect.width,
        height: rect.height,
      };
      const fitted = frame(box, { width: size.width, height: size.height });
      count = fitted.count;
      offset = fitted.offset;
      scale = fitted.scale;
      pointSize = fitted.pointSize;
      dpr = size.dpr;
      aspect = size.width / size.height;
      draw();
      if (motion === 0) hud?.status(`estático · ${count} pts`);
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
        hud?.status(`estático · ${count} pts`);
      } else {
        motion = 1;
        hud?.status('');
        startLoop();
      }
    }

    const observer = new ResizeObserver(layout);
    observer.observe(canvas);
    observer.observe(figureEl);
    window.addEventListener('resize', layout);
    document.addEventListener('visibilitychange', onVisibility);
    mq.addEventListener('change', onMotionChange);
    // Si la gráfica se pierde, nos quedamos en el degradado CSS hasta recargar.
    canvas.addEventListener('webglcontextlost', () => {
      stopLoop();
      pointer.destroy();
      root.classList.remove('has-canvas');
      observer.disconnect();
      window.removeEventListener('resize', layout);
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
