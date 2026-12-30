import vertSrc from '../shaders/cloud-forms.vert.glsl?raw';
import fragSrc from '../shaders/cloud-forms.frag.glsl?raw';
import noiseSrc from '../shaders/noise.glsl?raw';
import { createProgram } from '../gl.js';
import { sunAt } from '../sky-arc.js';
import { SDF_CELL, SDF_SPREAD, scheduleSdfAtlas } from '../sdf.js';

// Largo máximo de un rayo: el mismo que sale de `reach` en el shader.
const RAY_REACH = 4.4;

/** @typedef {import('../renderer.js').Layer} Layer */
/** @typedef {import('../renderer.js').RenderState} RenderState */

/**
 * Nubes de mediodía: cuatro formas SDF, unión, forma de paso y coordinador.
 * La textura se calcula después de cargar, una celda por turno.
 * @param {WebGL2RenderingContext} gl
 * @param {import('../../scenes/index.js').CloudFormsData | null} config
 * @param {{ immediate?: boolean, onReady?: () => void }} [options]
 * @returns {{ draw: (state: RenderState) => void, isReady: () => boolean, destroy: () => void }}
 */
export function createCloudForms(gl, config, { immediate = false, onReady } = {}) {
  if (!config) {
    return { draw() {}, isReady: () => true, destroy() {} };
  }
  const program = createProgram(gl, vertSrc, fragSrc.replace('//#include noise', noiseSrc));
  const vao = gl.createVertexArray();
  const tex = gl.createTexture();
  if (!vao || !tex) throw new Error('No se pudo crear la capa de nubes');
  const cells = Math.max(1, config.shapes.length);
  const width = cells * SDF_CELL;
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(
    gl.TEXTURE_2D, 0, gl.R16F, width, SDF_CELL, 0, gl.RED, gl.FLOAT,
    new Float32Array(width * SDF_CELL).fill(SDF_SPREAD)
  );
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  let ready = false;
  const cancel = scheduleSdfAtlas(config.shapes, {
    immediate,
    onCell(index, data) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texSubImage2D(
        gl.TEXTURE_2D, 0, index * SDF_CELL, 0, SDF_CELL, SDF_CELL,
        gl.RED, gl.FLOAT, data
      );
    },
    onDone() {
      ready = true;
      onReady?.();
    },
  });

  const u = {
    sdf: gl.getUniformLocation(program, 'uSdf'),
    offset: gl.getUniformLocation(program, 'uOffset'),
    scale: gl.getUniformLocation(program, 'uScale'),
    extent: gl.getUniformLocation(program, 'uExtent'),
    sunCol: gl.getUniformLocation(program, 'uSunCol'),
    time: gl.getUniformLocation(program, 'uTime'),
    has: gl.getUniformLocation(program, 'uHas'),
    merge: gl.getUniformLocation(program, 'uMerge'),
    solo: gl.getUniformLocation(program, 'uSolo'),
    act: gl.getUniformLocation(program, 'uAct'),
    actGain: gl.getUniformLocation(program, 'uActGain'),
    reduced: gl.getUniformLocation(program, 'uReduced'),
    corners: gl.getUniformLocation(program, 'uCorners'),
    coord: gl.getUniformLocation(program, 'uCoord'),
    sa: gl.getUniformLocation(program, 'uSa'),
    sb: gl.getUniformLocation(program, 'uSb'),
    sk: gl.getUniformLocation(program, 'uSk'),
    narrow: gl.getUniformLocation(program, 'uNarrow'),
    clipEdge: gl.getUniformLocation(program, 'uClipEdge'),
    clipTop: gl.getUniformLocation(program, 'uClipTop'),
    bar: gl.getUniformLocation(program, 'uBar'),
  };
  const corners = [0, 0, 0, 0];
  for (let i = 0; i < 4; i++) corners[i] = config.corners[i] ?? 0;

  return {
    isReady: () => ready,
    /** @param {RenderState} state */
    draw(state) {
      const cf = state.cloudForms;
      if (!ready || !cf || cf.alpha <= 0.001) return;
      const [ux, uy] = sunAt(state.palette.sunX, state.narrow);
      const rayW = cf.reduced ? 0.35 : cf.merge * cf.merge * cf.alpha;
      const [ex, ey] = rayW > 0.001 ? [RAY_REACH, RAY_REACH] : [1.16, 1.0];
      const col = state.palette.sunColor;
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(u.sdf, 0);
      gl.uniform2f(u.offset, ux * 2 - 1, uy * 2 - 1);
      gl.uniform2f(u.scale, state.scale[0], state.scale[1]);
      gl.uniform2f(u.extent, ex, ey);
      gl.uniform3f(u.sunCol, col[0], col[1], col[2]);
      gl.uniform1f(u.time, state.time);
      gl.uniform1f(u.has, cf.alpha);
      gl.uniform1f(u.merge, cf.merge);
      gl.uniform1f(u.solo, cf.solo);
      gl.uniform1f(u.act, cf.activeCorner);
      gl.uniform1f(u.actGain, cf.activeGain);
      gl.uniform1f(u.reduced, cf.reduced ? 1 : 0);
      gl.uniform4f(u.corners, corners[0], corners[1], corners[2], corners[3]);
      gl.uniform1f(u.coord, config.coordinator);
      gl.uniform1f(u.sa, config.steps[cf.shapeA] ?? 0);
      gl.uniform1f(u.sb, config.steps[cf.shapeB] ?? 0);
      gl.uniform1f(u.sk, cf.shapeMix);
      gl.uniform1f(u.narrow, state.narrow ? 1 : 0);
      gl.uniform1f(u.clipEdge, state.clipEdge);
      gl.uniform1f(u.clipTop, state.clipTop);
      gl.uniform1f(u.bar, state.bar);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindVertexArray(null);
    },
    destroy() {
      cancel();
      gl.deleteTexture(tex);
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
  };
}
