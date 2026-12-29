# 04b · Índice de franjas y «Más información»

**Depende de:** 04.

**Objetivo.** En el ordenador, una lista con las seis franjas del guion (sin horas); pulsar una lleva a
ella y las que aún no existen salen apagadas. En móvil, puntos de posición. Un botón «Más
información» abre una página propia de la escena, con scroll normal.

**Leer.** `docs/decisiones/010`, `docs/BRIEF.md` (guion), `docs/ARQUITECTURA.md`.

**Lo que ya hay.** Cambiar el `#` de la dirección (`#summary`) ya lanza la transición (`onHash` en
`src/main.js`), así que el índice pueden ser enlaces. Hoy el texto va a la izquierda y la figura a la
derecha: hay que hacer sitio a la lista.

**Terminado cuando.** La lista está fija en pantalla (no se va ni parpadea durante la transición), se ve
claramente cuál está seleccionada y la marca se desliza con fluidez de una a otra, también si saltas
varias; funciona con ratón y teclado; cada escena existente
tiene su página, a la que se llega y desde la que se vuelve a la misma escena. El diseño y el
contenido de cada página se deciden después, en tareas propias.

**Cómo comprobarlo.** Vista previa en escritorio y móvil, `npm test`.

**Qué vas a aprender.** Varias páginas en Astro y una navegación generada desde una lista.

**Reto.** Cambiar el orden o el aspecto de la lista tocando solo sus estilos.
