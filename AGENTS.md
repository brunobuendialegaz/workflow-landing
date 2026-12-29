# workflow-landing

Landing pública que enseña una infraestructura personal de agentes de IA. Dos objetivos con el mismo
peso: la web y **que quien la encarga aprenda arquitectura** (sabe HTML, CSS y JS).

## Cada chat es una tarea
Al empezar lee `progreso.md`, tu fichero de `tareas/` y **solo** lo que ese fichero indique.

Al terminar:
1. Compruébala en la vista previa del navegador (autorizado).
2. Explica qué has hecho, cómo funciona y por qué así, y propón el reto de la tarea.
3. Actualiza `progreso.md` (menos de 30 líneas) y, si cambia la estructura, `docs/ARQUITECTURA.md`.
4. Haz commit. **No hagas push sin preguntar.**
5. Da la frase exacta para el siguiente chat.

Si la tarea crece, pártela en un fichero nuevo de `tareas/` en lugar de alargar el chat.

## Cómo explicar
- Antes de aplicar una decisión que afecte a la estructura: opciones, recomendación y motivo, y
  **espera la decisión**. Si es importante, apúntala en `docs/decisiones/NNN-nombre.md`
  (problema, opciones, elegida, por qué, qué se pierde).
- En español, en bloques pequeños, comparando con HTML, CSS y JS, nombrando los ficheros y diciendo
  dónde verlo o probarlo.
- El reto es un cambio pequeño que hace quien aprende (10 minutos). No lo hagas por esa persona.

## Arquitectura
- Sigue `docs/ARQUITECTURA.md`.
- Un fichero, una responsabilidad. Si pasa de unas 200 líneas, pártelo o explica por qué no.
- Las escenas son datos y funciones puras: sin DOM ni WebGL. Añadir o quitar una no toca las demás.
- Sin capas ni dependencias que no resuelvan un problema de hoy.

## Seguridad (repo y web públicos)
- Nunca publicar IP, puertos, nombres de equipos, identificadores, correos, rutas personales,
  horarios de la agenda, puntos débiles ni nada que ayude a atacar el sistema. Vale para código,
  textos, docs, tests, `progreso.md` y mensajes de commit.
- La web no se conecta nunca al ThinkPad. El contenido son datos elegidos a mano y se enseñan antes
  del primer push.
- Fuentes: el repo privado de configuración (la ruta se da en el chat), solo lectura. No leer credenciales, memorias ni notas personales.

## Skills
Se instalan con `scripts/skills.sh` (no se versionan).
- `impeccable`: solo como guía (`critique`, `animate`, `layout`, `typeset`, `overdrive`, `polish`,
  `audit`). Está sin su motor: no ejecutes sus comandos ni uses `new-work`, `craft` o `live`. La
  dirección visual la marca `docs/BRIEF.md`.
- `web-design-guidelines`: revisión final. Ignora las reglas propias del inglés (mayúsculas en títulos).

## Comandos (desde la tarea 01 y 02)
`npm run dev` · `npm run check` · `npm test`
