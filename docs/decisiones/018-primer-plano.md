# 018 · Un primer plano para cada hora

**Problema.** Los círculos del primer plano eran iguales en las seis franjas; solo cambiaban de color.

**Opciones.**
- Formas calculadas en el shader: cada punto es un cuadradito y una fórmula decide qué píxeles pinta.
- Sellos: dibujar cada figura una vez con Canvas 2D y estampar copias con la gráfica.
- Un segundo `<canvas>` encima, como en la demo.

**Elegida: formas en el shader** (aprobada el 30-12-2026, siempre que no cueste rendimiento).

**Por qué.** Sigue siendo una sola capa, sin imágenes ni memoria extra, las formas son nítidas a
cualquier tamaño y se pueden animar (el aleteo).

**Qué perdemos.** Está escrito en GLSL, más difícil de leer que JavaScript.
