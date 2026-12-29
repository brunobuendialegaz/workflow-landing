import vertSrc from '../shaders/cloud.vert.glsl?raw';
import fragSrc from '../shaders/point.frag.glsl?raw';
import { createProgram } from '../gl.js';
import { DRIFT_STRENGTH } from '../../steps/transition.js';
import { MAX_LIVE_POINTS } from '../frame.js';

/** @typedef {import('../renderer.js').Layer} Layer */
/** @typedef {import('../renderer.js').RenderState} RenderState */

/**
 * Sube las poses a la tarjeta gráfica y dibuja la mezcla entre dos de ellas.
 * Si hay puntos vivos, los dibuja después en un segundo pase con el mismo shader.
 * @param {WebGL2RenderingContext} gl
 * @param {readonly Float32Array[]} poses
 * @returns {Layer}
 */
export function createCloud(gl, poses) {
  const program = createProgram(gl, vertSrc, fragSrc);
  const vao = gl.createVertexArray();
  if (!vao) throw new Error('No se pudo crear el VAO de la nube');
  const liveBuffer = gl.createBuffer();
  if (!liveBuffer) throw new Error('No se pudo crear el buffer de puntos vivos');
  /** @type {WebGLBuffer[]} */
  const buffers = [];

  gl.bindVertexArray(vao);
  for (const points of poses) {
    const buffer = gl.createBuffer();
    if (!buffer) throw new Error('No se pudo crear el buffer de la nube');
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    buffers.push(buffer);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, liveBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, MAX_LIVE_POINTS * 16, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.enableVertexAttribArray(1);
  gl.bindVertexArray(null);

  const u = {
    time: gl.getUniformLocation(program, 'uTime'),
    motion: gl.getUniformLocation(program, 'uMotion'),
    form: gl.getUniformLocation(program, 'uForm'),
    dpr: gl.getUniformLocation(program, 'uDpr'),
    offset: gl.getUniformLocation(program, 'uOffset'),
    scale: gl.getUniformLocation(program, 'uScale'),
    pointSize: gl.getUniformLocation(program, 'uPointSize'),
    parallax: gl.getUniformLocation(program, 'uParallax'),
    touch: gl.getUniformLocation(program, 'uTouch'),
    push: gl.getUniformLocation(program, 'uPush'),
    mix: gl.getUniformLocation(program, 'uMix'),
    seed: gl.getUniformLocation(program, 'uSeed'),
    drift: gl.getUniformLocation(program, 'uDrift'),
    glow0: gl.getUniformLocation(program, 'uGlow0'),
    glow1: gl.getUniformLocation(program, 'uGlow1'),
    glow2: gl.getUniformLocation(program, 'uGlow2'),
    live: gl.getUniformLocation(program, 'uLive'),
  };

  return {
    /** @param {RenderState} state */
    draw({
      count, offset, scale, pointSize, time, motion, form, dpr, parallax, touch, push,
      poseA, poseB, mix, seed, palette, livePoints, liveCount, liveAlpha,
    }) {
      const [g0, g1, g2] = palette.glow;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[poseA]);
      gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[poseB]);
      gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.motion, motion);
      gl.uniform1f(u.form, form);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform2f(u.offset, offset[0], offset[1]);
      gl.uniform2f(u.scale, scale[0], scale[1]);
      gl.uniform1f(u.pointSize, pointSize);
      gl.uniform2f(u.parallax, parallax[0], parallax[1]);
      gl.uniform2f(u.touch, touch[0], touch[1]);
      gl.uniform1f(u.push, push);
      gl.uniform1f(u.mix, mix);
      gl.uniform1f(u.seed, seed % 32);
      gl.uniform1f(u.drift, DRIFT_STRENGTH);
      gl.uniform3f(u.glow0, g0[0], g0[1], g0[2]);
      gl.uniform3f(u.glow1, g1[0], g1[1], g1[2]);
      gl.uniform3f(u.glow2, g2[0], g2[1], g2[2]);
      gl.uniform1f(u.live, 0);
      gl.drawArrays(gl.POINTS, 0, count);

      if (livePoints && liveCount > 0 && liveAlpha > 0) {
        const n = Math.min(liveCount, MAX_LIVE_POINTS);
        gl.bindBuffer(gl.ARRAY_BUFFER, liveBuffer);
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, livePoints, 0, n * 4);
        gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
        gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
        gl.uniform1f(u.mix, 0);
        gl.uniform1f(u.form, 1);
        gl.uniform1f(u.live, liveAlpha);
        gl.drawArrays(gl.POINTS, 0, n);
      }
      gl.bindVertexArray(null);
    },
  };
}
