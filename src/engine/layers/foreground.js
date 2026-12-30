import vertSrc from '../shaders/foreground.vert.glsl?raw';
import fragSrc from '../shaders/foreground.frag.glsl?raw';
import { createProgram } from '../gl.js';
import { MOBILE_POINTS } from '../frame.js';
import { FRONTS } from '../fronts.js';
import { sunAt } from '../sky-arc.js';

/** @typedef {import('../renderer.js').Layer} Layer */
/** @typedef {import('../renderer.js').RenderState} RenderState */

/** @typedef {{ count: number, smallCount: number, cover: number }} FrontSpec */

/**
 * Partículas de cada primer plano: cuántas en escritorio y móvil, y si tapan o suman luz.
 * @type {Record<import('../../scenes/index.js').Front, FrontSpec>}
 */
const SPECS = {
  dew: { count: 34, smallCount: 22, cover: 0 },
  dust: { count: 90, smallCount: 45, cover: 0 },
  seeds: { count: 16, smallCount: 9, cover: 1 },
  flare: { count: 5, smallCount: 5, cover: 0 },
  birds: { count: 11, smallCount: 7, cover: 1 },
  fireflies: { count: 22, smallCount: 14, cover: 0 },
};

/**
 * Una forma por franja, sin buffers: la posición sale de gl_VertexID.
 * @param {WebGL2RenderingContext} gl
 * @returns {Layer}
 */
export function createForeground(gl) {
  const program = createProgram(gl, vertSrc, fragSrc);
  const vao = gl.createVertexArray();
  if (!vao) throw new Error('No se pudo crear el VAO del primer plano');
  const u = {
    kind: gl.getUniformLocation(program, 'uKind'),
    weight: gl.getUniformLocation(program, 'uWeight'),
    cover: gl.getUniformLocation(program, 'uCover'),
    time: gl.getUniformLocation(program, 'uTime'),
    dpr: gl.getUniformLocation(program, 'uDpr'),
    size: gl.getUniformLocation(program, 'uSize'),
    aspect: gl.getUniformLocation(program, 'uAspect'),
    parallax: gl.getUniformLocation(program, 'uParallax'),
    touch: gl.getUniformLocation(program, 'uTouch'),
    push: gl.getUniformLocation(program, 'uPush'),
    sun: gl.getUniformLocation(program, 'uSun'),
    narrow: gl.getUniformLocation(program, 'uNarrow'),
    edge: gl.getUniformLocation(program, 'uEdge'),
    bar: gl.getUniformLocation(program, 'uBar'),
  };

  return {
    /** @param {RenderState} state */
    draw({ time, dpr, aspect, parallax, touch, push, count, palette, narrow, edge, bar }) {
      const small = count <= MOBILE_POINTS;
      const [sx, sy] = sunAt(palette.sunX, narrow);
      const bufferWidth = gl.drawingBufferWidth / dpr;
      const bufferHeight = gl.drawingBufferHeight / dpr;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform2f(u.size, bufferWidth, bufferHeight);
      gl.uniform1f(u.aspect, aspect);
      gl.uniform2f(u.parallax, parallax[0], parallax[1]);
      gl.uniform2f(u.touch, touch[0], touch[1]);
      gl.uniform1f(u.push, push);
      gl.uniform2f(u.sun, sx * 2 - 1, sy * 2 - 1);
      gl.uniform1f(u.narrow, narrow ? 1 : 0);
      gl.uniform1f(u.edge, edge);
      gl.uniform1f(u.bar, bar);
      for (let i = 0; i < FRONTS.length; i++) {
        const weight = palette.front[i];
        if (weight <= 0.001) continue;
        const spec = SPECS[FRONTS[i]];
        gl.uniform1i(u.kind, i);
        gl.uniform1f(u.weight, weight);
        gl.uniform1f(u.cover, spec.cover);
        gl.drawArrays(gl.POINTS, 0, small ? spec.smallCount : spec.count);
      }
      gl.bindVertexArray(null);
    },
  };
}
