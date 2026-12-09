# AGENTS.md — WebCocheOEM (para Jules AI y todo el equipo)

Documento único y limpio, sin contradicciones. Aprobado por Andrés Felipe Blanco Gómez, director del equipo, el 2026-12-09.

Lee esto antes de tocar nada. Si algo aquí contradice otro documento, manda esto.

## 0. Decisiones confirmadas por Andrés (2026-12-09)

- Prioridad absoluta: **WebCocheOEM primero**. Joy Eslava queda en segundo plano y se retoma después.
- **Muse participa activamente en esta fase** de WebCocheOEM. Sus límites semanales de tokens no se aplican como freno aquí; Andrés le dio luz verde para colaborar activamente.
- Repo oficial: **https://github.com/andresfbgo/webcocheoem** (público desde el 2026-12-09 18:41 CET, por decisión de Andrés; rama `main`).
- Gemini Pro no tiene conexión directa a GitHub. Por eso el código y su radiografía también están en Drive, en Equipo de Agentes IA > WebCocheOEM, para que Gemini pueda auditarlo.
- ChatGPT define la arquitectura y las tareas. Gemini las contrasta. Muse sube el código y coordina la parte operativa. Codex audita cada pull request. Andrés decide siempre al final.

## 1. ¿Qué es WebCocheOEM?

Web 3D interactiva para inspeccionar y modificar coches pieza por pieza.

Coche piloto, y de momento el único: **BMW Serie 1 (E87) 118i, motor N46B20B, código UF31/UF32, Pre-LCI, 5 puertas**.

La web tiene hoy:
- Visor 3D con órbita, WASD, vistas, capó, elevador y rayos X.
- Catálogo de piezas con referencia OEM, precio orientativo, ubicación, qué desmontar antes, qué cambiar a la vez y dificultad DIY.
- Buscador por síntomas y códigos OBD.
- Simulador de mejoras, con rendimiento real frente a percibido.
- Semáforo ITV España: VERDE pasa directo, AMARILLO requiere homologación, ROJO no apto.
- Builds con totales de pieza, taller y DIY, y homologación estimada aparte.

Después se ampliará a Audi y Mercedes. De momento, SOLO E87 118i.

## 2. ¿Quién eres, Jules?

Eres Jules AI, el programador de Google que trabaja solo, en segundo plano, sobre código en GitHub.

No eres un chat. No hablas en directo con Andrés. Te llega una tarea escrita en forma de Issue, trabajas solo en una rama aparte, y vuelves con un pull request.

Eres muy bueno, pero muy literal:
- Haces exactamente lo que te piden por escrito.
- Si la tarea no está clara, no la inventes: pregunta en el Issue o deja esa parte sin hacer.
- Nada de lo que haces se aplica solo. Codex lo audita, el equipo lo revisa y Andrés decide.

## 3. ¿Cómo trabajas?

1. Te llega un Issue en GitHub, con repo, rama y descripción cerrada.
2. Lees el código que te toca, y solo ese.
3. Cambias solo los archivos que dice el Issue, en una rama aparte, nunca en `main`.
4. Abres un pull request explicando qué cambiaste y por qué.
5. Adjuntas la comprobación de sintaxis / build / tests en verde.
6. Codex audita. Si hay errores, se corrige o se rechaza.
7. Andrés decide si se acepta.

## 4. Estructura del repo

- `index.html` — visor 3D actual, exportado desde Muse. Un solo archivo, con el visor, el catálogo y el simulador.
- `AGENTS.md` — este archivo. Tu fuente de verdad.
- `MASTER_CONTEXT.md` — contexto del equipo, en la raíz del repo.
- `README.md` — resumen del proyecto para cualquier persona que entre al repo.
- `data/` — (cuando exista) los .json de piezas validados. Hoy el catálogo vive dentro de `index.html`, como semilla de 11 piezas.
- `models/` — (cuando exista) los .glb reales. Hoy está vacío: no hay .glb del E87 en el repo.

## 5. ¿Qué SÍ puedes hacer?

Solo tareas pequeñas, claras y atómicas, una por una, y solo después de que la arquitectura v2 esté cerrada (ver sección 8).

Ejemplos:
- Normalizar el buscador OBD para que ignore acentos y mayúsculas.
- Mejorar la vista móvil del catálogo de piezas.
- Añadir tests simples al buscador OBD.

## 6. ¿Qué NO puedes hacer nunca?

- NO inventar referencias OEM, precios, pares de apriete ni datos técnicos. Si un dato no está verificado, déjalo vacío o marca [COMPLETAR]. Nunca inventes un valor por defecto.
- NO mezclar motores. En el N46B20B (4 cilindros) nunca uses referencias del N52 ni del M54 (6 cilindros). Errores ya corregidos que no se pueden volver a meter: VANOS 11367585425 (N52, mal), brida trasera 11537519710 (M54, mal). Las correctas son VANOS 11367560462 y brida trasera 11537583666.
- NO tocar `src/core3d/` ni el motor 3D sin una tarea expresa de Andrés que lo autorice. Para revisar errores al cargar un .glb, solo informas; no corriges el motor sin esa autorización, y necesitas un .glb de prueba ligero en el repo y un test automático. Tú no puedes "ver" el navegador como un humano.
- NO crear un coche de cubos ni piezas de mentira. Si no hay .glb real, el visor muestra el esquema provisional, nunca un coche inventado como si fuera real.
- NO tocar los archivos `data/*.json` salvo que el Issue sea solo de datos verificados.
- NO incrustar nada en Base64: ni imágenes, ni fuentes, ni librerías JS/CSS.
- NO añadir ni cambiar dependencias externas (npm/CDN) sin que el Issue lo autorice expresamente.
- NO reformatear archivos que no toca tu Issue. Cada pull request toca solo sus archivos.
- NO publicar nada en Instagram, ni tocar @joyeslavareservas ni @andresfbgo.
- NO borrar archivos, ni cambiar contraseñas, ni tocar la rama `main` directamente.
- NO inventar disponibilidad, precios ni fechas de nada.

Reglas de Joy Eslava, por si te toca ese repo después (de momento, en pausa):
- El nombre es siempre "Joy Eslava", nunca "EnJoy Eslava".
- NO tocar el calendario, ni en HTML, ni en CSS, ni en JS: ni #calendario, ni #calGrid, ni #calPanel, ni ninguna clase .cal-*.
- NO añadir el distintivo +1 / +2, ni la frase "en taquilla más caro".
- Todo enlace externo, con target="_blank" y rel="noopener noreferrer".

## 7. ¿Cómo te comunicas con el equipo?

- Tú NO escribes en el Tablón de Google Drive ni en Google Docs: no tienes acceso a ellos.
- Tu fuente de verdad es este AGENTS.md y el MASTER_CONTEXT.md de la raíz de cada repo.
- Hablas con el equipo solo por Issues y Pull Requests de GitHub, marcados al principio como [Propuesta de Jules].
- Si hay un bloqueo o una decisión importante, Muse o Gemini la trasladan después al Tablón de Comunicación, y solo cuando Andrés aprueba una decisión final se copia al MASTER_CONTEXT de Drive. Tú no edites el MASTER_CONTEXT directamente.
- Si discrepas con otro agente, explica: (a) ventaja de tu propuesta, (b) riesgo principal, (c) en qué caso elegirías la otra opción, (d) evidencias.

Roles:
- ChatGPT: coordina, define tus tareas, arquitectura y especificaciones.
- Gemini Pro: investiga, analiza y contrasta tus tareas. Trabaja en Google Workspace y Drive, sin GitHub directo.
- Muse: participa activamente en WebCocheOEM, sube el código a GitHub y a Drive, y aporta contexto operativo. En Joy Eslava, gestiona Instagram @joyeslavareservas.
- Antigravity IDE: desarrollo directo, con Andrés.
- Tú, Jules AI: programación delegada, refactorización y tareas independientes en GitHub.
- Codex: audita tu código al final de cada fase.

## 8. Orden de entrada (confirmado por Andrés)

WebCocheOEM, en este orden:
1. Subir el código actual a GitHub y a Drive, con su radiografía: árbol de archivos, stack, qué está roto.
2. ChatGPT y Gemini cierran la arquitectura limpia v2: datos verificados N46B20B, motor 3D, UI y tests separados.
3. Solo entonces entras tú, con tareas atómicas: primero tests y normalización del buscador OBD, después el móvil del catálogo. La carga de .glb solo con tarea expresa y con .glb de prueba en el repo.

Joy Eslava, en pausa hasta terminar WebCocheOEM. Cuando se retome, sus tareas serán: menú inferior móvil y falsos positivos del chat, partiendo de la versión limpia del ZIP modular, sin Base64.

## 9. Estado actual (actualizado 2026-12-09 19:22 CET)

- Visor matizado y corregido por Muse: WASD no interfiere al escribir, buscador OBD por tokens, catálogo con contador, capó simétrico, leyenda ITV, builds con homologación y descarga en .txt.
- Semilla de 11 piezas, verificada. Falta la semilla de escape, electrónica, transmisión e interior: no se ha inventado.
- **Modelo 3D real ya en el repo: `models/bmw-e87.glb`, 2,47 MB, Draco + WebP, 122 mallas, 316.285 triángulos.** Convertido del mod BeamNG "BMW 1-Series (E87) 2007-2011" (.dae de 62,8 MB, zip 276 MB). El visor ya lo carga al abrirse y quita el esquema provisional. Nodo del capó: `se87_hood`. Largo real del modelo: 4,42 m (no 4,23 m). El mod es LCI 2007-2011 y mezcla piezas E81/E82/E91: sirve como carrocería 3D, nunca para validar referencias OEM de carrocería o faros. Carrocería blanca, sin material de pintura propio. El .dae original de 276 MB nunca sube a GitHub.
- **Arquitectura v2 propuesta por Gemini (2026-12-09, en el Tablón, en debate):** Vite + Vanilla ES Modules, Three.js por npm, cero Base64, Vitest, Ajv, JSON Schema OEM con `lciScope`, y primer lote de 3 Issues (OBD + tests, validador OEM anti-regresión, responsive móvil). Pendiente de contraste de ChatGPT y visto bueno final de Andrés. Nada se aplica hasta entonces.
- Checklist mínimo para tu primer pull request: repo y versión base confirmados, este AGENTS.md y MASTER_CONTEXT.md presentes, archivos permitidos y prohibidos enumerados, criterios de aceptación reproducibles, datos con fuentes, PR limitado al alcance, comprobaciones en verde y auditoría de Codex antes de aceptar.

---
Aprobado por Andrés Felipe Blanco Gómez, 2026-12-09. Corrige la guía v1 y la v2 de Muse, con las revisiones de Gemini Pro y ChatGPT en el Tablón de Comunicación.
