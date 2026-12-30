import vertSrc from '../shaders/sea.vert.glsl?raw';
import fragSrc from '../shaders/point.frag.glsl?raw';
import { createProgram } from '../gl.js';

/** @typedef {import('../renderer.js').Layer} Layer */
/** @typedef {import('../renderer.js').RenderState} RenderState */

const SEA_ROWS = 34;

/**
 * Mar de datos: malla de puntos en perspectiva bajo la figura.
 * @param {WebGL2RenderingContext} gl
 * @returns {Layer}
 */
export function createSea(gl) {
  const program = createProgram(gl, vertSrc, fragSrc);
  const vao = gl.createVertexArray();
  if (!vao) throw new Error('No se pudo crear el VAO del mar');
  const u = {
    time: gl.getUniformLocation(program, 'uTime'),
    dpr: gl.getUniformLocation(program, 'uDpr'),
    aspect: gl.getUniformLocation(program, 'uAspect'),
    cols: gl.getUniformLocation(program, 'uCols'),
    k: gl.getUniformLocation(program, 'uK'),
    parallax: gl.getUniformLocation(program, 'uParallax'),
    glow0: gl.getUniformLocation(program, 'uGlow0'),
    glow1: gl.getUniformLocation(program, 'uGlow1'),
    glow2: gl.getUniformLocation(program, 'uGlow2'),
    narrow: gl.getUniformLocation(program, 'uNarrow'),
    edge: gl.getUniformLocation(program, 'uEdge'),
    bar: gl.getUniformLocation(program, 'uBar'),
  };

  return {
    /** @param {RenderState} state */
    draw({ time, dpr, aspect, parallax, offset, scale, palette, narrow, edge, bar }) {
      const cols = aspect >= 1 ? 144 : 96;
      const top = Math.min(-0.38, offset[1] - 0.68 * scale[1]);
      const k = Math.max(0.35, Math.min(1, (top + 1.02) / 0.64));
      const [g0, g1, g2] = palette.glow;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform1f(u.aspect, aspect);
      gl.uniform1i(u.cols, cols);
      gl.uniform1f(u.k, k);
      gl.uniform2f(u.parallax, parallax[0], parallax[1]);
      gl.uniform3f(u.glow0, g0[0], g0[1], g0[2]);
      gl.uniform3f(u.glow1, g1[0], g1[1], g1[2]);
      gl.uniform3f(u.glow2, g2[0], g2[1], g2[2]);
      gl.uniform1f(u.narrow, narrow ? 1 : 0);
      gl.uniform1f(u.edge, edge);
      gl.uniform1f(u.bar, bar);
      gl.drawArrays(gl.POINTS, 0, cols * SEA_ROWS);
      gl.bindVertexArray(null);
    },
  };
}
