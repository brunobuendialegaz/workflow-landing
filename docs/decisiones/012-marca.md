# 012 · Logo y marca

**Problema.** Faltaba una firma en la web, y un icono para la pestaña, el móvil y los enlaces
compartidos.

**Opciones.** Once diseños en dos tandas: seis con las letras «bbd» en distintos trazos y cinco
símbolos a partir de ellas.

**Elegida** (29-12-2026). «Mosaico»: tres fichas con una esquina en punta (b, b, d) y un punto
naranja, junto a «BrunoBDev», arriba a la derecha y muy tenue.

**Cómo está hecho.** El dibujo vive en `src/brand/mark.js`. `Brand.astro` lo pinta como SVG en línea
desde el layout; `npm run icons` genera con él los ficheros de `public/`.

**Por qué.** Macizo y cuadrado, se reconoce a 16 px, donde tres letras finas se emborronan.

**Qué perdemos.** Las letras se intuyen más que se leen. Si cambia el logo, el nombre o el título hay
que volver a ejecutar `npm run icons` (los PNG se guardan en el repo). En pantallas bajas la figura
encoge un poco para dejarle sitio.
