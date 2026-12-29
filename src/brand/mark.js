// El logo «bbd»: tres fichas con una esquina en punta (b, b, d) y un punto.
// Única copia del dibujo: la usan Brand.astro y scripts/icons.js.

// Ficha «b» desde su esquina en punta: arriba a la izquierda.
const B = 'h7a7 7 0 0 1 7 7a7 7 0 0 1-7 7a7 7 0 0 1-7-7z';

export const viewBox = '0 0 31 31';
export const tiles = [`M0 0${B}`, `M17 0${B}`, 'M14 17v7a7 7 0 0 1-7 7a7 7 0 0 1-7-7a7 7 0 0 1 7-7z'];
export const dot = { cx: 24, cy: 24, r: 5 };

export const ink = '#f2efe9';
export const dotColor = '#ff9248';
