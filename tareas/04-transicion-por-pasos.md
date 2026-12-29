# 04 · Un toque, una transición

**Depende de:** 03.

**Objetivo.** Un toque (rueda, dedo, flechas) lleva a la escena siguiente o anterior: el texto se
va, los puntos se deshacen con suavidad y cada uno a su aire, el cielo cambia de color, los puntos forman
la figura nueva y aparece el texto.

**Leer.** `docs/decisiones/010`, `docs/BRIEF.md` (guion), `docs/ARQUITECTURA.md`.

**Terminado cuando.** Un toque avanza una sola escena y los de más se ignoran mientras dura; funciona
con rueda, panel táctil, dedo y teclado; la mañana es un amanecer azul con destellos grises y dorados
y el texto se lee; sin JS, sin WebGL o con poco movimiento la página se recorre con scroll normal y
todo el texto está visible.

**Cómo comprobarlo.** Vista previa en escritorio y móvil, `npm run check` y `npm test`.

**Qué vas a aprender.** Animar por tiempo en lugar de por posición, como una `transition` de CSS que
dispara un cambio de clase.

**Reto.** Cambiar la duración de una fase y cuánto se desvían los puntos, y decidir cuál convence.
