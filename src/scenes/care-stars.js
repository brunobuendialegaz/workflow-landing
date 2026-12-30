// Datos de la constelación de `care`; los dibuja `care.js`.
/** @typedef {{ id: string, x: number, y: number, z: number, radius: number, tone: number }} Star */
/** @typedef {{ from: string, to: string, tone: number }} Line */

// Constelación «ciclo de cuatro». Reto: cambia estas estrellas y líneas por las tuyas.
/** @type {readonly Star[]} */
export const STARS = [
  { id: 'approval', x: 0.06, y: 0.04, z: 0.12, radius: 0.105, tone: 1 },
  { id: 'watch', x: -0.1, y: 0.62, z: 0.02, radius: 0.06, tone: 0.85 },
  { id: 'copy', x: 0.66, y: 0.12, z: 0, radius: 0.06, tone: 0.85 },
  { id: 'log', x: 0.12, y: -0.6, z: 0.03, radius: 0.06, tone: 0.85 },
  { id: 'review', x: -0.64, y: -0.1, z: -0.02, radius: 0.06, tone: 0.85 },
  { id: 'note', x: -0.3, y: 0.36, z: -0.06, radius: 0.03, tone: 0.62 },
  { id: 'backup', x: 0.38, y: 0.4, z: -0.08, radius: 0.026, tone: 0.58 },
  { id: 'check', x: 0.4, y: -0.34, z: -0.05, radius: 0.028, tone: 0.6 },
  { id: 'alert', x: -0.34, y: -0.38, z: -0.04, radius: 0.024, tone: 0.56 },
  { id: 'tidy', x: -0.06, y: -0.26, z: -0.07, radius: 0.022, tone: 0.54 },
];

/** @type {readonly Line[]} */
export const LINES = [
  { from: 'watch', to: 'copy', tone: 0.3 },
  { from: 'copy', to: 'log', tone: 0.3 },
  { from: 'log', to: 'review', tone: 0.3 },
  { from: 'review', to: 'watch', tone: 0.3 },
  { from: 'approval', to: 'watch', tone: 0.2 },
  { from: 'approval', to: 'copy', tone: 0.2 },
  { from: 'approval', to: 'log', tone: 0.2 },
  { from: 'approval', to: 'review', tone: 0.2 },
  { from: 'watch', to: 'note', tone: 0.14 },
  { from: 'log', to: 'check', tone: 0.14 },
];
