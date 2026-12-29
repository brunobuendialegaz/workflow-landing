# Progreso

## Estado
Publicado hasta la 05 (marca e iconos, y escena `relay`). La 06 está sin publicar.
https://brunobuendialegaz.github.io/workflow-landing/

## Hecho
- 00–03: proyecto, motor WebGL2, escenas `laptop` y `summary`, pruebas y Pages al hacer push.
- 04: pasos por tiempo (`steps/`) y `#` por escena; sin remolino, cada punto pasa a su hora.
- 04b: barra inferior (`slots`), marca de cristal, páginas `[scene].astro`.
- 05: `relay` (Cisne con logos, luz continua, pausa). 33 + 29 pruebas.
- 06: pausa en las tres escenas, menos puntos en apaisado y texto que cabe en móvil. 35 + 36.

## Decisiones
- Astro, WebGL2 a mano, JS con JSDoc, GitHub Pages. Ver `docs/decisiones/` (001–011).
- 012: marca «BrunoBDev», logo «Mosaico». 013: animación continua con `cycle` y `live`.
- 010: un toque, una transición; índice fijo sin horas; una página por escena (04b).
- 014: la pausa se mantiene al cambiar de escena.
- Los agentes escriben; cada tarea deja un reto. Sonido e inglés, al final. Cristal y color por franja.

## Pendiente
- Probar la miniatura al compartir el enlace publicado.
- La figura de `relay` no convence: revisarla cuando estén el resto de escenas (idea: cisne en vuelo).
- `tareas/09b`: primer plano y mar con personalidad (incluye leer el texto en móvil), tras la 09.
- Diseño de cada página «Más información». Probar en móvil (también
  apaisado), panel táctil y ratón reales.
- Ver los 60 fps con el portátil en modo equilibrado (en ahorro el navegador topa en 30).
- Retos 01/01b (colores de `laptop.js`, `sky.glow`), 02 (romper `H1` en las pruebas),
  04 (`TIMING`, `DRIFT_STRENGTH`), 04b (la barra, en `styles/index-bar.css`), 04c (`--brand-opacity`,
  `--brand-top`), 05 (reordenar `ROLES` en `scenes/relay.js`) y 06 (cuántos puntos bajan de 60 fps:
  `MAX_POINTS` en `engine/frame.js`).

## Siguiente
- `tareas/07-escena-encargo.md`. Ojo: cada push a `main` publica la web.
