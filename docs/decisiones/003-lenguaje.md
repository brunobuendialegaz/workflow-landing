# 003 · Lenguaje: JavaScript con JSDoc

**Problema.** Detectar pronto una escena mal descrita sin aprender un lenguaje nuevo a la vez.

**Opciones.** JavaScript sin comprobar; JavaScript con tipos en comentarios (JSDoc) comprobados por
`tsc --checkJs`; TypeScript.

**Elegida: JavaScript con JSDoc** (aprobada el 29-12-2026).

**Por qué.** El código sigue siendo el JS conocido y la comprobación avisa si a una escena le falta
algo.

**Qué perdemos.** Los tipos complejos son más verbosos. Se usa TypeScript 6 para comprobar, porque la
herramienta de Astro aún no admite la 7.
