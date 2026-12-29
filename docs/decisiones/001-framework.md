# 001 · Cómo se monta la página: Astro

**Problema.** El texto tiene que leerse aunque falle el JS, y añadir una escena no puede obligar a
copiar HTML a mano.

**Opciones.**
- HTML, CSS y JS sin compilar: el texto lo pintaría JS, o habría que escribirlo a mano.
- Vite solo: compila, pero el HTML sigue a mano.
- Astro: genera el HTML al compilar a partir de los datos. Usa Vite por debajo.
- Next o SvelteKit: traen código de aplicación al navegador que aquí no hace falta.

**Elegida: Astro 7** (aprobada el 29-12-2026).

**Por qué.** Resuelve las dos cosas, no añade JS propio al navegador y facilita una versión en inglés.

**Qué perdemos.** Hay un paso de compilación entre lo que se escribe y lo que se ve, y la sintaxis
`.astro`.
