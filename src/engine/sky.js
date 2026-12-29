import vertSrc from './shaders/sky.vert.glsl?raw';
import fragSrc from './shaders/sky.frag.glsl?raw';
import { createProgram } from './gl.js';

/** @typedef {{ top: string, bottom: string, accent: string }} SkyPalette */
/** @typedef {{ palette: SkyPalette, time: number, motion: number }} SkyDrawParams */

/**
 * Convierte un color hexadecimal a componentes 0..1.
 * @param {string} hex
 * @returns {[number, number, number]}
 */
export function hexToRgb(hex) {
  const value = parseInt(hex.replace('#', ''), 16);
  return [((value >> 16) & 255) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

/**
 * Dibuja el fondo con un triángulo que cubre toda la pantalla.
 * @param {WebGL2RenderingContext} gl
 * @returns {{ draw: (params: SkyDrawParams) => void }}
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
  };

  return {
    /** @param {SkyDrawParams} params */
    draw({ palette, time, motion }) {
      const top = hexToRgb(palette.top);
      const bottom = hexToRgb(palette.bottom);
      const accent = hexToRgb(palette.accent);
      gl.disable(gl.BLEND);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform3f(u.top, top[0], top[1], top[2]);
      gl.uniform3f(u.bottom, bottom[0], bottom[1], bottom[2]);
      gl.uniform3f(u.accent, accent[0], accent[1], accent[2]);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.motion, motion);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    },
  };
}
