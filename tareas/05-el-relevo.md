# 05 · El relevo (momento estrella)

**Depende de:** 04b.

**Objetivo.** Una tarea, un punto de luz, pasa por planificar, criticar, escribir y revisar.

**Leer.** `docs/BRIEF.md` (guion y contenido), `docs/decisiones/005`.

**Tocar.** `src/scenes/relay.js`, `scenes/index.js`, `es.json`.

**Antes de empezar.** Con el control por pasos (decisión 010), ver cómo se recorren las varias poses
de esta escena (un toque por pose o seguidas) y proponerlo primero.

**Terminado cuando.** Las cuatro estaciones se distinguen y se ve el traspaso; quien critica es otro
punto que quien planificó; ni `engine/` ni otras escenas tienen casos especiales. Si el contrato no
da de sí, parar y proponer la ampliación antes de programarla.

**Cómo comprobarlo.** Vista previa, recorriendo la escena despacio y deprisa.

**Qué vas a aprender.** Si un contrato aguanta su caso más difícil.

**Reto.** Cambiar el orden o el color de una estación tocando solo `relay.js`.

## Diseño aprobado (29-12-2026)
Sustituye a lo de arriba en lo que choque (la cadena de cuatro estaciones ya no se usa).

- **Un toque, una escena.** No hay un toque por paso. Animación sin fin, con botón de pausa discreto
  junto a «Más información»; con movimiento reducido, fija y todo encendido.
- **Figura:** la constelación del Cisne (coordenadas reales), nebulosa y densa como las otras figuras:
  hilos de polvo entre estrellas, nube en cada estrella y banda de la Vía Láctea de Deneb a Albireo.
- **Logos en partículas:** Claude Code en el centro (coordina) y, en las cuatro puntas, en sentido
  horario: Antigravity (planificar, Deneb), Claude (criticar, punta derecha), OpenCode (escribir,
  Albireo) y Antigravity (revisar, punta izquierda). Sin nombres en la figura.
- **La luz** sale del centro, sigue los hilos hasta el modelo activo y vuelve; al final de la vuelta
  se enciende todo un momento. El activo lleva un anillo fino de puntos que gira. Sin resplandor ni
  cristal sobre la figura.
- **Texto:** como las demás escenas, con cuatro puntos debajo de la entradilla. Solo el activo lleva
  un cristal muy tenue (25 %) y un resplandor blanco apenas visible (10 %).
- **Color:** mismas convenciones que `laptop` y `summary` (rótulo con el acento, figura teñida con los
  tres `glow`, color de franja en la barra). Solo los subtítulos de los cuatro puntos van sin color.
  Cielo propio de mediodía, más claro que el de la mañana y con el texto legible.
- **Móvil:** la figura arriba y un punto cada vez; botón debajo.
- **Provisional:** de día unas constelaciones no tienen lógica; es probable que la figura cambie tras verla. La
  figura va entera en `relay.js`; la luz, el resaltado y los textos no deben depender de que sean estrellas.
