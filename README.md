# WebCocheOEM

Guía de identificación, piezas, compatibilidad, compra y reparación para el BMW Serie 1 E87 118i Pre-LCI con motor N46B20B (UF31/UF32, 5 puertas).

## Estado actual

La app usa Vite, ES Modules, Three.js y Vitest. Incluye una semilla de 11 piezas y 6 modificaciones, búsqueda por OBD/síntomas, build, y un visor GLB. El modelo disponible es una carrocería LCI 2007–2011 y solo se usa como referencia visual; los pins son aproximados y no identifican una zona segura de trabajo.

El buscador OBD conserva la normalización NFD existente. La validación detecta IDs repetidos, relaciones rotas y referencias incompatibles N52/M54. Las fichas permiten buscar una referencia en AUTODOC y Amazon, pero esos resultados no comprueban el VIN ni proporcionan un precio en vivo.

La búsqueda por VIN/matrícula todavía no está conectada a un proveedor. Las instrucciones, tiempos, pares, precios y dictámenes ITV que no tienen fuente y fecha registradas aparecen como pendientes, no como datos de reparación o compra. El estado de la evidencia y las fases siguientes están en [ROADMAP.md](ROADMAP.md).

VANOS `11367560462`, termostato `11537510959` y brida trasera `11537583666` tienen fuentes de aplicación asociadas. VANOS y termostato muestran el último precio genuino observado en BMW UK, en GBP y con fecha; no es una cotización española. La compatibilidad final siempre debe confirmarse por VIN.

## Estructura

- `index.html`: interfaz y flujo del usuario.
- `src/core3d/`: Three.js, Draco y modelo GLB.
- `src/ui/`: interfaz y estilos.
- `src/search/`: búsqueda OBD y normalización.
- `src/commerce/`: enlaces de búsqueda por referencia OEM.
- `data/e87-n46b20b.json`: semilla y fuentes registradas por ficha.
- `schemas/`: contrato de datos.
- `scripts/`: validación del catálogo.
- `tests/`: Vitest para datos, búsqueda, integridad y enlaces.
- `models/bmw-e87.glb`: modelo 3D, 2,47 MB, LCI visual únicamente.

## Desarrollo

Requiere Node.js 22.12 o posterior.

```sh
npm ci
npm run dev
npm run validate:data
npm test
npm run build
```

Vite empaqueta Draco desde Three.js. `node_modules/` y `dist/` no se versionan.

## Trabajo y revisión

Codex implementa por fases en ramas y PRs revisables, sin aprobación paso a paso. Andrés decide la integración final. Jules realiza auditorías independientes. No se guardan claves de proveedores en el navegador o el repositorio.
