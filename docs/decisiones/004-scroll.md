# 004 · Scroll y animación: nativo primero

> Sustituida por [010](010-un-toque-una-transicion.md).

**Problema.** El scroll marca el avance del día y debe poder pararse en cada escena, sin pelearse con
el dedo, la rueda ni el teclado.

**Opciones.**
- GSAP ScrollTrigger (~46 KB): cómodo, pero pesa más que todo nuestro presupuesto de JS.
- Lenis o Motion: resuelven inercia o animación que aún no necesitamos.
- Animaciones CSS por scroll: animan el DOM, no la tarjeta gráfica.
- `scroll-snap` de CSS más un cálculo propio del avance.

**Elegida: `scroll-snap-type: y proximity` y `scroll/progress.js` propio** (aprobada el 29-12-2026).

**Por qué.** Es lo nativo, no pesa y el cálculo se puede probar sin navegador. Las alturas se miden:
en móvil o con zoom no son todas iguales.

**Qué perdemos.** El imán nativo se ajusta poco. Si no convence al probarlo, se hará uno propio en una
tarea aparte.
