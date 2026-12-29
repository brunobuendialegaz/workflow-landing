# Arquitectura

> Estado: **dos escenas y scroll que transforma la figura** (tarea 03). Lo marcado como (pendiente) aún no existe.

## Idea
El scroll se convierte en un número ("vamos por aquí"). Las escenas describen qué forma y qué color
tocan. El motor dibuja la mezcla. El texto ya está en el HTML antes de que corra nada.

## Carpetas
```text
src/
  content/es.json      textos: `page` (título de la pestaña) y uno por escena (clave = id)
  scenes/index.js      ÚNICA lista de escenas, su orden y el tipo `Scene`
  scenes/<id>.js       una escena: cielo, duración y formas
  scenes/shapes.js     azar con semilla y figuras reutilizables (línea, plano, anillo, mancha)
  engine/palette.js    hexToRgb y toPalette: colores de la escena a RGB 0..1
  engine/gl.js         contexto WebGL2, compilación de shaders y tamaño del lienzo
  engine/frame.js      encaja la figura en el hueco que deja el CSS (función pura)
  engine/renderer.js   tipos RenderState / Layer, y orden de las capas
  engine/layers/       una capa por fichero: sky, stars, sea, cloud, foreground
  engine/shaders/      un .vert y un .frag por capa; point.frag se comparte entre las de puntos
  scroll/progress.js   scroll + alturas → pose A, pose B y mezcla (función pura)
  scroll/measure.js    lee del DOM las secciones y el encaje de cada figura
  ui/pointer.js        puntero y dedo pasivos: posición, parallax y empuje
  ui/text.js           (pendiente) resalta el texto de la escena activa
  ui/controls.js       (pendiente) pausa, anterior y siguiente
  styles/              tokens.css, base.css, scenes.css
  pages/index.astro    genera el HTML al compilar
  main.js              conecta las piezas, lleva el montaje y el bucle de dibujo
  debug.js             la pastilla de ?debug=1
tests/
  landing.spec.js      pruebas de la página (Playwright)
  progress.test.js     pruebas de scroll/progress.js (Vitest)
vitest.config.js       Vitest solo recoge tests/*.test.js
playwright.config.js   configuración de Playwright (servidor y Chromium)
.github/workflows/deploy.yml  publicación en GitHub Pages al hacer push a main
scripts/skills.sh      skills de los agentes (no forma parte de la web)
```

## Relaciones
```text
            ┌─ content/es.json ─┐
al compilar │                   ├─▶ pages/index.astro ─▶ HTML con los textos
            └─ scenes/index.js ─┘
                     │
en el navegador      ▼
  DOM ───▶ scroll/measure.js ──┐ alturas y encajes
                               ▼
  scroll ────────────────────▶ main.js ─┬─▶ engine/renderer.js ─▶ capas ─▶ <canvas>
                               ▲  │     ├─▶ ui/pointer.js (parallax, touch, push)
             pose A, B, mezcla │  ▼     └─▶ ui/ (texto activo, controles) (pendiente)
                         scroll/progress.js
```
Las flechas van en un sentido: `engine/` no conoce escenas concretas, `scenes/` no conoce el motor y
`progress.js` no toca el DOM. La lista y el orden de las capas viven en `engine/renderer.js`
(decisión [008](decisiones/008-lista-de-capas.md)); añadir o quitar una es un fichero en `layers/` y
una línea en esa lista.

## Flujo de dibujo
1. Cada escena describe sus formas como funciones que devuelven puntos; `main.js` las genera todas
   al arrancar y `layers/cloud.js` sube un buffer por forma a la tarjeta gráfica.
2. Al cambiar el tamaño, `scroll/measure.js` mide cada sección y `engine/frame.js` calcula dónde cabe
   su figura dentro de la caja `[data-figure]` que coloca el CSS.
3. `main.js` mantiene el tiempo, el montaje inicial (`assembly`, que solo sube) y el puntero. En cada
   fotograma pregunta a `progress.js` qué dos formas tocan y cuánto de cada una, mezcla también sus
   encajes y arma un `RenderState`.
4. `renderer.js` recorre sus capas en orden: `sky` (fondo opaco) → `stars` → `sea` → `cloud` →
   `foreground` (las cuatro últimas con mezcla aditiva `SRC_ALPHA, ONE`). Cada capa usa su programa,
   su VAO y lee solo los campos de `RenderState` que necesita.
5. `ui/pointer.js` escucha `pointermove`, `pointerdown`, las sueltas y `blur` sin bloquear el scroll
   (sin `preventDefault`). Suaviza con `dt` el parallax y el empuje; si no hay puntero (o el ratón
   lleva 1,5 s quieto) vuelve a un balanceo automático lento.
6. El CSS nuevo de la escena cuelga de `html.has-canvas`, que `main.js` pone tras crear el
   renderer y quita si se pierde el contexto. Sin esa clase (sin JS, `?nowebgl=1` o fallo) la página
   se ve igual que antes.

## Del scroll a la figura
`progress.js` devuelve `{ scene, poseA, poseB, mix }` y el shader coloca cada punto entre su posición
en A y en B, como una `transition` de CSS cuyo avance marca el scroll. Al principio y al final de cada
tramo la figura está quieta y en medio se suaviza (decisión
[009](decisiones/009-scroll-a-figura.md)). La figura sale en la última pantalla de su sección.

## Quién decide el sitio de la figura
El CSS, no el JavaScript. Cada escena tiene dos cajas: el texto y un hueco vacío
(`[data-figure]`). `styles/scenes.css` las pone en columnas (pantallas anchas) o en filas (móvil).
`measure.js` mide el hueco y `frame.js` mete la figura dentro, así que texto y figura no se pisan.
Para cambiar la composición solo se toca el CSS. En móvil o vertical, `scenes.css` añade bajo el
texto un velo oscuro (`.scene-text::before`) solo cuando existe `has-canvas`, para que se lea sobre
el mar de datos y se desvanece por arriba y por abajo; en la composición apaisada se oculta.

## Contrato de una escena
```js
export default {
  id: 'relay',                              // misma clave que en es.json
  sky: {
    top: '#…', bottom: '#…', accent: '#…',
    glow: ['#…', '#…', '#…'],               // 3 colores: portátil, mar y primer plano
  },
  length: 2,                                // alto de su sección, en pantallas (aún no se aplica)
  poses: [plan, critique, write, review],   // una o varias formas seguidas
};
// pose(count, seed) → Float32Array(count * 4): x, y, z, tono
```
- Coordenadas de -1 a 1; el motor las adapta a la pantalla. La figura cabe en x ±0.85 e y ±0.68
  (`fitBox` en `shapes.js`); fuera solo va el halo.
- Los puntos van **barajados** con la semilla: dibujar solo los primeros N sigue mostrando la figura.
- `sky.glow` es una tupla de tres colores hexadecimales en ese orden. El cielo solo usa `top`,
  `bottom` y `accent`; `cloud`, `sea` y `foreground` reciben los tres `glow` ya convertidos a RGB
  (`toPalette` en `main.js`).

**Añadir una escena:** crear `scenes/<id>.js`, ponerla en `scenes/index.js` y escribir su texto en
`es.json`. **Quitarla:** borrar esas tres cosas. Ninguna otra escena cambia. Si falta el texto, la
compilación falla.

## Cuando algo no está
| Situación | Qué pasa |
|---|---|
| Sin JS | Todo el texto visible; fondo de CSS; sin clase `has-canvas` |
| Sin WebGL2, fallo del shader o contexto perdido | Sin `<canvas>`; cielo con un degradado CSS. Si se pierde el contexto, se quita `has-canvas` y se sigue en el degradado hasta recargar |
| `prefers-reduced-motion` | Fotograma fijo y montado; al hacer scroll la figura cambia de golpe; sin reacción al puntero (también al cambiarlo en caliente) |
| Móvil | Menos puntos, mar con 96 columnas en vez de 144 y velo inferior para el texto |

El texto es visible por defecto: solo se atenúa o anima cuando el motor ya ha arrancado.

## Rendimiento (objetivos)
| Qué | Objetivo |
|---|---|
| JavaScript | menos de 35 KB comprimido |
| Puntos | 12–16 mil en portátil, 4–6 mil en móvil (la figura: 14 000 y 5 000; más estrellas, mar y primer plano) |
| Resolución | `devicePixelRatio` máximo 1,5 |
| Fotogramas | 60 por segundo en una Intel Iris Xe; en pausa si la pestaña está oculta |

Se mide con `?debug=1` (fotogramas, puntos y forma que se ve: 0 portátil, 1 sobre) y la pestaña Performance del navegador. `?nowebgl=1`
simula el fallo. `npm run check` comprueba tipos y compila; `npm test` prueba el cálculo del scroll
con Vitest y después compila y prueba la página con Playwright.

## Del push a la web
Un push a `main` (o `workflow_dispatch`) lanza `.github/workflows/deploy.yml`: comprueba tipos
(`astro check`), compila y prueba (`npm test`), sube `dist/` y lo publica en GitHub Pages.
Solo lee el repositorio; la publicación se hace en un segundo trabajo con permisos `pages` e
`id-token`. Si algo falla, no se publica.
