# 019 · Las nubes del mediodía

**Problema.** La [016](016-cielo-del-dia.md) pide que las nubes del relevo tapen el sol. El sitio de
cada figura lo decide el CSS y el del sol, `engine/sky-arc.js`: no coinciden.

**Opciones.**
- Dónde se juntan: subir el hueco por CSS y ajustar el sol; bajar el sol hasta las nubes; o llevar
  las nubes al sol.
- Cómo se sabe qué nube es cada paso: tarjetas y un rótulo; todos los rótulos de la demo; ninguno.
- La luz que recorría los hilos (`live`, decisión [013](013-animacion-en-escena.md)): borrarla o dejar
  el hueco.
- Formas de los logos: calcular los mapas de distancias en el navegador o generarlos con un script.

**Elegido** (30-12-2026).
- **El sol no se sale de su curva y las nubes van a él.** En `relay`, el punto de las nubes lo marca
  `sky-arc.js`, no la caja del CSS.
- **Cada tarjeta se enciende con su nube.** Solo Claude Code lleva rótulo («Coordina»), en HTML.
- **Se borra la luz viva** (`relay-light.js` y `live`). `cycle` y la pausa se quedan.
- **Los mapas se calculan en el navegador**, después de cargar la página.

**Por qué.** Importa más el resultado que tratar esta escena como las demás: un sol que baja al
llegar a mediodía rompe el recorrido del día. Calcular después de cargar no retrasa lo primero que se
ve ni añade peso a la descarga.

**Qué perdemos.** El CSS deja de ser el único que decide dónde va una figura. En pantallas bajas el
sol queda arriba y hay menos sitio para las nubes. La luz viva solo queda en el historial de git.

**Ajuste al verlo.** La luz se suavizó y los rayos se alargaron con largos distintos. Los rayos
pueden cruzar el texto, la barra y la marca; las nubes no. El contraste bajo el texto sigue a 3:1.

**Cambio (31-12-2026).** Se quita el rótulo «Coordina» y los cambios de forma van más despacio: la
vuelta pasa de 15 a unos 20 segundos.
