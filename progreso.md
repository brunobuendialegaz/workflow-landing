# Progreso

## Estado
Primera pantalla publicada: https://brunobuendialegaz.github.io/workflow-landing/ (tarea 02).

## Hecho
- Repo, proyecto, brief, arquitectura, decisiones 001–008, `AGENTS.md` y 12 tareas.
- Skills `impeccable` (solo texto) y `web-design-guidelines`: `scripts/skills.sh`.
- Tarea 01: Astro, motor WebGL2, escena `laptop`, fallback CSS, `?debug=1` y `?nowebgl=1`.
- Tarea 01b: estrellas, mar de datos, color y giro, primer plano, montaje y respuesta al dedo.
- Tarea 02: `npm test` (3 pruebas) y publicación en Pages al hacer push a `main`. Antes del primer
  push se revisó la privacidad y se recortó el historial.

## Decisiones
- Astro, WebGL2 a mano, JS con JSDoc, scroll nativo, GitHub Pages. Ver `docs/decisiones/`.
- Los agentes escriben; cada tarea deja un reto. Sonido e inglés, al final.
- El CSS coloca el hueco de la figura y `engine/frame.js` la encaja en él.
- Una capa por fichero en `engine/layers/`; el orden, en `engine/renderer.js` (008).
- El mar se agacha según dónde quede la figura. Un ratón quieto 1,5 s se suelta solo.

## Pendiente
- Ver los 60 fps con el portátil en modo equilibrado (en ahorro el navegador topa en 30).
- Probar el arrastre con el dedo y el velo del texto en un móvil real.
- Confirmar: el CSS coloca la figura y `es.json` lleva una clave `page`.
- Reto 01: colores del cielo y una línea del portátil (`src/scenes/laptop.js`).
- Reto 01b: `sky.glow` y la cantidad de partículas de primer plano.
- Reto 02: romper `H1` en `tests/landing.spec.js`, ver el fallo con `npm test` y arreglarlo.

## Siguiente
- `tareas/03-scroll-y-morph.md`. Ojo: cada push a `main` publica la web.
