# 008 · Varias capas en un mismo lienzo

**Problema.** El lienzo pasa de dos capas (cielo y portátil) a cinco, y `main.js` llama a cada una a
mano.

**Opciones.**
- Lista de capas: cada una es un fichero con la misma forma y un solo sitio decide el orden.
- A mano en `main.js`: todo a la vista, pero el fichero pasa de 200 líneas.
- Capa genérica configurada con datos: repite menos, pero la figura, que sube sus puntos, no encaja.

**Elegida: lista de capas** (`engine/layers/` y `engine/renderer.js`; aprobada el 29-12-2026).

**Por qué.** Añadir o quitar una capa es un fichero y una línea, y `main.js` se queda con medir, leer
el dedo y llevar el bucle.

**Qué perdemos.** Para seguir un fotograma hay que pasar por un fichero más, y todas las capas reciben
el mismo objeto de estado aunque usen solo una parte.
