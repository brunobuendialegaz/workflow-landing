# 016 · El cielo cuenta el día

**Problema.** Las seis pantallas se parecían demasiado: mismo mar, mismos círculos y todas las figuras
igual. El color no contaba el paso del día y en móvil el mar pasaba entre las letras.

**Opciones** (probadas en `docs/demos/016-cielo-del-dia.html`; se abre en el navegador).
- Solo cambiar el mar y el primer plano (líneas de señal, mar de texto u oleaje por hora).
- Que el cielo cuente el día: un sol que recorre las franjas, nubes de día y estrellas de noche.

**Elegida: el cielo cuenta el día** (aprobada el 30-12-2026).
- El sol sigue **un solo arco de izquierda a derecha**. No sale en el alba ni en la noche y es tenue
  salvo en mediodía.
- Color: alba como estaba; mañana con amarillo abajo; media mañana más azul con verde abajo; mediodía
  celeste; tarde naranja y morada; noche como estaba.
- Estrellas en alba y noche, nubes de día. En la noche, la Osa Mayor y la Osa Menor en sus posiciones
  reales.
- **El mar de datos se queda** como está; solo se atenúa donde haya texto, para que se lea en móvil.
- Los círculos del primer plano se cambian por algo de cada hora: gotas de
  rocío, polvo dorado, semillas de diente de león, destellos de lente, pájaros y luciérnagas.
- Las figuras siguen siendo de partículas. La de la noche conserva su estructura actual.
- Mediodía: las partículas vuelan al sol, de él nacen cuatro nubes con la forma de cada modelo, se
  funden sin desaparecer y tapan el sol (sombra, borde de luz y rayos). Se desprende una parte pequeña
  (Claude Code, que coordina) y el resto toma la forma de cada paso. **La vuelta dura 15 segundos.**
Nota: desde la decisión 019 dura unos 20 segundos.

Para que el texto se lea sobre cielos claros, el cielo se oscurece en un degradado desde el lado del
texto. La demo no lo tenía. Se exige un contraste de **3:1 y no el 4,5 recomendado (AA)**: se prefiere
que la sombra no se note, aunque el texto pequeño se lea algo peor.

**Por qué.** Cada franja se reconoce de un vistazo y el paso de una a otra cuenta algo.

**Qué perdemos.** La constelación del Cisne del relevo y más trabajo para la gráfica, sobre
todo en mediodía.

**La demo no es exacta.** No dibuja el mar, las partículas de la noche forman las Osas y el mediodía dura más:
valen las reglas de arriba.
