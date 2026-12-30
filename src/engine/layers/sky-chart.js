import lineVertSrc from '../shaders/chart-line.vert.glsl?raw';
import lineFragSrc from '../shaders/chart-line.frag.glsl?raw';
import pointVertSrc from '../shaders/chart-point.vert.glsl?raw';
import pointFragSrc from '../shaders/point.frag.glsl?raw';
import { createProgram } from '../gl.js';

/** @typedef {import('../renderer.js').Layer} Layer */
/** @typedef {import('../renderer.js').RenderState} RenderState */

/**
 * Capa del dibujo del cielo (constelaciones): líneas finas y puntos, con mezcla aditiva.
 * @param {WebGL2RenderingContext} gl
 * @returns {Layer}
 */
export function createSkyChart(gl) {
  const lineProgram = createProgram(gl, lineVertSrc, lineFragSrc);
  const pointProgram = createProgram(gl, pointVertSrc, pointFragSrc);
  const lineVao = gl.createVertexArray();
  const pointVao = gl.createVertexArray();
  const lineBuffer = gl.createBuffer();
  const pointBuffer = gl.createBuffer();
  if (!lineVao || !pointVao || !lineBuffer || !pointBuffer) {
    throw new Error('No se pudo crear la capa del cielo');
  }

  gl.bindVertexArray(lineVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(0, 1);
  gl.bindVertexArray(pointVao);
  gl.bindBuffer(gl.ARRAY_BUFFER, pointBuffer);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.bindVertexArray(null);
  gl.bindBuffer(gl.ARRAY_BUFFER, null);

  const uLine = {
    res: gl.getUniformLocation(lineProgram, 'uRes'),
    dpr: gl.getUniformLocation(lineProgram, 'uDpr'),
    parallax: gl.getUniformLocation(lineProgram, 'uParallax'),
    width: gl.getUniformLocation(lineProgram, 'uWidth'),
    color: gl.getUniformLocation(lineProgram, 'uColor'),
    alpha: gl.getUniformLocation(lineProgram, 'uAlpha'),
  };
  const uPoint = {
    dpr: gl.getUniformLocation(pointProgram, 'uDpr'),
    parallax: gl.getUniformLocation(pointProgram, 'uParallax'),
    color: gl.getUniformLocation(pointProgram, 'uColor'),
    alpha: gl.getUniformLocation(pointProgram, 'uAlpha'),
  };

  /** @type {import('../../scenes/index.js').SkyChart | null} */
  let uploaded = null;
  let lineCount = 0;
  let pointCount = 0;

  return {
    /** @param {RenderState} state */
    draw({ skyChart, skyChartAlpha, dpr, parallax, palette }) {
      if (!skyChart || skyChartAlpha <= 0.001) return;
      if (skyChart !== uploaded) {
        uploaded = skyChart;
        lineCount = skyChart.lines.length / 4;
        pointCount = skyChart.points.length / 4;
        gl.bindBuffer(gl.ARRAY_BUFFER, lineBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, skyChart.lines, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, pointBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, skyChart.points, gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, null);
      }
      const [g0, g1] = palette.glow;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

      if (lineCount > 0) {
        gl.useProgram(lineProgram);
        gl.bindVertexArray(lineVao);
        gl.uniform2f(uLine.res, gl.drawingBufferWidth, gl.drawingBufferHeight);
        gl.uniform1f(uLine.dpr, dpr);
        gl.uniform2f(uLine.parallax, parallax[0], parallax[1]);
        gl.uniform1f(uLine.width, 0.8);
        gl.uniform3f(uLine.color, g1[0], g1[1], g1[2]);
        gl.uniform1f(uLine.alpha, 0.42 * skyChartAlpha);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lineCount);
      }
      if (pointCount > 0) {
        gl.useProgram(pointProgram);
        gl.bindVertexArray(pointVao);
        gl.uniform1f(uPoint.dpr, dpr);
        gl.uniform2f(uPoint.parallax, parallax[0], parallax[1]);
        gl.uniform3f(uPoint.color, g0[0], g0[1], g0[2]);
        gl.uniform1f(uPoint.alpha, skyChartAlpha);
        gl.drawArrays(gl.POINTS, 0, pointCount);
      }
      gl.bindVertexArray(null);
    },
  };
}
