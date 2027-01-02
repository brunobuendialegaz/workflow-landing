import { createSky } from './layers/sky.js';
import { createStars } from './layers/stars.js';
import { createSkyChart } from './layers/sky-chart.js';
import { createSea } from './layers/sea.js';
import { createCloudForms } from './layers/cloud-forms.js';
import { createCloud } from './layers/cloud.js';
import { createForeground } from './layers/foreground.js';

/**
 * Estado de las nubes de mediodía en un fotograma.
 * @typedef {object} CloudFormState
 * @property {number} alpha  Opacidad de la capa (0..1)
 * @property {number} merge  Unión de las cuatro nubes (0..1)
 * @property {number} solo  Forma del paso separada (0..1)
 * @property {number} shapeA  Índice de paso anterior
 * @property {number} shapeB  Índice de paso actual
 * @property {number} shapeMix  Mezcla entre ambos (0..1)
 * @property {number} activeCorner  Esquina que se enciende (-1 ninguna)
 * @property {number} activeGain  Brillo de la esquina (0..1)
 * @property {boolean} reduced  Forma fija de poco movimiento
 */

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
 * @property {number} mix         Avance lineal de poseA a poseB (0..1)
 * @property {number} seed        Número de paso: varía el dibujo de cada transición
 * @property {import('./palette.js').PaletteRgb} palette  Colores de la escena activa en RGB
 * @property {boolean} narrow      Diseño en una columna (estrecho o vertical)
 * @property {number} edge         Borde de la máscara del texto (0..1; 1 = todo)
 * @property {number} bar          Altura de la barra de franjas en 0..1
 * @property {number} maxLum       Luminancia máxima del cielo bajo el texto
 * @property {import('../scenes/index.js').SkyChart | null} skyChart  Dibujo del cielo activo (o null)
 * @property {number} skyChartAlpha  Opacidad del dibujo del cielo (0..1)
 * @property {boolean} busy       Hay una transición en marcha
 * @property {boolean} showCloud  Dibuja las partículas de la figura
 * @property {[number, number]} absorb  Desvanecido al salir de poseA / llegar a poseB
 * @property {number} sunCover    Cuánto tapan las nubes el disco del sol (0..1)
 * @property {number} sunBoost    Destello del sol al entrar o salir (0..1)
 * @property {number} clipEdge    Borde real del texto para recortar las nubes
 * @property {number} clipTop     Borde superior de la sección de nubes (0..1)
 * @property {CloudFormState | null} cloudForms  Nubes de mediodía (o null)
 */

/** @typedef {{ draw: (state: RenderState) => void }} Layer */

/**
 * Crea las capas en orden de dibujo (de atrás hacia delante).
 * @param {WebGL2RenderingContext} gl
 * @param {readonly Float32Array[]} poses
 * @param {import('../scenes/index.js').CloudFormsData | null} cloudForms
 * @param {{ immediate?: boolean, onReady?: () => void }} [cloudOpts]
 */
export function createRenderer(gl, poses, cloudForms = null, cloudOpts = {}) {
  // Las nubes de mediodía van al final porque arrancan un cálculo asíncrono: si otra capa
  // lanza durante el arranque, nadie lo cancelaría. El orden de dibujo no cambia.
  const sky = createSky(gl);
  const stars = createStars(gl);
  const skyChart = createSkyChart(gl);
  const sea = createSea(gl);
  const cloud = createCloud(gl, poses);
  const foreground = createForeground(gl);
  const forms = createCloudForms(gl, cloudForms, cloudOpts);
  const layers = [sky, stars, skyChart, sea, forms, cloud, foreground];
  return {
    /** @param {RenderState} state */
    draw(state) {
      for (const layer of layers) layer.draw(state);
    },
    isCloudFormsReady: () => forms.isReady(),
    destroy: () => forms.destroy(),
  };
}
