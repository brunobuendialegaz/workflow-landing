# 006 · Pruebas y publicación

**Problema.** Comprobar lo que más fácil se rompe sin querer, y publicar gratis.

**Opciones.** Pruebas: ninguna, Vitest con Playwright, o Cypress. Publicación: GitHub Pages,
Cloudflare, Netlify o Vercel.

**Elegida: Vitest (cálculo del scroll), Playwright (sin WebGL, poco movimiento, móvil) y GitHub
Pages** (aprobada el 29-12-2026).

**Por qué.** Pocas pruebas donde hay riesgo real. El repo ya está en GitHub y no hace falta otra
cuenta.

**Qué perdemos.** No hay vistas previas por rama. La web vive en `/workflow-landing/`, así que Astro
necesita `site` y `base`. GitHub Pages no admite uso comercial.
