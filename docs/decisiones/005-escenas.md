# 005 · Qué es una escena: datos con una o varias formas

**Problema.** Añadir o quitar una escena sin tocar las demás, incluido el relevo, que pasa por cuatro
estaciones.

**Opciones.**
- Cada escena dibuja lo suyo: máxima libertad, pero el código se repite y se mezcla con el motor.
- Una forma por escena: simple, pero el relevo obligaría a casos especiales en el motor.
- Cada escena describe una lista de formas (`poses`) y el motor solo mezcla dos seguidas.

**Elegida: lista de poses y una sola lista de escenas en `scenes/index.js`** (aprobada el 29-12-2026).

**Por qué.** El motor no distingue escenas y el orden vive en un único sitio. Los nombres de fichero
no llevan número, así que insertar no renombra nada.

**Qué perdemos.** Una escena no puede tener efectos propios. Si alguna los necesita, habrá que ampliar
el contrato a propósito.
