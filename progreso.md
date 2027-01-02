# Progreso

## Estado
Publicado hasta la 09e, con media mañana más blanca y el mediodía con borde suave y en movimiento. Falta medir los fps en la Iris Xe con el ajuste final: https://brunobuendialegaz.github.io/workflow-landing/

## Hecho
- 00–09 (publicado): motor WebGL2, las seis escenas, barra, páginas, pausa, móvil y Pages. 09b y 09c: cielo del día y primer plano por franja. 09e: las dos Osas en la noche.
- 09d: el relevo en nubes al sol, vuelta de unos 20 s y sin rótulo; fuera la constelación y la luz viva.
  79 + 47 pruebas, JS 29,5 KB y 60 fps de sobra en la Iris Xe.
- Revisión general y arreglos (sin push): montaje en pausa, arranque fallido, barra táctil de 44 px.
- Marca y GitHub arriba a la derecha (`page.links`); con «Más información», abren pestaña nueva.

## Decisiones
- Astro, WebGL2 a mano, JS con JSDoc, GitHub Pages (`docs/decisiones/`, 001–019).
- 010: un toque, una transición; índice sin horas; una página por escena. 012: marca «BrunoBDev».
- Escriben los agentes y cada tarea deja reto; sonido e inglés al final. 013: `cycle` y `live`. 014: pausa entre escenas. 015: enlaces del sitio en `page.links`.
- 016: texto sobre el cielo a 3:1 (no 4,5). 018: primer plano calculado en el shader. 019: las nubes van al sol.
- 017: en vertical, Osas a la izquierda de la marca; hora fija; sin nombres; fuera en móviles bajos.

## Pendiente
- Alba, sin decidir: decir de qué va la web, «Desliza», título en dos líneas, cursor vivo, TrackPoint rojo. Diseñar «Más información».
- Probar miniatura al compartir, móvil (y apaisado), panel táctil y ratón.
- Retos: 01 (`sky.glow`), 02 (romper `H1`), 04 (`TIMING`), 04b (`index-bar.css`), 04c (`brand.css`),
  06 (`MAX_POINTS`), 07 (`ARCH`), 08 (candado), 09 (`STARS`), 09b (`sun.x`),
  09c (`FIREFLY_SPEED`), 09d (`STEP_DURATIONS` en `relay.js`), 09e (`hours` en `care-bears.js`).

## Siguiente
- `tareas/10-pulido-y-revision.md`. Ojo: cada push a `main` publica la web.
