# 09b · El cielo del día: sol, color, nubes y estrellas

**Depende de:** 09.

**Objetivo.** Cada franja tiene su cielo y un sol que va de una a otra por un arco.

**Leer.** `docs/decisiones/016`, la demo `docs/demos/016-cielo-del-dia.html`, `docs/ARQUITECTURA.md`,
`src/engine/`, `src/scenes/`.

**Tocar.** El cielo de cada escena, `sky` y `stars` (capa y shader). El mar se queda: solo se atenúa
bajo el texto. Las figuras, el primer plano y las Osas (09e) no.

**Terminado cuando.** Se ven los seis cielos, el sol sigue el arco al cambiar de franja, el texto se
lee en escritorio y móvil, funcionan poco movimiento y sin WebGL, y se mantienen los 60 fotogramas.

**Cómo comprobarlo.** Vista previa en escritorio y móvil, `?debug=1`.

**Qué vas a aprender.** Qué hace un shader y cómo da carácter a un fondo.

**Reto.** Mover el sol de una franja cambiando un número y describir qué pasa.
