# Progreso

## Estado
Publicado hasta la 09. La 09b, la 09c y la 09e están hechas en local, sin publicar.
https://brunobuendialegaz.github.io/workflow-landing/

## Hecho
- 00–09 (publicado): motor WebGL2, las seis escenas, barra, páginas, pausa, móvil y Pages.
- 09b: cielo del día (sol en arco, nubes por franja, estrellas); el mar se queda.
- 09c: primer plano por franja (`sky.front`); más de 500 fps sin límite en la Iris Xe. 76 + 42 pruebas.
- Marca y GitHub enlazados arriba a la derecha (`page.links`); fuera el de `care`. Con «Más información», abren pestaña nueva.
- 09e: las dos Osas en la noche (dibujo del cielo solo con datos, `skyChart`).

## Decisiones
- Astro, WebGL2 a mano, JS con JSDoc, GitHub Pages (`docs/decisiones/`, 001–018).
- 010: un toque, una transición; índice sin horas; una página por escena. 012: marca «BrunoBDev».
- Escriben los agentes y cada tarea deja reto; sonido e inglés al final. 013: `cycle` y `live`. 014: pausa entre escenas. 015: enlaces del sitio en `page.links`.
- 016: texto sobre el cielo a 3:1 (no 4,5). 018: primer plano calculado en el shader.
- 017: en vertical, Osas a la izquierda de la marca; hora fija; sin nombres; fuera en móviles bajos.

## Pendiente
- Alba, sin decidir: decir de qué va la web, «Desliza», título en dos líneas, cursor vivo, TrackPoint rojo. Diseñar «Más información».
- Cielo del día: queda `09d`. Probar miniatura al compartir, móvil (y apaisado), panel táctil y ratón.
- Retos: 01 (`laptop.js`, `sky.glow`), 02 (romper `H1`), 04 (`TIMING`, `DRIFT_STRENGTH`),
  04b (`index-bar.css`), 04c (`brand.css`), 05 (`ROLES`), 06 (`MAX_POINTS`), 07 (`ARCH`),
  08 (candado), 09b (`sun.x` de una escena), 09 (`STARS` y `LINES` en `care-stars.js`), 09e (`hours` en `care-bears.js`),
  09c (`FIREFLY_SPEED` en `foreground.vert.glsl`).

## Siguiente
- `tareas/09d-mediodia-en-nubes.md`. Ojo: cada push a `main` publica la web.
