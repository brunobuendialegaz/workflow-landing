# 01 · Prototipo de la primera pantalla

**Depende de:** nada.

**Objetivo.** Ver cielo y nube de partículas (el portátil) con la estructura de carpetas definitiva,
para decidir si seguimos por aquí.

**Leer.** `docs/ARQUITECTURA.md`, `docs/BRIEF.md`, `docs/decisiones/001` y `002`.

**Tocar.** `package.json` (npm), `astro.config.mjs` (con `site` y `base: '/workflow-landing'`),
`tsconfig.json`, `src/pages/index.astro`, `src/main.js`, `src/content/es.json` (una escena),
`src/scenes/{index,laptop,shapes}.js`, `src/engine/` (`gl`, `sky`, `cloud` y shaders),
`src/styles/`. Aún sin `scroll/` ni `ui/`.

**Terminado cuando.**
- Se ve el cielo y una nube que forma un portátil reconocible, con movimiento leve.
- `?debug=1` muestra fotogramas y puntos; a 60 en este equipo.
- `?nowebgl=1` simula el fallo: degradado CSS y texto legible.
- `npm run check` (compilación y tipos) sin errores.
- `docs/ARQUITECTURA.md` refleja lo construido.

**Cómo comprobarlo.** `npm run dev` y vista previa, en ancho de escritorio y de móvil.

**Qué vas a aprender.** Qué hace un compilador, qué es un shader y cómo viaja un punto desde una
función JS hasta la pantalla.

**Reto.** Cambiar los colores del cielo y mover una línea de la forma del portátil.

**Al final.** Preguntar si el aspecto convence antes de seguir. Comprobar que se ven las skills del
proyecto. Usar `impeccable` (`animate` o `overdrive`) solo si hace falta.
