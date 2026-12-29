# 009 · Del scroll a la figura

> Sustituida por [010](010-un-toque-una-transicion.md).

**Problema.** Convertir el scroll en "forma A, forma B y cuánto de cada una", decidir cuándo cambia la
figura y dónde se miden las secciones.

**Cuándo cambia la figura.**
- Reposo en los extremos de cada tramo y suavizado en medio.
- Lineal: cada píxel de scroll cambia lo mismo.

**Dónde se mide.**
- Un fichero `scroll/measure.js` que lee el DOM.
- Dentro de `main.js`.

**Elegidas: reposo con suavizado, y `scroll/measure.js`** (aprobadas el 29-12-2026).

**Por qué.** Con reposo se lee con la figura quieta, y la barra del navegador del móvil no la deja a
medio formar. Medir aparte deja `progress.js` sin DOM, así que se prueba sin navegador, y `main.js`
solo conecta las piezas.

**Qué perdemos.** El scroll no responde en los extremos de cada tramo. Hay un fichero más.

**Detalle.** La figura sale en la última pantalla de su sección: si una sección es más alta, la figura
espera quieta (o recorre sus propias poses) hasta entonces. Con poco movimiento cambia de golpe.
