import laptop from './laptop.js';
import summary from './summary.js';
import request from './request.js';
import relay from './relay.js';
import rules from './rules.js';
import care from './care.js';

/**
 * @typedef {object} CloudShape
 * @property {readonly [number, number]} scale  Frecuencia horizontal y vertical: más alta, nube más pequeña
 * @property {number} cover  Umbral del ruido: más bajo, más nubes
 * @property {number} soft  Anchura del borde difuso
 * @property {number} tilt  Inclinación de los jirones
 * @property {number} speed  Velocidad del viento
 * @property {number} [white]  0..1: nubes más blancas, para una franja que las quiera luminosas
 */

/**
 * Forma del primer plano de cada franja.
 * @typedef {'dew' | 'dust' | 'seeds' | 'flare' | 'birds' | 'fireflies'} Front
 */

/**
 * Colores y datos del cielo de una escena.
 * @typedef {object} SkyColors
 * @property {Front} front
 * @property {string} top
 * @property {string} mid
 * @property {string} bottom
 * @property {string} accent
 * @property {readonly [string, string, string]} glow
 * @property {{ x: number, power: number, color: string }} sun
 * @property {number} clouds  Nubes (0..1)
 * @property {CloudShape} cloudShape  Tipo de nube
 * @property {number} stars  Estrellas (0..1)
 */

/**
 * Genera una forma como lista plana de puntos (x, y, z, tono).
 * @typedef {(count: number, seed: number) => Float32Array} PoseFn
 */

/**
 * Estrella de un dibujo del cielo, en coordenadas ecuatoriales.
 * @typedef {object} SkyStar
 * @property {string} id
 * @property {number} ra  Ascensión recta en horas
 * @property {number} dec  Declinación en grados
 * @property {number} mag  Magnitud aparente
 */

/**
 * Datos de un dibujo del cielo: estrellas, líneas y cómo encajarlo.
 * @typedef {object} SkyChartData
 * @property {readonly SkyStar[]} stars
 * @property {readonly (readonly [string, string])[]} links
 * @property {readonly [string, string]} span  Estrellas que marcan el tamaño del dibujo
 * @property {number} minPx
 * @property {number} maxPx
 * @property {{ columns: number, narrow: number }} hours  Hora sidérea por diseño
 */

/**
 * Dibujo del cielo ya colocado en pantalla (lo produce engine/sky-chart.js).
 * @typedef {object} SkyChart
 * @property {Float32Array} points
 * @property {Float32Array} lines
 */

/**
 * Ciclo de animación continua de una escena.
 * @typedef {object} CycleConfig
 * @property {readonly string[]} ids  Orden de los pasos; su longitud es cuántos hay
 * @property {number} gatherDuration  Segundos en que aparecen las cuatro nubes
 * @property {number} mergeDuration  Segundos hasta fundirse y tapar el sol
 * @property {readonly number[]} stepDurations  Segundos de cada paso
 * @property {number} splitDuration  Segundos hasta separarse otra vez
 */

/**
 * Estado del ciclo en un instante (lo calcula steps/cycle.js).
 * @typedef {object} CycleState
 * @property {number} step  Paso activo (0..n-1) o -1
 * @property {boolean} rest  Sin paso activo (fundir, separar o reposo)
 * @property {number} hintStep  Paso que enseña la tarjeta en reposo
 * @property {'gather' | 'merge' | 'step' | 'split'} phase
 * @property {number} merge  Unión de las cuatro nubes (0..1)
 * @property {number} solo  Forma del paso separada del centro (0..1)
 * @property {number} shapeA  Índice del paso anterior
 * @property {number} shapeB  Índice del paso actual
 * @property {number} shapeMix  Mezcla de shapeA a shapeB (0..1)
 * @property {number} activeCorner  Esquina que se enciende (-1 ninguna)
 * @property {number} activeGain  Brillo de la esquina activa (0..1)
 * @property {boolean} reduced  Sin movimiento: nubes fijas
 */

/**
 * Datos de las nubes de mediodía: trazos SVG de cada forma y cómo se reparten.
 * @typedef {object} CloudFormsData
 * @property {readonly string[]} shapes  Trazos SVG de la textura (4 celdas)
 * @property {number} coordinator  Celda del coordinador (Claude Code)
 * @property {readonly number[]} corners  Celda de cada esquina (0 arriba-izq, 1 arriba-der, 2 abajo-der, 3 abajo-izq)
 * @property {readonly number[]} steps  Celda de la forma de cada paso
 */

/**
 * Contrato de una escena.
 * @typedef {object} Scene
 * @property {string} id
 * @property {SkyColors} sky
 * @property {readonly PoseFn[]} poses
 * @property {CycleConfig} [cycle]
 * @property {CloudFormsData} [cloudForms]
 * @property {SkyChartData} [skyChart]
 */

// Franjas del día en orden. Para añadir o quitar una, edita solo esto.
export const slots = ['laptop', 'summary', 'request', 'relay', 'rules', 'care'];

// Única lista de escenas; el orden lo marca slots.
/** @type {Scene[]} */
const list = [laptop, summary, request, relay, rules, care];
export const scenes = list.sort((a, b) => slots.indexOf(a.id) - slots.indexOf(b.id));
