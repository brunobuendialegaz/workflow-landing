# 03 · El scroll mueve la historia

**Depende de:** 01.

**Objetivo.** Añadir la escena `summary` y que la nube pase de portátil a sobre al bajar.

**Leer.** `docs/ARQUITECTURA.md` (contrato y recorrido), `docs/decisiones/004` y `005`.

**Tocar.** `src/scroll/progress.js`, `tests/progress.test.js` (Vitest), `src/scenes/summary.js`,
`scenes/index.js`, `es.json`, `engine/cloud.js` y su shader, `main.js`.

**Terminado cuando.** La mezcla sigue al scroll en los dos sentidos; las alturas se miden (también al
cambiar el tamaño); las pruebas de `progress.js` pasan; añadir `summary` no ha tocado `laptop.js`.

**Cómo comprobarlo.** Vista previa: bajar y subir, y cambiar el ancho. `npm test`.

**Qué vas a aprender.** Separar un cálculo puro de lo que se ve, y probarlo sin navegador.

**Reto.** Añadir una prueba: con el scroll a mitad, ¿qué mezcla esperas?
