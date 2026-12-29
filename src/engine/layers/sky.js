import vertSrc from '../shaders/sky.vert.glsl?raw';
import fragSrc from '../shaders/sky.frag.glsl?raw';
import { createProgram } from '../gl.js';

/** @typedef {import('../renderer.js').Layer} Layer */
/** @typedef {import('../renderer.js').RenderState} RenderState */

/**
 * Dibuja el fondo con un triángulo que cubre toda la pantalla.
 * @param {WebGL2RenderingContext} gl
 * @returns {Layer}
 */
export function createSky(gl) {
  const program = createProgram(gl, vertSrc, fragSrc);
  const vao = gl.createVertexArray();
  if (!vao) throw new Error('No se pudo crear el VAO del cielo');
  const u = {
    top: gl.getUniformLocation(program, 'uTop'),
    bottom: gl.getUniformLocation(program, 'uBottom'),
    accent: gl.getUniformLocation(program, 'uAccent'),
    time: gl.getUniformLocation(program, 'uTime'),
    motion: gl.getUniformLocation(program, 'uMotion'),
    dawn: gl.getUniformLocation(program, 'uDawn'),
  };

  return {
    /** @param {RenderState} state */
    draw({ palette, time, motion }) {
      gl.disable(gl.BLEND);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform3f(u.top, palette.top[0], palette.top[1], palette.top[2]);
      gl.uniform3f(u.bottom, palette.bottom[0], palette.bottom[1], palette.bottom[2]);
      gl.uniform3f(u.accent, palette.accent[0], palette.accent[1], palette.accent[2]);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.motion, motion);
      gl.uniform1f(u.dawn, palette.sparkle);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    },
  };
}
