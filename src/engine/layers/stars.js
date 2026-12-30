import vertSrc from '../shaders/stars.vert.glsl?raw';
import fragSrc from '../shaders/point.frag.glsl?raw';
import { createProgram } from '../gl.js';

/** @typedef {import('../renderer.js').Layer} Layer */
/** @typedef {import('../renderer.js').RenderState} RenderState */

const STAR_COUNT = 320;

/**
 * Capa de estrellas del cielo.
 * @param {WebGL2RenderingContext} gl
 * @returns {Layer}
 */
export function createStars(gl) {
  const program = createProgram(gl, vertSrc, fragSrc);
  const vao = gl.createVertexArray();
  if (!vao) throw new Error('No se pudo crear el VAO de las estrellas');
  const u = {
    time: gl.getUniformLocation(program, 'uTime'),
    dpr: gl.getUniformLocation(program, 'uDpr'),
    parallax: gl.getUniformLocation(program, 'uParallax'),
    glow0: gl.getUniformLocation(program, 'uGlow0'),
    glow1: gl.getUniformLocation(program, 'uGlow1'),
    stars: gl.getUniformLocation(program, 'uStars'),
  };

  return {
    /** @param {RenderState} state */
    draw({ time, dpr, parallax, palette }) {
      if (palette.stars <= 0.001) return;
      const [g0, g1] = palette.glow;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform2f(u.parallax, parallax[0], parallax[1]);
      gl.uniform3f(u.glow0, g0[0], g0[1], g0[2]);
      gl.uniform3f(u.glow1, g1[0], g1[1], g1[2]);
      gl.uniform1f(u.stars, palette.stars);
      gl.drawArrays(gl.POINTS, 0, STAR_COUNT);
      gl.bindVertexArray(null);
    },
  };
}
