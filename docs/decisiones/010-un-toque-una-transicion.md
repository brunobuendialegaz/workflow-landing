# 010 · Un toque, una transición

**Problema.** Con la figura atada al scroll (009) no sale el efecto buscado: que de un toque la página
se descomponga y se recomponga en la escena siguiente.

**Opciones.**
- Control propio por pasos: la página ocupa una pantalla y cada gesto lanza una transición.
- Scroll nativo que dispara la animación al cruzar una escena: un toque de rueda no llega a cruzar.
- Figura atada al scroll (lo que había).

**Elegida: control por pasos** (aprobada el 29-12-2026). Con ello:
- La descomposición son los mismos puntos finos. Al verlo, el remolino se cambió por un paso
  suave de una figura a la otra: cada punto sale a su hora y se desvía a su aire.
- La mañana es un amanecer azul con destellos grises y dorados.
- Índice fijo con las seis franjas del guion, sin horas; la marca de selección se desliza entre ellas.
- «Más información» abre una página por escena.

**Por qué.** El efecto va por tiempo, así que sale igual con rueda, dedo o teclado.

**Qué perdemos.** Hay que encargarse de lo que hacía el navegador (teclado, dedo, inercia del panel
táctil). Sin JS, sin WebGL o con poco movimiento la página sigue siendo de scroll normal.

Sustituye a [004](004-scroll.md) y [009](009-scroll-a-figura.md).
