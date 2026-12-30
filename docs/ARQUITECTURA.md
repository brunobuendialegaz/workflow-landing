# Arquitectura

> Estado: **las seis escenas (`laptop`, `summary`, `request`, `relay`, `rules`, `care`); un toque lanza
> la transición y `relay` es el mediodía en nubes con pausa** (tareas 04c, 05 y 09d); pausa en todas y ajustes de
> móvil (06); `request` (07), `rules` (08) y `care` (09); la marca enlaza al portfolio y GitHub está a su
> lado, en todas las páginas; la noche dibuja las dos Osas (09e); cada franja tiene su primer plano (09c). Lo marcado como (pendiente) aún no existe.

## Idea
Un toque (rueda, dedo o tecla) pide ir a otra escena. Un reloj anima el paso: se va el texto, los
puntos se deshacen, cambia el cielo, se forma la figura nueva y entra el texto. Las escenas describen
qué forma y qué color tocan y, si hace falta, puntos vivos para su animación; el motor dibuja la
mezcla. El texto ya está en el HTML antes de que corra nada.

## Carpetas
```text
src/
  brand/mark.js        dibujo y colores del logo (única copia)
  content/es.json      textos: `page` (marca y `links`), `moments` (nombre de cada franja), `ui` (como `github`) y uno por escena (clave = id)
  content/steps.js     ordena los pasos de una escena según `cycle.ids` y falla al compilar si no cuadran
  content/link.js      valida `page.links` (portfolio y GitHub) y `ui.github`; falla al compilar si faltan o no son https
  scenes/index.js      las franjas del día en orden (`slots`), las escenas y el tipo `Scene` (con `cycle` y `cloudForms`)
  scenes/<id>.js       una escena: cielo, duración y formas (y `cycle` + `cloudForms` si tiene animación continua)
  scenes/request.js    el puente: dos puntos y un arco entre ellos, `pose()`
  scenes/relay.js      mediodía en nubes: paleta, esfera solar compacta `pose()`, trazos de logos, `cloudForms` y ciclo
  scenes/rules.js      el candado visto de frente: cuerpo, aro, cerradura y halo, `pose()`
  scenes/care.js       la constelación: cómo se dibujan estrellas y líneas, `pose()` y cielo
  scenes/care-stars.js   sus datos: listas `STARS` y `LINES`
  scenes/care-bears.js   datos de las dos Osas: estrellas reales, líneas y hora sidérea
  scenes/relay-logos.js  generado por `scripts/logos.js`: trazo SVG de los 4 logos
  scenes/shapes.js     azar con semilla y figuras reutilizables (línea, plano, anillo, arco, mancha)
  engine/palette.js    colores y datos del cielo a RGB 0..1 y mezcla de dos paletas
  engine/sky-arc.js    recorrido del sol (u, v) según el ancho y el avance del día (puro)
  engine/legibility.js luminancia máxima legible y límite de color sin cambiar el tono (puro)
  engine/sky-slot.js   caja libre del cielo: fuera de texto, figura, marca y barra (puro)
  engine/sky-chart.js  proyecta un dibujo de estrellas, lo encaja en la caja y lo mezcla entre escenas (puro)
  engine/sdf.js        mapas de distancias de los logos: cálculo puro y rasterizado diferido por turnos
  engine/gl.js         contexto WebGL2, compilación de shaders y tamaño del lienzo
  engine/frame.js      encaja la figura en el hueco que deja el CSS (o en el sol) y coloca el rótulo
  engine/renderer.js   tipos RenderState / Layer, y orden de las capas
  engine/fronts.js     lista de primeros planos (su orden es el `uKind` del shader) y sus pesos (puro)
  engine/layers/       una capa por fichero: sky, stars, sky-chart, sea, cloud-forms, cloud, foreground
  engine/shaders/      un .vert y un .frag por capa; point.frag se comparte entre las de puntos y
                       noise.glsl (ruido suave) se inserta donde haya `//#include noise`
  steps/transition.js  máquina de pasos: duración de cada fase y valores en cada instante (pura)
  steps/cycle.js       estado puro del ciclo de una escena (`cycleState`: paso, ida/vuelta, reposo)
  steps/wheel.js       separa un gesto de rueda o panel táctil de su inercia (pura)
  ui/input.js          rueda, dedo y teclado → «una escena más» o «una menos»
  ui/scenes-view.js    qué texto se ve y qué escena pide el `#` de la dirección
  ui/measure.js        lee del DOM el encaje de cada figura, el borde del texto y la barra
  ui/cloud-clip.js     recortes vivos de las nubes y si el rótulo queda libre del texto
  ui/scene-index.js    barra de franjas: coloca la marca y sigue a la escena visible
  ui/stage.js          busca en el DOM el escenario, las secciones y sus figuras
  ui/pointer.js        puntero y dedo pasivos: posición, parallax y empuje
  ui/controls.js       pasos (`[data-cycle-steps]`), rótulo (`[data-cloud-caption]`) y pausa (`[data-cycle-pause]`)
  styles/              tokens, base, scenes, scene-actions (botones de la portada), scene-steps (pasos),
                       brand (marca y GitHub), index-bar y scene-page
  layouts/Base.astro   el <html> y <head> comunes, con la marca, los iconos y la miniatura
  components/Brand.astro       dos enlaces en SVG en línea: logo y nombre al portfolio, e icono de GitHub
  components/SceneIndex.astro  HTML de la barra de franjas
  pages/index.astro    genera la portada al compilar
  pages/[scene].astro  una página «Más información» por escena
  main.js              conecta las piezas y decide el modo (pasos o scroll normal)
  loop.js              reloj, estado de cada fotograma, ciclo y bucle de dibujo
  debug.js             la pastilla de ?debug=1
public/                iconos y miniatura para compartir (los genera scripts/icons.js)
scripts/icons.js       `npm run icons`: crea public/ a partir de brand/mark.js
scripts/logos.js       `npm run logos`: genera scenes/relay-logos.js desde scripts/logos/*.svg
scripts/logos/         SVG de los logos (nota de atribución en NOTICE.md)
scripts/skills.sh      skills de los agentes (no forma parte de la web)
tests/
  brand.spec.js        la marca y GitHub salen en todas las páginas sin tapar nada (elementFromPoint), foco y iconos
  landing.spec.js      pruebas de la página (Playwright)
  scene-index.spec.js  pruebas de la barra y de las páginas
  transition.test.js   pruebas de steps/ (Vitest)
  cycle.test.js        pruebas del reloj del ciclo (Vitest)
  relay.test.js        esfera solar, logos, SDF, ciclo, cielo y encaje (Vitest)
  sky.test.js          arco del sol, paleta del cielo y límite de contraste (Vitest)
  sky-chart.test.js    proyección, caja libre y mezcla del dibujo del cielo (Vitest)
  care-bears.spec.js   las Osas se pintan sin pisar texto, marca ni barra y se omiten si no caben (Playwright)
  request.test.js      figura del puente: total, determinismo, NaN y límites (Vitest)
  rules.test.js        figura del candado, `writeArc` y límite de contraste del cielo (Vitest)
  care.test.js         constelación y límite de contraste del cielo (Vitest)
  fronts.test.js       cada escena tiene su primer plano y los pesos se funden (Vitest)
  sky.spec.js          contraste del cielo bajo el texto con captura, en escritorio y móvil (Playwright)
  links.test.js        validación de `page.links` y `ui.github` (Vitest)
  relay.spec.js        ciclo, pausa, huecos de logos, rótulo y preferencias en `relay` (Playwright)
  relay-layout.spec.js encaje, logo legible, contraste real y poco movimiento en 7 tamaños (Playwright)
  motion.spec.js       pausa, pestaña oculta y poco movimiento (Playwright)
  mobile.spec.js       puntos en móvil y encaje en vertical y apaisado (Playwright)
  frame.test.js        qué vista cuenta como pequeña (Vitest)
  scenes.test.js       el orden de las escenas sigue al de las franjas
vitest.config.js       Vitest solo recoge tests/*.test.js
playwright.config.js   configuración de Playwright (servidor y Chromium)
.github/workflows/deploy.yml  publicación en GitHub Pages al hacer push a main
```

## Relaciones
```text
al compilar   content/es.json + scenes/index.js ─▶ pages/index.astro ─▶ HTML con los textos

en el navegador
  rueda, dedo, teclas ─▶ ui/input.js ──▶ main.js ──▶ steps/transition.js
                              │                              │ valores del instante
                       steps/wheel.js                        ▼
  DOM ◀─▶ ui/scenes-view.js, ui/measure.js ◀────────── loop.js ──▶ engine/renderer.js ─▶ <canvas>
  DOM ◀─▶ ui/controls.js (pasos, rótulo y pausa)            ▲  │
                                                       ui/pointer.js └─ steps/cycle.js ─▶ cloudForms
```
`engine/` no conoce escenas concretas, `scenes/` no conoce el motor ni `steps/` y `steps/` no toca el
DOM. La lista y el orden de las capas viven en `engine/renderer.js`
(decisión [008](decisiones/008-lista-de-capas.md)); añadir o quitar una es un fichero en `layers/` y
una línea en esa lista. El mediodía en nubes usa `cloudForms` (decisión
[019](decisiones/019-nubes-de-mediodia.md)): la capa `cloud-forms` calcula los mapas de distancias de
los cuatro logos en el navegador, por turnos libres, y los dibuja en un solo quad con un shader.

## Barra de franjas y páginas
`scenes/index.js` guarda las seis franjas en orden (`slots`); la barra las pinta todas y solo enlaza
las que tienen escena. Son enlaces `#id` normales, así que funcionan sin JS. `ui/scene-index.js` mide
la franja activa y escribe `--mark-x/y/w/h`; el CSS desliza hasta ahí la marca de cristal con una
`transition`. En modo pasos un clic lanza la transición; fuera de él la marca sigue al scroll.

Astro compila `pages/[scene].astro` una vez por escena (`getStaticPaths`): es como una función que
devuelve un HTML por cada elemento de la lista (decisión [011](decisiones/011-indice-y-paginas.md)).
Si una escena tiene `cycle`, `content/steps.js` ordena sus pasos según `cycle.ids` y la compilación
falla si falta o sobra alguno.

## La marca
`layouts/Base.astro` pone `Brand.astro` en todas las páginas (como un `include` de cabecera). `Brand.astro`
pinta los dos enlaces: la marca al portfolio y el icono de GitHub a su lado. Los números que se tocan
están al principio de `styles/brand.css`: intensidad, distancia a la esquina, `--brand-space` (el hueco
que la caja de la figura deja libre arriba, decisión [012](decisiones/012-marca.md)) y `--brand-tap`
(el área pulsable de cada enlace). Las direcciones están en `page.links` y la etiqueta en `ui.github`;
`content/link.js` las comprueba al compilar (decisión [015](decisiones/015-enlace-en-escena.md)).
La marca, GitHub y «Más información» abren en pestaña nueva; la barra y «Volver» se quedan en la misma.
`public/` se copia tal cual al publicar.

## Flujo de dibujo
1. Cada escena describe sus formas como funciones que devuelven puntos; `main.js` las genera todas
   al arrancar y `layers/cloud.js` sube un buffer por forma a la tarjeta gráfica.
2. Al cambiar el tamaño, `ui/measure.js` mide cada sección: `engine/frame.js` calcula dónde cabe su
   figura dentro de la caja `[data-figure]` que coloca el CSS, y apunta el borde del texto (derecho en
   columnas, superior en una columna) y la altura de la barra para la máscara de legibilidad.
3. En cada fotograma `loop.js` avanza el reloj de la transición, pide a `transition.js` de qué escena
   a cuál va y cuánto de cada cosa (forma, color, texto) y arma un `RenderState`. Si hay una escena
   con `cloudForms`, calcula su estado con `steps/cycle.js` y `cloudTransition`, avisa a
   `ui/controls.js` del paso, la pista (`hintStep`) y si toca el rótulo «Coordina», y calcula los
   recortes del texto y de la sección con `ui/cloud-clip.js`.
4. `renderer.js` recorre sus capas en orden: `sky` (fondo opaco) → `stars` → `sky-chart` → `sea` →
   `cloud-forms` → `cloud` → `foreground` (`stars`, `sky-chart`, `sea`, `cloud` y `cloud-forms` con
   mezcla aditiva o premultiplicada). Cada capa usa su programa, su VAO y lee solo los campos de
   `RenderState` que necesita. `sky` dibuja, en este orden, el
   degradado de tres paradas, las nubes (si `clouds` > 0), el límite de brillo bajo la máscara del
   texto y de la barra, el sol (fuera de la máscara con disco, halo y rayos; dentro, un resplandor
   suave al 50 % sin disco duro; `uSunCover` lo tapa con las nubes y `uSunBoost` da el destello al
   entrar o salir) y la viñeta con dithering fijo; `sky-arc.js` coloca el sol y la
   máscara usa el borde que midió `measure.js`. `sea` solo se atenúa en vertical dentro de esa
   máscara. `cloud-forms` dibuja las nubes de mediodía desde su textura SDF (4 celdas de 192×192 en
   `R16F`, filtros `LINEAR`, una fila; guarda distancias con decimales y parte de la cobertura suave
   del trazo, para que el borde no salga en dientes de sierra). El contorno se mueve desplazando el
   punto consultado, menos cuanto más pequeña es la nube. Las nubes se recortan con `uClipEdge`, `uClipTop` y la barra; los
   rayos pasan por encima del texto y de la barra.
   `cloud` dibuja la mezcla de poses y se desvanece por partícula con `uAbsorb` (al entrar en el
   sol y al salir de él); en mediodía asentado no dibuja ningún vértice (`showCloud` es falso).
5. `foreground` pinta una forma por franja (rocío, polvo, semillas, destellos, pájaros y
   luciérnagas), calculada en su shader sin buffers ni imágenes (decisión
   [018](decisiones/018-primer-plano.md)). Hay un dibujo por forma con peso: entre dos franjas, dos
   que se funden. Usa la mezcla `ONE, ONE_MINUS_SRC_ALPHA` para sumar luz o, en pájaros y semillas,
   tapar. Se atenúa bajo el texto y, en vertical, las formas de abajo suben por encima de él.
6. `ui/pointer.js` escucha `pointermove`, `pointerdown`, las sueltas y `blur`. Suaviza con `dt` el
   parallax y el empuje; si no hay puntero (o el ratón lleva 1,5 s quieto) vuelve a un balanceo
   automático lento.

## Dibujos en el cielo
Una escena puede declarar `skyChart`: estrellas (ascensión recta, declinación y magnitud), líneas,
horas y tamaños. Solo son datos (decisión [017](decisiones/017-dibujos-en-el-cielo.md)). Al medir,
`sky-slot.js` busca la caja libre (a la derecha de la figura en columnas; a la izquierda de la marca en
vertical) y `sky-chart.js` gira el cielo a la hora de esa composición y lo encaja como un
`object-fit: contain`. Si el tamaño queda por debajo de `minPx`, no se pinta. La capa solo sube los
puntos a la tarjeta gráfica cuando se vuelve a medir.

## De un toque a la figura
```text
toque ─▶ se va el texto ─▶ una figura fluye hasta la otra mientras cambia el cielo ─▶ entra el texto
                                                                              (unos 2,4 s)
```
Es como una `transition` de CSS que dispara un cambio de clase: el gesto solo la arranca y la duración
la pone `TIMING` en `steps/transition.js`. Cada punto recorre su tramo a su hora y con su desvío, que
calcula `cloud.vert.glsl` (`DRIFT_STRENGTH` dice cuánto). Mientras dura se ignoran más gestos. La escena queda en la
dirección (`#summary`), así que recargar o compartir el enlace abre la misma (decisión
[010](decisiones/010-un-toque-una-transicion.md)). Si un texto no cabe en la pantalla, el gesto primero
lo desplaza y después cambia de escena. Con zoom de pellizco los gestos son del navegador.

`main.js` pone `html.is-stepped` cuando hay motor y movimiento: las secciones se apilan a pantalla
completa. Sin esa clase la página es un documento normal con scroll.

## Animación continua y pausa
`relay` tiene `cycle = { ids, gatherDuration: 2.4, mergeDuration: 1.5, stepDurations, splitDuration: 2.1 }`:
15 s exactos en cuatro fases: recoger (las cuatro nubes se encienden por turnos de 0,6 s), fundir
(se juntan y tapan el sol con rayos), paso (un logo por paso, con Claude Code desprendiéndose y
el rótulo «Coordina» cuando `solo > 0.55`) y separar. `steps/cycle.js` devuelve en cada instante
`step`, `rest`, `hintStep`, `phase`, `merge`, `solo`, `shapeA`, `shapeB`, `shapeMix`,
`activeCorner`, `activeGain` y `reduced` sin tocar el DOM; sanea las duraciones para que el reto de
cambiar `STEP_DURATIONS` nunca rompa la animación. `cloudTransition` decide la opacidad de las nubes
(`formsAlpha`), el destello del sol (`sunBoost`), el absorbido (`absorb`) y si se dibuja la nube de
partículas (`showCloud`). `cycleTime` solo avanza con la escena asentada y sin pausa, y vuelve a 0
al terminar una transición; `?debug=1&t=<seg>` lo congela en ese instante y fuerza el montaje
completo. El rótulo «Coordina» es HTML (`relay.coordinator` en `es.json`), se coloca con
`captionPosition` en `frame.js` y `--cap-x/y` en `ui/controls.js`; con poco movimiento en una
columna se oculta cuando lo alcanza el texto de `relay` o el de `request`, y fuera de `is-stepped`
va en `position: fixed`.

Cada escena tiene un botón `[data-cycle-pause]`, un conmutador accesible con `aria-pressed` y
etiqueta fija («Pausar animación»). Es como `animation-play-state: paused` para todo el lienzo: congela
`time` (mar, balanceo y primer plano) y `cycleTime`, y **sigue puesta al cambiar de escena** hasta que se
vuelve a pulsar (decisión [014](decisiones/014-pausa-en-todas.md)). La transición pedida sí se anima.
`ui/controls.js` también marca el paso activo en `[data-cycle-steps]`. Los botones solo se muestran
con `html.is-stepped`: sin JS, sin WebGL o con movimiento reducido no hay pausa y los pasos quedan
como texto normal, sin cristal.

## Quién decide el sitio de la figura
El CSS, no el JavaScript. Cada escena tiene dos cajas: el texto y un hueco vacío
(`[data-figure]`). `styles/scenes.css` las pone en columnas (pantallas anchas) o en filas (móvil).
`ui/measure.js` mide el hueco y `frame.js` mete la figura dentro, así que texto y figura no se pisan.
Para cambiar la composición solo se toca el CSS. Las escenas con pasos usan `styles/scene-steps.css`
para las tarjetas y el modo de una tarjeta en móvil o apaisado bajo. Al final de `scenes.css` hay dos
bloques que compactan el texto cuando hay poca altura (móvil apaisado, escritorio bajo y 320×568).
El texto lleva la sombra suave de la demo (`text-shadow`) y el cielo se oscurece bajo él: la máscara
parte del borde medido del texto (o de la barra) y, dentro, `legibility.js` limita la luminancia del
cielo a la máxima que deja leer `--ink`, `--ink-muted`, el acento de la escena y las tarjetas de
`relay` al 75 % con contraste ≥ 3 (decisión 016). Con poco movimiento, sin pasos o con una sección desplazable la
máscara cubre todo el cielo; el borde y la luminancia se mezclan entre escenas con `skyMix`.

## Contrato de una escena
```js
export default {
  id: 'relay',                              // misma clave que en es.json
  sky: {
    top: '#…', mid: '#…', bottom: '#…', accent: '#…',
    glow: ['#…', '#…', '#…'],               // 3 colores de los puntos (figura y mar)
    sun: { x: 0.66, power: 0.65, color: '#…' }, // avance en el arco, brillo y color
    clouds: 0.4, stars: 0,                  // 0..1: nubes de día y estrellas de noche
    front: 'birds',                         // primer plano de la franja (`engine/fronts.js`)
    cloudShape: { scale: [1.5, 2.2], cover: 0.51, soft: 0.09, tilt: 0, speed: 0.07 }, // tipo y viento
  },
  poses: [plan, critique, write, review],   // una o varias formas seguidas
  // opcionales:
  skyChart: BEARS,                          // estrellas y líneas detrás de la figura
  cloudForms: {                             // nubes de mediodía: trazos SVG y reparto
    shapes: [LOGOS.antigravity, LOGOS.claude, LOGOS.opencode, LOGOS.claudecode],
    coordinator: 3, corners: [0, 1, 2, 0], steps: [0, 1, 2, 0],
  },
  cycle: {
    ids: ['planner', 'critic', 'writer', 'reviewer'],
    gatherDuration: 2.4, mergeDuration: 1.5,
    stepDurations: STEP_DURATIONS, splitDuration: 2.1,
  },
};
// pose(count, seed) → Float32Array(count * 4): x, y, z, tono
```
- Coordenadas de -1 a 1; el motor las adapta a la pantalla. `shapes.js` ofrece `fitPoints`
  (±0,85 × ±0,68 en `laptop`, `summary`, `request`, `rules` y `care`). `relay` llega a x ±1,02 e y ±0,93 para que los logos se lean;
  la perspectiva encoge la figura al 81 % en pantalla.
- Los puntos van **barajados** con la semilla: dibujar solo los primeros N sigue mostrando la figura.
- `sky.glow` es una tupla de tres colores hexadecimales en ese orden. `cloud` y `sea`
  reciben los tres `glow` ya convertidos a RGB (`toPalette` en `main.js`).
- `sky.top`, `mid` y `bottom` son las tres paradas del degradado; `accent` tiñe las nubes y es el
  color del momento. `sky.sun.x` avanza en el arco único de `sky-arc.js`; `clouds` y `stars` (0..1)
  encienden nubes y la capa `stars`. `toPalette` convierte todo a RGB; entre escenas se mezclan
  colores, `sun.x`, `sunPower`, `clouds`, `stars` y los pesos de `front` con el mismo `skyMix` y la posición del sol se
  calcula después.
  `sky.cloudShape` da a cada franja su tipo de nube (tamaño, cobertura, borde, inclinación y
  viento); con `white` son cúmulos blancos, que se deshacen antes de llegar al texto en vez de
  oscurecerse. El avance del viento se acumula en `layers/sky.js` para que cambiar de franja no dé saltos.
- La máscara de legibilidad no es un dato de la escena: `measure.js` mide el borde del texto y la
  barra, y `legibility.js` calcula `maxLum` a partir de los colores de texto (`--ink`,
  `--ink-muted`, `accent` y, con `cycle`, las tarjetas al 75 %). El respaldo CSS de `Base.astro`
  pasa `top`, `mid`, `bottom` y el acento por la misma función al compilar.
- Las nubes de mediodía **no se encajan en la caja del CSS**, sino en el sol: `frame.js` recibe el
  ancla de `sunAt` y centra allí la composición ±1,08 × ±0,92. `cloudForms` y `cycle` son
  opcionales: `laptop`, `summary`, `request`, `rules` y `care` no los definen y no cambian.

**Añadir una escena:** crear `scenes/<id>.js`, importarla en `scenes/index.js` (su id debe estar en `slots`) y
escribir su texto en `es.json`. **Quitarla:** borrar esas tres cosas. Ninguna otra escena cambia. Si falta el texto, la
compilación falla.

## Cuando algo no está
| Situación | Qué pasa |
|---|---|
| Sin JS | Todo el texto visible (también los pasos); fondo de CSS; sin clase `has-canvas` |
| Sin WebGL2, fallo del shader o contexto perdido | Sin `<canvas>`; cielo con un degradado CSS de tres paradas limitado por `legibility.js` y sin rótulo «Coordina». Si se pierde el contexto, se quita `has-canvas`, se destruye la capa de nubes (cancela turnos SDF) y se sigue en el degradado hasta recargar |
| Mapas SDF aún sin calcular | `formsAlpha = 0`: no se pintan nubes hasta que termina la cuarta celda; `data-cloud-ready` pasa a `true` entonces |
| `prefers-reduced-motion` | Fotograma fijo y montado; scroll normal y la figura cambia de golpe; sin desvíos ni reacción al puntero (también al cambiarlo en caliente); en `relay`, las cuatro esquinas y Claude Code en el centro con rayos suaves, «Coordina» visible y sin pausa |
| Móvil (ancho < 768 o alto < 500, `isSmallView`) | Menos puntos y logos más densos. Aparte: mar con 96 columnas si es vertical y barra en puntos si es estrecho |

El texto es visible por defecto: solo se atenúa o anima cuando el motor ya ha arrancado.

## Rendimiento (objetivos)
| Qué | Objetivo |
|---|---|
| JavaScript | menos de 35 KB comprimido |
| Puntos | 12–16 mil en portátil, 4–6 mil en móvil (la figura: 14 000 y 5 000; en mediodía asentado 0, porque las nubes son SDF) |
| Resolución | `devicePixelRatio` máximo 1,5 |
| Fotogramas | 60 por segundo en una Intel Iris Xe; no se dibuja si la pestaña está oculta. El quad de nubes ocupa ~20 % de la pantalla sin rayos y casi toda con ellos; hace 7 octavas de ruido como máximo |

Se mide con `?debug=1` (fotogramas, puntos y forma que se ve: 0 portátil, 1 sobre, 2 puente, 3 mediodía, 4 candado, 5 constelación) y la
pestaña Performance del navegador. `?debug=1&t=<seg>` fija el instante del ciclo de mediodía y `?nowebgl=1` simula el fallo.
`npm run icons` regenera los iconos y `npm run logos` los trazos de los logos. `npm run check`
comprueba tipos y compila; `npm test` prueba los pasos, la rueda, el ciclo y los mapas de distancias
con Vitest y después compila y prueba la página con Playwright.

## Del push a la web
Un push a `main` (o `workflow_dispatch`) lanza `.github/workflows/deploy.yml`: comprueba tipos
(`astro check`), compila y prueba (`npm test`), sube `dist/` y lo publica en GitHub Pages.
Solo lee el repositorio; la publicación se hace en un segundo trabajo con permisos `pages` e
`id-token`. Si algo falla, no se publica.
