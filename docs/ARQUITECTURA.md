# Arquitectura

> Estado: **primera pantalla construida** (tarea 01). Lo marcado como (pendiente) aún no existe.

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
  engine/gl.js         contexto WebGL2, compilación de shaders y tamaño del lienzo
  engine/sky.js        dibuja el fondo
  engine/cloud.js      dibuja la nube
  engine/frame.js      encaja la figura en el hueco que deja el CSS (función pura)
  engine/shaders/      sky y cloud, cada uno con .vert (dónde) y .frag (de qué color)
  scroll/progress.js   (pendiente) scroll + alturas reales → posición en la historia
  ui/text.js           (pendiente) resalta el texto de la escena activa
  ui/controls.js       (pendiente) pausa, anterior y siguiente
  styles/              tokens.css, base.css, scenes.css
  pages/index.astro    genera el HTML al compilar
  main.js              conecta las piezas y lleva el bucle de dibujo
  debug.js             la pastilla de ?debug=1
tests/                 (pendiente) progress.test.js (Vitest) y landing.spec.js (Playwright)
scripts/skills.sh      skills de los agentes (no forma parte de la web)
```

## Relaciones
```text
            ┌─ content/es.json ─┐
al compilar │                   ├─▶ pages/index.astro ─▶ HTML con los textos
            └─ scenes/index.js ─┘
                     │
en el navegador      ▼
  scroll ─▶ scroll/progress.js ─▶ main.js ─┬─▶ engine/ (cielo + nube) ─▶ <canvas>
   (pendiente)                             └─▶ ui/ (texto activo, controles) (pendiente)
```
Las flechas van en un sentido: `engine/` no conoce escenas concretas, `scenes/` no conoce el motor y
`progress.js` no toca el DOM.

## Recorrido de un dato
Hoy, con una sola forma:
1. `scenes/laptop.js` describe el portátil como una función que devuelve puntos.
2. Al arrancar, `main.js` los genera una vez y `engine/cloud.js` los sube a la tarjeta gráfica.
3. `engine/frame.js` calcula dónde y a qué tamaño caben, según la caja que ha colocado el CSS.
4. Cada fotograma, `shaders/cloud.vert.glsl` coloca cada punto y `cloud.frag.glsl` lo pinta.

Desde la tarea 03, `progress.js` devolverá `{ escena, poseA, poseB, mezcla }` y el shader colocará
cada punto entre su posición en A y en B.

## Quién decide el sitio de la figura
El CSS, no el JavaScript. Cada escena tiene dos cajas: el texto y un hueco vacío
(`[data-figure]`). `styles/scenes.css` las pone en columnas (pantallas anchas) o en filas (móvil).
`main.js` mide el hueco y `frame.js` mete la figura dentro, así que texto y figura no se pisan.
Para cambiar la composición solo se toca el CSS.

## Contrato de una escena
```js
export default {
  id: 'relay',                              // misma clave que en es.json
  sky: { top: '#…', bottom: '#…', accent: '#…' },
  length: 2,                                // alto de su sección, en pantallas
  poses: [plan, critique, write, review],   // una o varias formas seguidas
};
// pose(count, seed) → Float32Array(count * 4): x, y, z, tono
```
- Coordenadas de -1 a 1; el motor las adapta a la pantalla. La figura cabe en x ±0.85 e y ±0.68
  (`fitBox` en `shapes.js`); fuera solo va el halo.
- Los puntos van **barajados** con la semilla: dibujar solo los primeros N sigue mostrando la figura.

**Añadir una escena:** crear `scenes/<id>.js`, ponerla en `scenes/index.js` y escribir su texto en
`es.json`. **Quitarla:** borrar esas tres cosas. Ninguna otra escena cambia. Si falta el texto, la
compilación falla.

## Cuando algo no está
| Situación | Qué pasa |
|---|---|
| Sin JS | Todo el texto visible; fondo de CSS |
| Sin WebGL2, fallo del shader o contexto perdido | Sin `<canvas>`; cielo con un degradado CSS. Si se pierde el contexto, hasta recargar |
| `prefers-reduced-motion` | Un fotograma fijo. (Pendiente: sin imán y cambio de forma con fundido) |
| Móvil | Menos puntos y texto en la franja inferior |

El texto es visible por defecto: solo se atenúa o anima cuando el motor ya ha arrancado.

## Rendimiento (objetivos)
| Qué | Objetivo |
|---|---|
| JavaScript | menos de 35 KB comprimido (hoy, unos 5,5 KB) |
| Puntos | 12–16 mil en portátil, 4–6 mil en móvil (hoy 14 000 y 5 000) |
| Resolución | `devicePixelRatio` máximo 1,5 |
| Fotogramas | 60 por segundo en una Intel Iris Xe; en pausa si la pestaña está oculta |

Se mide con `?debug=1` (fotogramas y puntos) y la pestaña Performance del navegador. `?nowebgl=1`
simula el fallo. `npm run check` comprueba tipos y compila.
