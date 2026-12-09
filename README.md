# WebCocheOEM

Web 3D interactiva para inspeccionar y modificar coches pieza por pieza.

Coche piloto: BMW Serie 1 (E87) 118i, motor N46B20B, código UF31/UF32, Pre-LCI, 5 puertas.

## Para Jules AI y todo el equipo

Lee primero **AGENTS.md** en la raíz de este repo. Es el documento único y limpio, sin contradicciones, aprobado por Andrés el 2026-12-09. Ahí está qué hacer, qué no tocar, y en qué orden.

Resumen en una frase: WebCocheOEM primero, Joy Eslava después; ChatGPT define las tareas, Gemini las contrasta, Muse participa activamente, Codex audita, Andrés decide.

## Qué hay en este repo

- `index.html` — visor 3D actual. Carga un .glb real con GLTFLoader + DRACO, o muestra el esquema provisional si no hay modelo.
- `AGENTS.md` — reglas de trabajo, para Jules AI y todo el equipo.
- `MASTER_CONTEXT.md` — contexto del equipo.
- `models/` — vacío de momento. Falta el .glb real del E87.

## Estado (2026-12-09)

- Visor con catálogo semilla corregida de 11 piezas, buscador OBD, simulador de mejoras, semáforo ITV España y builds.
- Falta el .glb real del E87. Candidato: mod BeamNG "BMW 1-Series (E87) 2007-2011", 276 MB, .dae, a convertir a .glb.
- No inventar referencias OEM. Datos solo verificados contra ETK/RealOEM UF31 y TecDoc.

Director: Andrés Felipe Blanco Gómez.
Repo: https://github.com/andresfbgo/webcocheoem
