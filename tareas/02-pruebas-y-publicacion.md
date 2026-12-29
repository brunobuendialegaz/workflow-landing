# 02 · Primera prueba, revisión y publicación

**Depende de:** 01 aprobada.

**Objetivo.** Publicar el prototipo para verlo en el móvil, con una red de seguridad.

**Leer.** `docs/decisiones/006`, `AGENTS.md` (Seguridad).

**Tocar.** `tests/landing.spec.js` (carga y sin WebGL), script `test`, `.github/workflows/deploy.yml`.

**Terminado cuando.**
- `npm test` en verde.
- Revisado **todo lo versionado y el historial** (no solo los textos): patrones de IP, correo y
  puertos, y una lista de términos propios guardada **fuera del repo**.
- Enseñado el contenido público y con visto bueno para el primer push.
- La web carga en `https://brunobuendialegaz.github.io/workflow-landing/`.

**Cómo comprobarlo.** Abrir la URL en el móvil y en el ordenador.

**Qué vas a aprender.** Qué prueba una prueba automática y qué pasa entre `git push` y la web.

**Reto.** Romper a propósito el texto que espera la prueba, ver el fallo y arreglarlo.
