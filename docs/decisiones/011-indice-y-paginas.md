# 011 · Barra de franjas y una página por escena

**Problema.** Hay que ver en qué momento del día estás, saltar a otro y abrir «Más información».

**Opciones.**
- Índice: lista en el borde derecho, en el izquierdo o barra inferior.
- Páginas: una plantilla que genera todas o un fichero por escena.
- Orden de las seis franjas: junto a la lista de escenas o en los textos.

**Elegida** (aprobada el 29-12-2026):
- Barra inferior; en móvil, puntos. La marca es de cristal y no hay sombras (pedido al verla).
- Una plantilla, `pages/[scene].astro`.
- El orden vive en `slots` (`scenes/index.js`) y los nombres en `es.json` (`moments`).

**Por qué.** La barra deja texto y figura como estaban y se lee como una línea de tiempo. Con la
plantilla, una escena nueva tiene página sin copiar nada. La barra es HTML y CSS con enlaces: funciona
aunque no arranque el motor.

**Qué perdemos.** La barra quita altura en pantallas bajas. En modo pasos el `#` se sustituye en vez de
acumularse, así que Atrás no recorre las franjas visitadas. Sin velo, en móvil el mar de puntos pasa
entre las letras. Una página con diseño propio necesitará su componente.
