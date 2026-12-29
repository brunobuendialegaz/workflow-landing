# Arquitectura

> Estado: **diseñada, sin construir**. La tarea 01 crea el primer esqueleto.

## Idea
El scroll se convierte en un número ("vamos por aquí"). Las escenas describen qué forma y qué color
tocan. El motor dibuja la mezcla. El texto ya está en el HTML antes de que corra nada.

## Carpetas
```text
src/
  content/es.json      textos, uno por escena (clave = id)
  scenes/index.js      ÚNICA lista de escenas y su orden
  scenes/<id>.js       una escena: cielo, duración y formas
  scenes/shapes.js     figuras reutilizables (línea, anillo, mancha)
  engine/gl.js         contexto WebGL2, shaders, tamaño, pérdida de contexto
  engine/sky.js        dibuja el fondo
  engine/cloud.js      dibuja la nube y mezcla forma A con B
  engine/shaders/      programas que corren en la tarjeta gráfica
  scroll/progress.js   scroll + alturas reales → posición en la historia
  ui/text.js           resalta el texto de la escena activa
  ui/controls.js       pausa, anterior y siguiente
  styles/              tokens.css, base.css, scenes.css
  pages/index.astro    genera el HTML al compilar
  main.js              conecta las piezas
tests/                 progress.test.js (Vitest) y landing.spec.js (Playwright)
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
                                           └─▶ ui/ (texto activo, controles)
```
Las flechas van en un sentido: `engine/` no conoce escenas concretas, `scenes/` no conoce el motor y
`progress.js` no toca el DOM.

## Recorrido de un dato
1. `scenes/laptop.js` describe una forma como una función que devuelve puntos.
2. Al arrancar, `main.js` las genera una vez y `engine/cloud.js` las sube a la tarjeta gráfica.
3. Al hacer scroll, `progress.js` devuelve `{ escena, poseA, poseB, mezcla }`.
4. Cada fotograma, el shader coloca cada punto entre su posición en A y en B según `mezcla`.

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
- Coordenadas de -1 a 1; el motor las adapta a la pantalla.
- Los puntos van **barajados** con la semilla: dibujar solo los primeros N sigue mostrando la figura.

**Añadir una escena:** crear `scenes/<id>.js`, ponerla en `scenes/index.js` y escribir su texto en
`es.json`. **Quitarla:** borrar esas tres cosas. Ninguna otra escena cambia. Si falta el texto, la
compilación falla.

## Cuando algo no está
| Situación | Qué pasa |
|---|---|
| Sin JS | Todo el texto visible; fondo de CSS |
| Sin WebGL2, fallo del shader o contexto perdido | Sin `<canvas>`; cielo con un degradado CSS |
| `prefers-reduced-motion` | Sin movimiento continuo ni imán; la forma cambia con un fundido |
| Móvil | Menos puntos y texto en la franja inferior |

El texto es visible por defecto: solo se atenúa o anima cuando el motor ya ha arrancado.

## Rendimiento (objetivos, sin medir)
| Qué | Objetivo |
|---|---|
| JavaScript | menos de 35 KB comprimido |
| Puntos | 12–16 mil en portátil, 4–6 mil en móvil |
| Resolución | `devicePixelRatio` máximo 1,5 |
| Fotogramas | 60 por segundo en una Intel Iris Xe; en pausa si la pestaña está oculta |

Se mide con `?debug=1` (fotogramas y puntos) y la pestaña Performance del navegador.
