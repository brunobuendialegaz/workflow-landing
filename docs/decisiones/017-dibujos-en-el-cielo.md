# 017 · Las Osas son datos de la escena

**Problema.** La noche quiere dos constelaciones reales en el cielo, en el hueco que dejen el texto, la
figura, la marca y la barra, y ese hueco cambia con cada pantalla.

**Opciones.**
- La escena declara solo datos (estrellas, líneas y horas) y el motor proyecta, encaja y pinta.
- La escena trae su propia función que calcula las posiciones, como `live` en el relevo.

**Elegida: solo datos** (campo opcional `skyChart`). Se colocan al medir la pantalla, no en cada
fotograma.

**Por qué.** Es como escribir el HTML y dejar que el CSS coloque: otra escena puede tener su dibujo sin
escribir código, y el encaje está en un único sitio y se prueba sin navegador.

**Qué perdemos.** La escena no puede animar ni deformar el dibujo: solo sabe hacer puntos y líneas
quietos, con una proyección polar.

**Cambios respecto a la tarea.**
- En vertical van **a la izquierda de la marca** y no debajo: debajo pisaban la figura de partículas.
- La hora es fija, una para columnas y otra para vertical, sin búsqueda automática.
- Si la Osa Mayor queda por debajo de 80 px (móviles bajos) no se pintan. Sin nombres.
