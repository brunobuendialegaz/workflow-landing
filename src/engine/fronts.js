/** @typedef {import('../scenes/index.js').Front} Front */

// Única fuente del orden: el índice en esta lista es uKind en el shader.
/** @type {readonly Front[]} */
export const FRONTS = ['dew', 'dust', 'seeds', 'flare', 'birds', 'fireflies'];

/**
 * Pesos (0/1) de cada primer plano para una escena. Falla si falta o no existe.
 * @param {Front | string | undefined} name
 * @returns {number[]}
 */
export function frontWeights(name) {
  if (typeof name !== 'string') throw new Error('Falta el primer plano de la escena');
  const index = FRONTS.findIndex((front) => front === name);
  if (index < 0) throw new Error(`Primer plano desconocido: ${name}`);
  return FRONTS.map((_, i) => (i === index ? 1 : 0));
}
