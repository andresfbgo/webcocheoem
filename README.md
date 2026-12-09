# WebCocheOEM

Guía de identificación, piezas, compatibilidad, compra y reparación para el BMW Serie 1 E87 118i Pre-LCI con motor N46B20B (UF31/UF32, 5 puertas).

## Estado actual

La app usa Vite, ES Modules, Three.js y Vitest. Incluye una semilla de 11 piezas y 6 modificaciones, búsqueda por OBD/síntomas, build, y un visor GLB. El modelo disponible es una carrocería LCI 2007–2011 y solo se usa como referencia visual; los pins son aproximados y no identifican una zona segura de trabajo.

El buscador OBD conserva la normalización NFD existente. La validación detecta IDs repetidos, relaciones rotas y referencias incompatibles N52/M54. Las fichas permiten buscar una referencia en AUTODOC y Amazon, pero esos resultados no comprueban el VIN ni proporcionan un precio en vivo.

La búsqueda por VIN/matrícula todavía no está conectada a un proveedor. Las instrucciones, tiempos, pares y dictámenes ITV sin fuente aparecen como pendientes. Los precios se refieren solo a España y pueden mostrarse como rangos orientativos de ±25% sobre una oferta española con fecha; no son cotizaciones en vivo y no confirman compatibilidad. El estado y las fases siguientes están en [ROADMAP.md](ROADMAP.md).

La build se guarda en el almacenamiento local del navegador elegido, con identificadores de piezas y su estado (planificada, comprada o montada). No se guarda VIN ni matrícula y los datos no se sincronizan entre dispositivos.

VANOS `11367560462`, termostato `11537510959`, brida trasera `11537583666` y servomotor Valvetronic `11377548387` tienen fuentes de aplicación asociadas. El filtro original BMW `13717532754` tiene una observación española de 29,50 € IVA incluido; la app la muestra como rango estimado de ±25% (22,13–36,88 €), sin portes confirmados. Esta observación de mercado no sustituye la comprobación de compatibilidad por VIN.

La interfaz solo muestra una referencia como buscable cuando hay fuente tanto para el número como para su aplicación al vehículo. Las demás referencias de semilla quedan ocultas en la ficha, el buscador y los enlaces de compra hasta completar su auditoría.

## Estructura

- `index.html`: interfaz y flujo del usuario.
- `src/core3d/`: Three.js, Draco y modelo GLB.
- `src/ui/`: interfaz y estilos.
- `src/search/`: búsqueda OBD y normalización.
- `src/commerce/`: enlaces de búsqueda por referencia OEM.
- `src/configuration/`: compatibilidad y guardado local de la build.
- `src/pricing/`: cálculo de rangos orientativos sobre precios observados en España.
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
