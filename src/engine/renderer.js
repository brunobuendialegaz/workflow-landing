import { createSky } from './layers/sky.js';
import { createStars } from './layers/stars.js';
import { createSea } from './layers/sea.js';
import { createCloud } from './layers/cloud.js';
import { createForeground } from './layers/foreground.js';

/**
 * Estado de un fotograma que reciben todas las capas.
 * @typedef {object} RenderState
 * @property {number} time        Segundos acumulados (en pausa si oculta o motion === 0)
 * @property {number} motion      1 normal, 0 con prefers-reduced-motion
 * @property {number} form        Montaje inicial (0..1; 1 siempre si motion === 0)
 * @property {number} dpr         devicePixelRatio limitado a 1.5
 * @property {number} aspect      width / height en px CSS
 * @property {[number, number]} parallax  Inclinación suavizada en NDC (-1..1)
 * @property {[number, number]} touch     Posición del dedo/ratón en NDC (-1..1; inicia en [9, 9])
 * @property {number} push        Empuje suavizado (0..1)
 * @property {[number, number]} offset    Centro de la figura en NDC
 * @property {[number, number]} scale     Escala de la figura en NDC
 * @property {number} pointSize   Tamaño base del punto en px CSS
 * @property {number} count       Puntos de la figura (5000 móvil / 14000 escritorio)
 * @property {number} poseA       Índice de la primera pose en la lista plana
 * @property {number} poseB       Índice de la segunda pose en la lista plana
 * @property {number} mix         Mezcla de poseB sobre poseA (0..1)
 * @property {number} spread      Dispersión en remolino (0..1)
 * @property {number} turn        Avance de la transición (0..1; solo crece)
 * @property {number} swirlDir    Sentido del remolino: 1 o -1
 * @property {import('./palette.js').PaletteRgb} palette  Colores de la escena activa en RGB
 */

/** @typedef {{ draw: (state: RenderState) => void }} Layer */

/**
 * Crea las capas en orden de dibujo (de atrás hacia delante).
 * @param {WebGL2RenderingContext} gl
 * @param {readonly Float32Array[]} poses
 * @returns {{ draw: (state: RenderState) => void }}
 */
export function createRenderer(gl, poses) {
  const layers = [
    createSky(gl),
    createStars(gl),
    createSea(gl),
    createCloud(gl, poses),
    createForeground(gl),
  ];
  return {
    /** @param {RenderState} state */
    draw(state) {
      for (const layer of layers) layer.draw(state);
    },
  };
}
