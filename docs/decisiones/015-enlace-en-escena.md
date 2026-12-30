# 015 · Enlace opcional en una escena

**Problema.** La última escena cierra con un enlace al repo, y el contrato de texto solo tenía título,
cuerpo y pasos.

**Opciones.**
- Un campo `link` (`label` y `href`) en `es.json`, que las plantillas pintan si existe.
- Un `<a>` escrito en `index.astro` solo para `care`.
- El enlace solo en la página «Más información».

**Elegida (30-12-2026): el campo en `es.json`.**

**Por qué.** La plantilla no conoce ninguna escena concreta: añadir, mover o quitar el enlace es
cambiar datos. `content/link.js` falla al compilar si el texto está vacío o la dirección no es https.

**Qué perdemos.** Una pieza más que validar, hoy para un solo enlace. En móvil los tres controles
ocupan dos filas.

**Sustituida (30-12-2026).** El enlace al código ya no cierra `care`: va arriba a la derecha, junto a la
marca, en todas las páginas. Las direcciones están en `page.links` de `es.json` y las escenas ya no
tienen campo `link`. Así se ve desde cualquier franja y en móvil no ocupa una segunda fila de botones.
