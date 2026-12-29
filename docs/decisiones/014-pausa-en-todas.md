# 014 · Pausa en todas las escenas

**Problema.** El mar, las estrellas, las luces y la figura se mueven sin parar en las tres escenas,
pero solo `relay` tenía botón de pausa.

**Opciones.**
- El mismo botón en cada escena y la pausa se mantiene al cambiar.
- El mismo botón en cada escena y cambiar de escena reanuda (como hacía `relay`).
- Un único botón fijo en una esquina.
- Dejar la pausa solo en `relay`.

**Elegida (29-12-2026): en cada escena y se mantiene.** Junto a «Más información». Solo se quita al
volver a pulsar. La transición que pide quien mira sí se anima; después todo queda quieto.
Sustituye a la parte de la [013](013-animacion-en-escena.md) que reanudaba al cambiar de escena.

**Por qué.** Quien pausa porque le molesta el movimiento no tiene que repetirlo en cada escena. Son
pocas líneas: `ui/controls.js` ya sincronizaba varios botones.

**Qué perdemos.** Se puede llegar a `relay` en pausa y ver solo el primer paso hasta reanudar. El
puntero sigue moviendo un poco la escena, porque lo mueve la propia persona.
