# 007 · Aspecto de la escena: capas de ambiente y color

**Problema.** Una sola nube casi sin color, con un balanceo leve, resulta sosa, sobre todo en móvil.

**Opciones** (probadas en una demo, que está en el historial de git: commit `9ae47db`).
- Dejarlo como estaba: ligero, pero plano.
- Ambiente: cielo vivo, estrellas y primer plano.
- Profundidad: lo anterior, más mar de datos y color en la figura.
- Todo: añade órbitas alrededor de la figura.

**Elegida: estrellas, mar de datos, color y giro, y primer plano**, con el montaje inicial y la
respuesta al dedo (aprobada el 29-12-2026 en un móvil, a 120 fotogramas).

**Por qué.** Da color, movimiento y capas sin aclarar el cielo del alba. Quedan fuera el cielo vivo y
las órbitas, que competían con la figura.

**Qué cambia.** Las capas viven en `engine/` y valen para todas las escenas. Cada escena gana tres
colores para las partículas (`sky.glow`).

**Qué perdemos.** Más trabajo para la tarjeta gráfica y más batería en móvil. Las capas tienen que
quedar más tenues que la figura, que sigue siendo la protagonista.
