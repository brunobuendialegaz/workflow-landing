import vertSrc from '../shaders/sky.vert.glsl?raw';
import fragSrc from '../shaders/sky.frag.glsl?raw';
import { createProgram } from '../gl.js';
import { sunAt } from '../sky-arc.js';

/** @typedef {import('../renderer.js').Layer} Layer */
/** @typedef {import('../renderer.js').RenderState} RenderState */

/**
 * Dibuja el fondo: degradado, nubes, límite de brillo, sol y viñeta.
 * @param {WebGL2RenderingContext} gl
 * @returns {Layer}
 */
export function createSky(gl) {
  const program = createProgram(gl, vertSrc, fragSrc);
  const vao = gl.createVertexArray();
  if (!vao) throw new Error('No se pudo crear el VAO del cielo');
  const u = {
    top: gl.getUniformLocation(program, 'uTop'),
    mid: gl.getUniformLocation(program, 'uMid'),
    bottom: gl.getUniformLocation(program, 'uBottom'),
    accent: gl.getUniformLocation(program, 'uAccent'),
    sunCol: gl.getUniformLocation(program, 'uSunCol'),
    sun: gl.getUniformLocation(program, 'uSun'),
    aspect: gl.getUniformLocation(program, 'uAspect'),
    time: gl.getUniformLocation(program, 'uTime'),
    sunPower: gl.getUniformLocation(program, 'uSunPower'),
    clouds: gl.getUniformLocation(program, 'uClouds'),
    cloudForm: gl.getUniformLocation(program, 'uCloudForm'),
    cloudEdge: gl.getUniformLocation(program, 'uCloudEdge'),
    cloudWhite: gl.getUniformLocation(program, 'uCloudWhite'),
    drift: gl.getUniformLocation(program, 'uDrift'),
    narrow: gl.getUniformLocation(program, 'uNarrow'),
    edge: gl.getUniformLocation(program, 'uEdge'),
    bar: gl.getUniformLocation(program, 'uBar'),
    maxLum: gl.getUniformLocation(program, 'uMaxLum'),
    sunCover: gl.getUniformLocation(program, 'uSunCover'),
    sunBoost: gl.getUniformLocation(program, 'uSunBoost'),
  };

  // El avance de las nubes se acumula: multiplicar tiempo por velocidad daría saltos al cambiar de franja.
  let drift = 0;
  let last = 0;

  return {
    /** @param {RenderState} state */
    draw({ palette, time, aspect, narrow, edge, bar, maxLum, sunCover, sunBoost }) {
      const [sx, sy] = sunAt(palette.sunX, narrow);
      drift += (time - last) * palette.cloudEdge[2];
      last = time;
      gl.disable(gl.BLEND);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform3f(u.top, palette.top[0], palette.top[1], palette.top[2]);
      gl.uniform3f(u.mid, palette.mid[0], palette.mid[1], palette.mid[2]);
      gl.uniform3f(u.bottom, palette.bottom[0], palette.bottom[1], palette.bottom[2]);
      gl.uniform3f(u.accent, palette.accent[0], palette.accent[1], palette.accent[2]);
      gl.uniform3f(u.sunCol, palette.sunColor[0], palette.sunColor[1], palette.sunColor[2]);
      gl.uniform2f(u.sun, sx, sy);
      gl.uniform1f(u.aspect, aspect);
      gl.uniform1f(u.time, time);
      gl.uniform1f(u.sunPower, palette.sunPower);
      gl.uniform1f(u.clouds, palette.clouds);
      gl.uniform3f(u.cloudForm, palette.cloudForm[0], palette.cloudForm[1], palette.cloudForm[2]);
      gl.uniform2f(u.cloudEdge, palette.cloudEdge[0], palette.cloudEdge[1]);
      gl.uniform1f(u.cloudWhite, palette.cloudWhite);
      gl.uniform1f(u.drift, drift);
      gl.uniform1f(u.narrow, narrow ? 1 : 0);
      gl.uniform1f(u.edge, edge);
      gl.uniform1f(u.bar, bar);
      gl.uniform1f(u.maxLum, maxLum);
      gl.uniform1f(u.sunCover, sunCover);
      gl.uniform1f(u.sunBoost, sunBoost);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    },
  };
}
