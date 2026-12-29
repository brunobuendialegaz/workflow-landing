import vertSrc from './shaders/cloud.vert.glsl?raw';
import fragSrc from './shaders/cloud.frag.glsl?raw';
import { createProgram } from './gl.js';
import { hexToRgb } from './sky.js';

/** @typedef {object} CloudDrawParams
 * @property {number} count
 * @property {[number, number]} offset
 * @property {[number, number]} scale
 * @property {number} pointSize
 * @property {number} time
 * @property {number} motion
 * @property {string} accent
 */

/**
 * Sube una pose a la tarjeta gráfica y la dibuja como nube de puntos.
 * @param {WebGL2RenderingContext} gl
 * @param {Float32Array} points
 * @returns {{ draw: (params: CloudDrawParams) => void }}
 */
export function createCloud(gl, points) {
  const program = createProgram(gl, vertSrc, fragSrc);
  const vao = gl.createVertexArray();
  if (!vao) throw new Error('No se pudo crear el VAO de la nube');
  const buffer = gl.createBuffer();
  if (!buffer) throw new Error('No se pudo crear el buffer de la nube');

  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);

  const u = {
    offset: gl.getUniformLocation(program, 'uOffset'),
    scale: gl.getUniformLocation(program, 'uScale'),
    pointSize: gl.getUniformLocation(program, 'uPointSize'),
    time: gl.getUniformLocation(program, 'uTime'),
    motion: gl.getUniformLocation(program, 'uMotion'),
    accent: gl.getUniformLocation(program, 'uAccent'),
  };

  return {
    /** @param {CloudDrawParams} params */
    draw({ count, offset, scale, pointSize, time, motion, accent }) {
      const rgb = hexToRgb(accent);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform2f(u.offset, offset[0], offset[1]);
      gl.uniform2f(u.scale, scale[0], scale[1]);
      gl.uniform1f(u.pointSize, pointSize);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.motion, motion);
      gl.uniform3f(u.accent, rgb[0], rgb[1], rgb[2]);
      gl.drawArrays(gl.POINTS, 0, count);
      gl.bindVertexArray(null);
    },
  };
}
