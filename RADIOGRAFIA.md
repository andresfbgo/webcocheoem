# Radiografía del repositorio WebCocheOEM — foto real (2026-12-09)

Para ChatGPT y Gemini Pro, para cerrar la arquitectura v2. Preparada por Muse, a petición de Andrés.

## Repo

- Nombre/URL: https://github.com/andresfbgo/webcocheoem
- Rama activa: main
- Visibilidad: privado
- Cuenta: andresfbgo
- Creado: 2026-12-09 18:17 CET, desde el navegador de Andrés (la API directa de GitHub no dejaba crear repos).

## Árbol de archivos (2026-12-09)

```
webcocheoem/
  README.md            — resumen del proyecto, apunta a AGENTS.md
  AGENTS.md            — documento único para Jules AI y todo el equipo
  MASTER_CONTEXT.md    — resumen del MASTER_CONTEXT de Drive
  index.html           — visor 3D actual, 1,2 MB, un solo archivo
  models/              — vacío. Falta el .glb real del E87.
```

No hay package.json, no hay src/, no hay data/*.json, no hay tests. Todo el código, el catálogo y los datos viven dentro de index.html.

## Stack actual

- Un solo archivo HTML, sin build.
- Three.js global (THREE.*), OrbitControls, WebGLRenderer con sombras y ACESFilmicToneMapping.
- GLTFLoader + DRACOLoader para cargar un .glb real, con centrado y escalado automático, ocultar capó por nombre de nodo y vista alambre.
- Sin .glb en el repo: el visor muestra un esquema provisional generado por código, rotulado "ESQUEMA PROVISIONAL — no es el modelo real", solo para colocar los 11 pins.
- Catálogo dentro del HTML: semilla corregida de 11 piezas, con esquema v2 (pedagogía, economía taller vs DIY, pares de apriete, OBD, ITV).
- Buscador OBD por tokens, sin acentos. Buscador de catálogo por sistema y ubicación, con contador.
- Simulador de mejoras y builds, con homologación estimada aparte y descarga en .txt.

## Datos OEM

- Semilla verificada de 11 piezas. Referencias correctas, por ejemplo VANOS 11367560462 y brida trasera 11537583666.
- Nunca mezclar N52/M54 en el N46B20B.
- Falta la semilla de escape, electrónica, transmisión e interior: no se ha inventado.
- No hay .json validado todavía, ni API key en Muse.

## Qué está roto o mal ejecutado hoy

1. Arquitectura monolítica: todo en un index.html de 1,2 MB. No hay separación data/ / src/core3d/ / src/ui/ / tests/.
2. Sin .glb real del E87. Candidato: mod BeamNG "BMW 1-Series (E87) 2007-2011", 276 MB, .dae, a convertir a .glb. Lo está descargando Andrés. ModLand Assetto "Bmw e87 118d" no es gratis: es de pago vía Patreon.
3. Carga de .glb implementada pero sin probar con un E87 real: no se ha verificado centrado, escala, capó por nombre de nodo ni pins con un modelo real.
4. Sin tests automatizados. Jules no puede "ver" el navegador como un humano.
5. Sin esquema de validación de datos OEM.

## Siguiente paso (confirmado por Andrés)

ChatGPT + Gemini cierran en una ronda la arquitectura v2 limpia, con AGENTS.md y MASTER_CONTEXT.md definitivos, y el primer lote de Issues atómicos para Jules, con auditoría de Codex en cada PR.

Prioridad: WebCocheOEM primero. Joy Eslava después.
