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

- `index.html`: shell del visor; entrada de Vite.
- `package.json` y `vite.config.js`: dependencias y build.
- `data/e87-n46b20b.json`: semilla actual de 11 piezas y 6 mejoras.
- `schemas/e87-n46b20b.schema.json`: contrato de datos.
- `src/main.js`: arranque.
- `src/core3d/`: carga Three.js, Draco y el modelo GLB. Zona protegida para Jules salvo autorización expresa en un Issue.
- `src/ui/`: interfaz y estilos.
- `src/search/`: frontera preparada para extraer el buscador OBD.
- `scripts/`: validación del JSON. Vite empaqueta los assets oficiales de Draco desde la dependencia de Three.js.
- `tests/`: Vitest; integridad de datos y del modelo, más pruebas de búsqueda al completar el Issue 1.
- `models/bmw-e87.glb`: modelo existente de 2,47 MB; LCI visual únicamente, no fuente OEM del piloto Pre-LCI.

## 5. ¿Qué SÍ puedes hacer?

Solo después de que Andrés revise y apruebe el pull request de arquitectura v2, y solo mediante Issues atómicas.

- Issue 1: extraer el buscador OBD existente a `src/search/`, preservando la normalización NFD que ya ignora acentos; añadir tests Vitest y casos límite. No normalizar desde cero.
- Issue 2: ampliar las comprobaciones anti-regresión de datos sin editar el catálogo ni el esquema.
- Issue 3: mejorar el diseño móvil dentro de los archivos que autorice el Issue.
- Mantener build, validación de datos y tests en verde; abrir un pull request limitado a los archivos enumerados.
- No añadir ni cambiar dependencias salvo que el Issue lo autorice expresamente. La dependencia de arquitectura inicial queda limitada a la propuesta que Andrés está revisando.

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

## 8. Orden de entrada

WebCocheOEM, en este orden:

1. Propuesta de arquitectura v2 en rama separada: Vite y ES Modules, catálogo JSON validado, loaders oficiales de Three.js y Draco, Vitest y CI. Se conserva la semilla actual.
2. Revisión de Codex y aprobación expresa de Andrés antes de integrar la base.
3. Solo después, Jules recibe Issues atómicas en este orden: extraer el buscador OBD existente y probarlo; ampliar la regresión del catálogo; ajustar el móvil del catálogo.
4. Cada tarea de Jules se limita a los archivos nombrados en su Issue, se entrega en pull request y pasa auditoría de Codex antes de la decisión de Andrés.

Joy Eslava sigue en pausa hasta terminar WebCocheOEM.

## 9. Estado actual (2026-12-09)

- Visor con órbita, WASD, vistas, capó, elevador y rayos X; catálogo de 11 piezas; buscador OBD por tokens y sin acentos; simulador de mejoras, ITV España y builds.
- El buscador OBD permanece dentro de `src/ui/application.js` hasta el Issue 1.
- La semilla no incluye piezas verificadas de escape, electrónica, transmisión e interior.
- **Modelo 3D:** `models/bmw-e87.glb`, 2,47 MB, Draco + WebP, 122 mallas y 316.285 triángulos. La carrocería BeamNG es LCI 2007–2011 y solo se usa visualmente; no valida referencias de carrocería ni faros del piloto Pre-LCI. Nodo de capó `se87_hood`; largo 4,42 m. El archivo DAE original no se versiona.
- **Arquitectura v2:** propuesta en `feat/v2-architecture`; el pull request incluye Vite, módulos, JSON/schema/Ajv, Vitest/CI y retirada del Base64 del HTML. La decisión final y el inicio de Jules esperan revisión de Andrés.
- VANOS correcta N46B20B: `11367560462`; brida trasera: `11537583666`. No permitir VANOS N52 `11367585425` ni brida M54 `11537519710` en campos OEM.

---
Base v2 preparada por Codex bajo instrucción explícita de Andrés el 2026-12-09; pendiente de revisión antes de integrar. La decisión de aprobar o no el pull request corresponde a Andrés.
