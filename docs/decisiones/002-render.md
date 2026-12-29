# 002 · Cómo se dibujan las partículas: WebGL2 a mano

**Problema.** Miles de puntos que cambian de forma, con fluidez en una gráfica integrada. Solo hay dos
cosas que dibujar: un cielo y una nube.

**Opciones** (tamaños comprimidos medidos el 29-12-2026).
- Canvas 2D: sin librería, pero se queda corto con miles de puntos.
- WebGL2 a mano: sin dependencias; la preparación la escribimos nosotros.
- OGL (~14 KB): menos código, pero sin cambios desde abril de 2025.
- Three.js (~136 KB): muy documentada, pensada para escenas 3D que no tenemos.
- WebGPU: soporte todavía incompleto en Linux.

**Elegida: WebGL2 a mano** (aprobada el 29-12-2026).

**Por qué.** Cabe en pocos ficheros, se entiende qué hace la tarjeta gráfica y controlamos los fallos.
Todo queda dentro de `engine/`, así que cambiar de idea no afecta a las escenas.

**Qué perdemos.** Unas 150 líneas de preparación y las ayudas de cámara y matrices de una librería.
