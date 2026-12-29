# 01b · Capas y color

**Depende de:** 01. Va antes de la 02.

**Objetivo.** Llevar a la web el aspecto aprobado: estrellas, mar de datos, portátil con color y giro,
partículas en primer plano, montaje inicial y respuesta al dedo o al ratón.

**Leer.** `docs/ARQUITECTURA.md`, `docs/decisiones/005` y `007`, y `docs/referencias/demo-capas.html`
(manda en colores, cantidades y movimiento; su código es un boceto: no se copia tal cual).

**Tocar.** `src/engine/` (un fichero por capa y sus shaders), `src/scenes/{index,laptop}.js`
(`sky.glow`), `src/main.js` (partir si pasa de 200 líneas) y `src/styles/scenes.css`.

**Fuera.** Cielo vivo (el cielo actual no cambia) y órbitas.

**Terminado cuando.**
- En móvil se ve como la demo y el texto se lee sobre el mar de datos.
- En escritorio la composición funciona sin que las capas tapen texto ni figura.
- Con `prefers-reduced-motion`, todo quieto y sin montaje. `?nowebgl=1` sigue igual.
- `?debug=1` da 60 fotogramas o más en el portátil. `npm run check` sin errores.
- `docs/ARQUITECTURA.md` al día y la demo borrada si ya no hace falta.

**Qué vas a aprender.** Profundidad y paralaje, y cómo varias capas comparten un mismo lienzo.

**Reto.** Cambiar los tres colores de `sky.glow` y la cantidad de partículas de primer plano.
