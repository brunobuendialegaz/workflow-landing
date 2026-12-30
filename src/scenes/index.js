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
 * @property {number} stepDuration  Segundos por paso
 * @property {number} restDuration  Segundos de reposo al final de la vuelta
 */

/**
 * Estado del ciclo en un instante (lo calcula steps/cycle.js).
 * @typedef {object} CycleState
 * @property {number} step  Paso activo (0..n-1), -1 en reposo
 * @property {boolean} rest  Toda la figura encendida y sin cometa ni anillo
 * @property {'out' | 'back' | 'rest'} phase
 * @property {number} travel  Avance 0..1 por la ruta
 * @property {1 | -1} direction  Ida centro→nodo (+1) o vuelta (-1)
 * @property {number} comet  Brillo del cometa 0..1
 * @property {number} ring  Brillo del anillo 0..1
 * @property {number} ringAngle  Giro del anillo en radianes
 * @property {number} nodeGain  Brillo de nodos e hilos 0..1
 */

/**
 * Puntos vivos opcionales de una escena: brillo, cometa, anillo...
 * Escribe hasta MAX_LIVE_POINTS puntos (x, y, z, intensidad 0..1) en `out`.
 * @typedef {(out: Float32Array, input: { cycle: CycleState, mobile: boolean }) => number} LiveFn
 */

/**
 * Contrato de una escena.
 * @typedef {object} Scene
 * @property {string} id
 * @property {SkyColors} sky
 * @property {readonly PoseFn[]} poses
 * @property {CycleConfig} [cycle]
 * @property {LiveFn} [live]
 * @property {SkyChartData} [skyChart]
 */

// Franjas del día en orden. Para añadir o quitar una, edita solo esto.
export const slots = ['laptop', 'summary', 'request', 'relay', 'rules', 'care'];

// Única lista de escenas; el orden lo marca slots.
/** @type {Scene[]} */
const list = [laptop, summary, request, relay, rules, care];
export const scenes = list.sort((a, b) => slots.indexOf(a.id) - slots.indexOf(b.id));
