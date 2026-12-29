# 06 · Móvil, poco movimiento y controles

**Depende de:** 05.

**Objetivo.** Que funcione bien para todos antes de hacer las escenas que faltan.

**Leer.** `docs/ARQUITECTURA.md` (Cuando algo no está, Rendimiento).

**Tocar.** `ui/controls.js` (pausa, anterior y siguiente), `engine/`, `styles/`, `landing.spec.js`.

**Terminado cuando.** Con `prefers-reduced-motion` no hay movimiento continuo ni imán; hay botón de
pausa; las flechas del teclado siguen siendo del navegador; en móvil hay menos puntos y el texto no
choca con la nube; con la pestaña oculta no se dibuja. Pruebas en verde.

**Cómo comprobarlo.** Vista previa en tamaño móvil y emulando poco movimiento; móvil real.

**Qué vas a aprender.** Degradar con gracia y presupuesto de rendimiento.

**Reto.** Encontrar cuántos puntos hacen bajar de 60 fotogramas.
