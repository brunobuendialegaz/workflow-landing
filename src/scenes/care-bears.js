// Datos de las Osas Mayor y Menor en el cielo de `care`; los encaja `engine/sky-chart.js`.
/** @type {import('./index.js').SkyChartData} */
export const BEARS = {
  stars: [
    { id: 'dub', ra: 11.062, dec: 61.75, mag: 1.8 },
    { id: 'mer', ra: 11.031, dec: 56.38, mag: 2.4 },
    { id: 'phe', ra: 11.897, dec: 53.69, mag: 2.4 },
    { id: 'meg', ra: 12.257, dec: 57.03, mag: 3.3 },
    { id: 'ali', ra: 12.9, dec: 55.96, mag: 1.8 },
    { id: 'miz', ra: 13.399, dec: 54.93, mag: 2.2 },
    { id: 'alk', ra: 13.792, dec: 49.31, mag: 1.9 },
    { id: 'pol', ra: 2.53, dec: 89.26, mag: 2 },
    { id: 'yil', ra: 17.537, dec: 86.59, mag: 4.4 },
    { id: 'eps', ra: 16.766, dec: 82.04, mag: 4.2 },
    { id: 'zet', ra: 15.734, dec: 77.79, mag: 4.3 },
    { id: 'eta', ra: 16.292, dec: 75.76, mag: 5 },
    { id: 'phk', ra: 15.345, dec: 71.83, mag: 3 },
    { id: 'koc', ra: 14.845, dec: 74.16, mag: 2.1 },
  ],
  links: [
    ['dub', 'mer'],
    ['mer', 'phe'],
    ['phe', 'meg'],
    ['meg', 'dub'],
    ['meg', 'ali'],
    ['ali', 'miz'],
    ['miz', 'alk'],
    ['pol', 'yil'],
    ['yil', 'eps'],
    ['eps', 'zet'],
    ['zet', 'koc'],
    ['koc', 'phk'],
    ['phk', 'eta'],
    ['eta', 'zet'],
  ],
  span: ['mer', 'alk'],
  minPx: 80,
  maxPx: 220,
  // Reto: cambia la hora sidérea y el cielo gira. En pantallas estrechas, algunas horas
  // hacen que las Osas no quepan y desaparezcan.
  hours: { columns: 0.75, narrow: 6.75 },
};
