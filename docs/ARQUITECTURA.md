# Arquitectura

> Estado: **dos escenas; un toque lanza la transición** (tarea 04c). Lo marcado como (pendiente) aún no existe.

## Idea
Un toque (rueda, dedo o tecla) pide ir a otra escena. Un reloj anima el paso: se va el texto, los
puntos se deshacen, cambia el cielo, se forma la figura nueva y entra el texto. Las escenas describen
qué forma y qué color tocan; el motor dibuja la mezcla. El texto ya está en el HTML antes de que corra
nada.

## Carpetas
```text
src/
  brand/mark.js        dibujo y colores del logo (única copia)
  content/es.json      textos: `page` (con la marca), `moments` (nombre de cada franja), `ui` y uno por escena (clave = id)
  scenes/index.js      las franjas del día en orden (`slots`), las escenas y el tipo `Scene`
  scenes/<id>.js       una escena: cielo, duración y formas
  scenes/shapes.js     azar con semilla y figuras reutilizables (línea, plano, anillo, mancha)
  engine/palette.js    colores de la escena a RGB 0..1 y mezcla de dos paletas
  engine/gl.js         contexto WebGL2, compilación de shaders y tamaño del lienzo
  engine/frame.js      encaja la figura en el hueco que deja el CSS (función pura)
  engine/renderer.js   tipos RenderState / Layer, y orden de las capas
  engine/layers/       una capa por fichero: sky, stars, sea, cloud, foreground
  engine/shaders/      un .vert y un .frag por capa; point.frag se comparte entre las de puntos
  steps/transition.js  máquina de pasos: duración de cada fase y valores en cada instante (pura)
  steps/wheel.js       separa un gesto de rueda o panel táctil de su inercia (pura)
  ui/input.js          rueda, dedo y teclado → «una escena más» o «una menos»
  ui/scenes-view.js    qué texto se ve y qué escena pide el `#` de la dirección
  ui/measure.js        lee del DOM el encaje de cada figura
  ui/scene-index.js    barra de franjas: coloca la marca y sigue a la escena visible
  ui/stage.js          busca en el DOM el escenario, las secciones y sus figuras
  ui/pointer.js        puntero y dedo pasivos: posición, parallax y empuje
  ui/controls.js       (pendiente) pausa
  styles/              tokens, base, scenes, brand, index-bar (la barra) y scene-page (las páginas)
  layouts/Base.astro   el <html> y <head> comunes, con la marca, los iconos y la miniatura
  components/Brand.astro       logo y nombre, en SVG en línea
  components/SceneIndex.astro  HTML de la barra de franjas
  pages/index.astro    genera la portada al compilar
  pages/[scene].astro  una página «Más información» por escena
  main.js              conecta las piezas y decide el modo (pasos o scroll normal)
  loop.js              reloj, estado de cada fotograma y bucle de dibujo
  debug.js             la pastilla de ?debug=1
public/                iconos y miniatura para compartir (los genera scripts/icons.js)
tests/
  brand.spec.js        la marca sale en todas las páginas sin tapar nada, y los iconos existen
  landing.spec.js      pruebas de la página (Playwright)
  scene-index.spec.js  pruebas de la barra y de las páginas
  transition.test.js   pruebas de steps/ (Vitest)
  scenes.test.js       el orden de las escenas sigue al de las franjas
vitest.config.js       Vitest solo recoge tests/*.test.js
playwright.config.js   configuración de Playwright (servidor y Chromium)
.github/workflows/deploy.yml  publicación en GitHub Pages al hacer push a main
scripts/icons.js       `npm run icons`: crea public/ a partir de brand/mark.js
scripts/skills.sh      skills de los agentes (no forma parte de la web)
```

## Relaciones
```text
al compilar   content/es.json + scenes/index.js ─▶ pages/index.astro ─▶ HTML con los textos

en el navegador
  rueda, dedo, teclas ─▶ ui/input.js ──▶ main.js ──▶ steps/transition.js
                              │                              │ valores del instante
                       steps/wheel.js                        ▼
  DOM ◀─▶ ui/scenes-view.js, ui/measure.js ◀────────── loop.js ──▶ engine/renderer.js ─▶ <canvas>
                                                             ▲
                                                       ui/pointer.js
```
`engine/` no conoce escenas concretas, `scenes/` no conoce el motor y `steps/` no toca el DOM. La
lista y el orden de las capas viven en `engine/renderer.js`
(decisión [008](decisiones/008-lista-de-capas.md)); añadir o quitar una es un fichero en `layers/` y
una línea en esa lista.

## Barra de franjas y páginas
`scenes/index.js` guarda las seis franjas en orden (`slots`); la barra las pinta todas y solo enlaza
las que tienen escena. Son enlaces `#id` normales, así que funcionan sin JS. `ui/scene-index.js` mide
la franja activa y escribe `--mark-x/y/w/h`; el CSS desliza hasta ahí la marca de cristal con una
`transition`. En modo pasos un clic lanza la transición; fuera de él la marca sigue al scroll.

Astro compila `pages/[scene].astro` una vez por escena (`getStaticPaths`): es como una función que
devuelve un HTML por cada elemento de la lista (decisión [011](decisiones/011-indice-y-paginas.md)).

## La marca
`layouts/Base.astro` pone `Brand.astro` en todas las páginas (como un `include` de cabecera). Los
números que se tocan están al principio de `styles/brand.css`: intensidad, distancia a la esquina y
`--brand-space`, el hueco que la caja de la figura deja libre arriba (decisión
[012](decisiones/012-marca.md)). `public/` se copia tal cual al publicar.

## Flujo de dibujo
1. Cada escena describe sus formas como funciones que devuelven puntos; `main.js` las genera todas
   al arrancar y `layers/cloud.js` sube un buffer por forma a la tarjeta gráfica.
2. Al cambiar el tamaño, `ui/measure.js` mide cada sección y `engine/frame.js` calcula dónde cabe su
   figura dentro de la caja `[data-figure]` que coloca el CSS.
3. En cada fotograma `loop.js` avanza el reloj de la transición, pide a `transition.js` de qué escena
   a cuál va y cuánto de cada cosa (forma, color, texto) y arma un `RenderState`.
4. `renderer.js` recorre sus capas en orden: `sky` (fondo opaco) → `stars` → `sea` → `cloud` →
   `foreground` (las cuatro últimas con mezcla aditiva `SRC_ALPHA, ONE`). Cada capa usa su programa,
   su VAO y lee solo los campos de `RenderState` que necesita.
5. `ui/pointer.js` escucha `pointermove`, `pointerdown`, las sueltas y `blur`. Suaviza con `dt` el
   parallax y el empuje; si no hay puntero (o el ratón lleva 1,5 s quieto) vuelve a un balanceo
   automático lento.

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

## Quién decide el sitio de la figura
El CSS, no el JavaScript. Cada escena tiene dos cajas: el texto y un hueco vacío
(`[data-figure]`). `styles/scenes.css` las pone en columnas (pantallas anchas) o en filas (móvil).
`ui/measure.js` mide el hueco y `frame.js` mete la figura dentro, así que texto y figura no se pisan.
Para cambiar la composición solo se toca el CSS.
No hay sombras ni velos bajo el texto.

## Contrato de una escena
```js
export default {
  id: 'relay',                              // misma clave que en es.json
  sky: {
    top: '#…', bottom: '#…', accent: '#…',
    glow: ['#…', '#…', '#…'],               // 3 colores: portátil, mar y primer plano
  },
  poses: [plan, critique, write, review],   // una o varias formas seguidas
};
// pose(count, seed) → Float32Array(count * 4): x, y, z, tono
```
- Coordenadas de -1 a 1; el motor las adapta a la pantalla. La figura cabe en x ±0.85 e y ±0.68
  (`fitBox` en `shapes.js`); fuera solo va el halo.
- Los puntos van **barajados** con la semilla: dibujar solo los primeros N sigue mostrando la figura.
- `sky.glow` es una tupla de tres colores hexadecimales en ese orden. El cielo usa `top`,
  `bottom` y `accent`; `cloud`, `sea` y `foreground` reciben los tres `glow` ya convertidos a RGB
  (`toPalette` en `main.js`).
- `sky.sparkle` (opcional, 0..1): estrellas teñidas con los dos primeros `glow` y horizonte cálido
  con `accent`. Lo usa la mañana.

**Añadir una escena:** crear `scenes/<id>.js`, importarla en `scenes/index.js` (su id debe estar en `slots`) y
escribir su texto en `es.json`. **Quitarla:** borrar esas tres cosas. Ninguna otra escena cambia. Si falta el texto, la
compilación falla.

## Cuando algo no está
| Situación | Qué pasa |
|---|---|
| Sin JS | Todo el texto visible; fondo de CSS; sin clase `has-canvas` |
| Sin WebGL2, fallo del shader o contexto perdido | Sin `<canvas>`; cielo con un degradado CSS. Si se pierde el contexto, se quita `has-canvas` y se sigue en el degradado hasta recargar |
| `prefers-reduced-motion` | Fotograma fijo y montado; scroll normal y la figura cambia de golpe; sin desvíos ni reacción al puntero (también al cambiarlo en caliente) |
| Móvil | Menos puntos, mar con 96 columnas en vez de 144 y la barra en puntos |

El texto es visible por defecto: solo se atenúa o anima cuando el motor ya ha arrancado.

## Rendimiento (objetivos)
| Qué | Objetivo |
|---|---|
| JavaScript | menos de 35 KB comprimido |
| Puntos | 12–16 mil en portátil, 4–6 mil en móvil (la figura: 14 000 y 5 000; más estrellas, mar y primer plano) |
| Resolución | `devicePixelRatio` máximo 1,5 |
| Fotogramas | 60 por segundo en una Intel Iris Xe; en pausa si la pestaña está oculta |

Se mide con `?debug=1` (fotogramas, puntos y forma que se ve: 0 portátil, 1 sobre) y la pestaña Performance del navegador. `?nowebgl=1`
simula el fallo. `npm run check` comprueba tipos y compila; `npm test` prueba los pasos y la rueda
con Vitest y después compila y prueba la página con Playwright.

## Del push a la web
Un push a `main` (o `workflow_dispatch`) lanza `.github/workflows/deploy.yml`: comprueba tipos
(`astro check`), compila y prueba (`npm test`), sube `dist/` y lo publica en GitHub Pages.
Solo lee el repositorio; la publicación se hace en un segundo trabajo con permisos `pages` e
`id-token`. Si algo falla, no se publica.
