# 013 · Animación continua dentro de una escena

**Problema.** El relevo (`relay`) necesita brillo en el nodo activo, una luz que va y vuelve por
los hilos y un anillo que gira, con la figura quieta. La decisión [005](005-escenas.md) solo tenía
`poses` (mezcla entre formas) y no quería casos especiales en `engine/`.

**Opciones.**
- Varias poses seguidas: cambiaría la figura entera, no solo un brillo, y no habría pausa posible.
- Uniformes propios de `relay` en `cloud.vert.glsl`: rápido, pero mete lógica de una escena en el motor.
- Puntos vivos opcionales (`live`) en el contrato de `Scene`, un segundo pase genérico en la nube y
  un reloj puro en `steps/cycle.js`.

**Elegida (29-12-2026, aprobada antes de programar): `live` + `steps/cycle.js`.** El contrato de
`Scene` añade dos campos opcionales: `cycle` (ids, duración de paso y reposo) y `live(out, { cycle, mobile })`,
que escribe puntos `(x, y, z, intensidad)` en un buffer reutilizable. `engine/layers/cloud.js` los
dibuja en un segundo pase con el mismo shader (`uLive`), compartiendo encaje, giro y empuje con la
figura. La animación sigue sin fin; un botón discreto la pausa (congela `time` y `cycleTime`, y
cualquier transición la reanuda) y con `prefers-reduced-motion` se pinta un fotograma fijo con todo
encendido. El paso activo lo refleja `ui/controls.js` a partir de un aviso de `loop.js`; ni `engine/`
ni `scenes/` tocan el DOM, y `scenes/` no importa de `steps/`.

**Por qué.** `laptop` y `summary` no cambian; `engine/` no conoce `relay`; el emisor genérico
(`scenes/relay-light.js`) servirá para futuras escenas con señal (`request`, `care`), y los tiempos
del ciclo se prueban sin navegador en Vitest.

**Qué perdemos.** Un campo más en `RenderState`, una subida `DYNAMIC_DRAW` de 10–30 KB por fotograma
solo en escenas con `live`, y un segundo pase de dibujo en `cloud.js`. La pausa es global para el
ambiente (reloj y ciclo), no por capa.
