# Encargo

## Qué es
Una landing que enseña una infraestructura personal de agentes de IA: un ThinkPad convertido en
asistente de trabajo. Minimalista, animada, muy visual. No es una guía ni documentación: es una
experiencia.

Dos objetivos con el mismo peso:
1. La landing.
2. Aprender arquitectura: entender cómo se estructura un proyecto así y por qué, para repetirlo.

## Decisiones de producto
- Público: sobre todo portfolio.
- Idioma: español; inglés más adelante (textos en ficheros de datos).
- Quien encarga sabe HTML, CSS y JS. Explicar desde ahí frameworks, compilación y gráficos.
- Sonido: se decide al final.
- Concepto: mezcla de dos cosas, contadas a nivel lógico y con gancho comercial:
  - **El día del asistente.** El scroll es el reloj; el cielo cambia con la hora.
  - **El workflow y su configuración.** Momento estrella: una tarea pasa de un modelo a otro
    (planificar, criticar, escribir, revisar).
- Una sola nube de partículas se transforma en cada escena. Una sola cosa protagonista a la vez.
- Movimiento: un toque lleva a la escena siguiente; los puntos se deshacen con suavidad, cambia el
  cielo, forman la figura nueva y aparece el texto (decisión 010).
- En el ordenador, índice con las franjas (sin horas). «Más información» abre una página por escena.
- El asistente y el relevo entre modelos se cuentan como circuitos distintos.
- El reloj no muestra cifras, para que no parezca el horario real.
- Código: lo escriben los agentes; cada tarea deja un reto pequeño a quien aprende.
- Decisiones técnicas: `docs/decisiones/`.

## Guion
| id | Momento | Escena | Forma de la nube |
|---|---|---|---|
| `laptop` | Alba | El ThinkPad, siempre encendido | Un portátil |
| `summary` | Mañana | El resumen: estudios, correo, agenda y actualidad | Un sobre |
| `request` | Media mañana | El encargo, desde otro equipo | Dos puntos y un puente |
| `relay` | Mediodía | El relevo: planificar, criticar, escribir, revisar | Cuatro estaciones |
| `rules` | Tarde | Reglas compartidas: solo cambios firmados | Un candado |
| `care` | Noche | Vigilancia, copia, revisión mensual y cierre | Una constelación |

## Referencias
- Hay que ir mucho más allá de una guía estática con texto y tarjetas.
- Referencia visual: https://lio.studio/ (Next.js, Motion, shader WebGL de nubes de puntos, Web
  Audio, texto que se descifra, secciones con scroll o flechas). Inspirarse en la técnica; no copiar
  diseño, caballo ni textos.

## Condiciones técnicas
- Sin nada decidido. Elegir lo más adecuado para este proyecto, no lo más popular ni lo más conocido.
- Hipótesis a poner a prueba: Astro, Three.js, GSAP ScrollTrigger y GitHub Pages.
- Comparar alternativas reales por pieza, incluida la de no usar librería: framework, lenguaje,
  render gráfico, animación, estilos, pruebas y despliegue.
- Fluida en un ThinkPad con gráfica integrada Intel Iris Xe y usable en móvil.
- Versión de poco movimiento (`prefers-reduced-motion`) y contenido legible aunque falle WebGL.
- Coste cero en herramientas y alojamiento. Repo y web públicos.

## Arquitectura
- Con estructura. Cada fichero, una responsabilidad; si pasa de unas 200 líneas, se parte o se
  explica por qué no.
- Separar como mínimo: contenido y datos, escenas, motor de partículas, lógica de scroll y tiempo,
  y estilos. Añadir o quitar una escena no obliga a tocar las demás.
- Sin sobreingeniería: cada capa resuelve un problema que exista hoy.
- `docs/ARQUITECTURA.md`: mapa de carpetas, diagrama de las piezas y recorrido de los datos hasta la
  pantalla. Siempre al día.
- `docs/decisiones/NNN-nombre.md`: problema, opciones, elegida, por qué y qué se pierde.

## Seguridad
- Nunca publicar IP, puertos, nombres de equipos, identificadores, correos, horarios exactos de la
  agenda ni nada que ayude a atacar el sistema (tampoco puntos débiles o pendientes).
- La web nunca se conecta al ThinkPad: solo datos elegidos a mano, que se enseñan antes del primer push.
- No leer nunca documentos comprometedores (credenciales, memorias, notas personales).

## Contenido disponible (resumen lógico)
- **Asistente:** vive en el ThinkPad, siempre encendido. Se le habla desde el móvil. Lleva estudios,
  correo y agenda, y envía un resumen con eso y la actualidad.
- **Workflow de agentes:** se trabaja desde otro equipo contra el ThinkPad. Un modelo
  coordina; otros planifican, critican el plan, escriben y revisan; hay uno para leer documentos
  largos, repuestos si se agota la cuota y una revisión de seguridad aparte. Quien critica nunca es
  quien planificó. Este circuito es distinto del del asistente: un correo no pasa por los modelos.
- **Configuración:** reglas compartidas que solo aceptan cambios firmados; skills bajo demanda;
  terceros fijados a una versión y escaneados.
- **Cuidado del sistema:** vigilancia, copias, registro de cambios y revisión con aprobación humana.
