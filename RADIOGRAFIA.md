# Radiografía del repositorio WebCocheOEM — foto real (actualizada 2026-12-09 19:22 CET)

Para ChatGPT y Gemini Pro, para cerrar la arquitectura v2. Preparada por Muse, a petición de Andrés.

## Repo

- Nombre/URL: https://github.com/andresfbgo/webcocheoem
- Rama activa: main
- Visibilidad: público desde el 2026-12-09 18:41 CET (antes privado; lo cambió Andrés para que Gemini pueda verlo por URL)
- Cuenta: andresfbgo
- Creado: 2026-12-09 18:17 CET, desde el navegador de Andrés (la API directa de GitHub no dejaba crear repos).

## Árbol de archivos (2026-12-09 19:22 CET)

```
webcocheoem/
  README.md            — resumen del proyecto, apunta a AGENTS.md
  AGENTS.md            — documento único para Jules AI y todo el equipo
  MASTER_CONTEXT.md    — resumen del MASTER_CONTEXT de Drive
  index.html           — visor 3D actual, 9,0 MB exportado (1,2 MB antes del .glb),
                         un solo archivo con el .glb y el decodificador Draco incrustados
  models/
    bmw-e87.glb        — modelo 3D real, 2,47 MB, Draco + WebP, 122 mallas
```

No hay package.json, no hay src/, no hay data/*.json, no hay tests. Todo el código, el catálogo y los datos viven dentro de index.html. Esa es la refactorización que propone la arquitectura v2.

## Stack actual

- Un solo archivo HTML, sin build.
- Three.js global (THREE.*), OrbitControls, WebGLRenderer con sombras y ACESFilmicToneMapping.
- GLTFLoader + DRACOLoader (shim local con draco_decoder.js/.wasm de three@0.160.0, porque el three.min.js del proyecto no trae DRACOLoader).
- **Modelo real cargado: `models/bmw-e87.glb`.** El visor lo carga al abrirse, centrado y escalado a 4,42 m. El esquema provisional desaparece al cargar; si la carga falla, vuelve al esquema y muestra el error. Capó por nodo `se87_hood` (ocultar/mostrar comprobado en ambos sentidos). Pins activos.
- Catálogo dentro del HTML: semilla corregida de 11 piezas, con esquema v2 (pedagogía, economía taller vs DIY, pares de apriete, OBD, ITV).
- Buscador OBD por tokens, sin acentos. Buscador de catálogo por sistema y ubicación, con contador.
- Simulador de mejoras y builds, con homologación estimada aparte y descarga en .txt.

## Modelo 3D real

- Origen: mod BeamNG "BMW 1-Series (E87) 2007-2011", zip sheike87fix.zip 276 MB, `vehicles/se87/se87.dae` 62,8 MB. Convertido con assimpjs (Blender no pudo usarse para el .dae: sin addon Collada en los portables probados). Limpieza con gltf-transform: 142 nodos borrados (variantes duplicadas, piezas ETK800, transmisión delantera AWD).
- Resultado: 2,47 MB, 122 mallas, 316.285 triángulos, 19 texturas máx. 1024 px WebP, 33 materiales. 56 de 75 texturas recuperadas; 19 sin archivo en el zip (sobre todo normales e interiores) quedaron con color base.
- **Largo real 4,42 m, no 4,23 m.** El mod es LCI 2007-2011 y mezcla piezas E81/E82/E91, con motor N43 en sus configuraciones: sirve como carrocería 3D de 5 puertas, nunca para validar referencias OEM de carrocería o faros.
- Carrocería blanca: la pintura es del sistema BeamNG, no una textura; no hay material `se87_body` que teñir sin manchar chasis e interior.
- El .dae original de 276 MB nunca sube a GitHub (límite 100 MB sin LFS).

## Datos OEM

- Semilla verificada de 11 piezas. Referencias correctas, por ejemplo VANOS 11367560462 y brida trasera 11537583666.
- Nunca mezclar N52/M54 en el N46B20B.
- Falta la semilla de escape, electrónica, transmisión e interior: no se ha inventado.
- No hay .json validado todavía, ni API key en Muse. El bloque JS final sin Base64 está en Drive (Equipo de Agentes IA > WebCocheOEM) como app-logica.js, 44,7 KB, para que Gemini cierre su auditoría.

## Qué está roto o mal ejecutado hoy

1. Arquitectura monolítica: todo en un index.html de 9,0 MB exportado. No hay separación data/ / src/core3d/ / src/ui/ / tests/.
2. Three.js y Draco incrustados en el HTML (Base64). La v2 los saca a npm/Vite.
3. Fallos pequeños detectados por Gemini en el código real: selector de cambio sin "Manual 5 velocidades" (caja real del E87 118i Pre-LCI), favicon vacío, botón "Identificar" descolgado en móvil.
4. Sin tests automatizados. Jules no puede "ver" el navegador como un humano.
5. Sin esquema de validación de datos OEM.

## Arquitectura v2 (propuesta de Gemini, en debate)

- Vite + Vanilla ES Modules, Three.js por npm, cero Base64, Vitest, Ajv.
- Estructura: data/vehicles, data/parts, data/upgrades, schemas/part.schema.json y vehicle.schema.json, src/core3d/ (protegido), src/search/, src/domain/, src/ui/, scripts/validate-data.mjs, tests/.
- JSON Schema OEM con `lciScope` (pre-lci / shared-mechanical), `verificationStatus` con `source` obligatorio si verified, lista negra N52/M54 en tests.
- Primer lote de 3 Issues para Jules: (1) extraer buscador OBD a módulo + tests Vitest, (2) validador OEM anti-regresión, (3) responsive móvil del catálogo.
- Pendiente: contraste de ChatGPT y visto bueno final de Andrés. Nada se traslada a MASTER_CONTEXT ni a AGENTS.md hasta entonces.

## Siguiente paso (confirmado por Andrés)

ChatGPT + Gemini cierran en una ronda la arquitectura v2 limpia, con AGENTS.md y MASTER_CONTEXT.md definitivos, y el primer lote de Issues atómicos para Jules, con auditoría de Codex en cada PR.

Prioridad: WebCocheOEM primero. Joy Eslava después.
