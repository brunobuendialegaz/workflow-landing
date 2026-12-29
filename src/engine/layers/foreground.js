import vertSrc from '../shaders/foreground.vert.glsl?raw';
import fragSrc from '../shaders/point.frag.glsl?raw';
import { createProgram } from '../gl.js';

/** @typedef {import('../renderer.js').Layer} Layer */
/** @typedef {import('../renderer.js').RenderState} RenderState */

// Partículas cercanas en bokeh; el reto las cambia desde aquí.
export const FOREGROUND_COUNT = 46;

/**
 * Primer plano desenfocado que reacciona al dedo o al ratón.
 * @param {WebGL2RenderingContext} gl
 * @returns {Layer}
 */
export function createForeground(gl) {
  const program = createProgram(gl, vertSrc, fragSrc);
  const vao = gl.createVertexArray();
  if (!vao) throw new Error('No se pudo crear el VAO del primer plano');
  const u = {
    time: gl.getUniformLocation(program, 'uTime'),
    dpr: gl.getUniformLocation(program, 'uDpr'),
    parallax: gl.getUniformLocation(program, 'uParallax'),
    touch: gl.getUniformLocation(program, 'uTouch'),
    push: gl.getUniformLocation(program, 'uPush'),
    glow0: gl.getUniformLocation(program, 'uGlow0'),
    glow1: gl.getUniformLocation(program, 'uGlow1'),
    glow2: gl.getUniformLocation(program, 'uGlow2'),
  };

  return {
    /** @param {RenderState} state */
    draw({ time, dpr, parallax, touch, push, palette }) {
      const [g0, g1, g2] = palette.glow;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform2f(u.parallax, parallax[0], parallax[1]);
      gl.uniform2f(u.touch, touch[0], touch[1]);
      gl.uniform1f(u.push, push);
      gl.uniform3f(u.glow0, g0[0], g0[1], g0[2]);
      gl.uniform3f(u.glow1, g1[0], g1[1], g1[2]);
      gl.uniform3f(u.glow2, g2[0], g2[1], g2[2]);
      gl.drawArrays(gl.POINTS, 0, FOREGROUND_COUNT);
      gl.bindVertexArray(null);
    },
  };
}
