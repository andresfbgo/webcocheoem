# WebCocheOEM

Guía de identificación, piezas, compatibilidad, compra y reparación para el BMW Serie 1 E87 118i Pre-LCI con motor N46B20B (UF31/UF32, 5 puertas).

## Estado actual

La app usa Vite, ES Modules, Three.js y Vitest. Incluye una semilla de 11 piezas y 6 modificaciones, búsqueda por OBD/síntomas, build, y un visor GLB. El modelo disponible es una carrocería LCI 2007–2011 y solo se usa como referencia visual; los pins son aproximados y no identifican una zona segura de trabajo.

El buscador OBD conserva la normalización NFD existente. La validación detecta IDs repetidos, relaciones rotas y referencias incompatibles N52/M54. Las fichas permiten buscar una referencia en AUTODOC y Amazon, pero esos resultados no comprueban el VIN ni proporcionan un precio en vivo.

La búsqueda por VIN/matrícula todavía no está conectada a un proveedor. El catálogo ya no conserva pares, tiempos, costes de taller, rendimiento o dictámenes ITV heredados sin fuente. Desde cada elemento de Mi build se puede abrir la consulta ITV con el elemento seleccionado; la plantilla no decide si es una reforma. El resumen se prepara localmente, no se envía ni guarda VIN/matrícula y no determina legalidad. Los precios se refieren solo a España y pueden mostrarse como rangos orientativos de ±25% sobre una oferta española con fecha; no son cotizaciones en vivo y no confirman compatibilidad. El estado y las fases siguientes están en [ROADMAP.md](ROADMAP.md).

La build se guarda en el navegador con los IDs, el estado y una lista personal para preparar una reparación. La lista ayuda a recordar confirmar variante, referencia, procedimiento y medios; no contiene instrucciones ni la valida la web. No se guarda VIN ni matrícula y no se sincroniza entre dispositivos.

Hay ofertas españolas consultadas el 9 de diciembre de 2026 para el filtro original BMW `13717532754` (29,50 €), VANOS Gates `11367560462` (58,68 €), brida BMW original `11537583666` (28,34 €) y aftermarket (8,76 €), termostato Meat&Doria `11537510959` (50,90 €) y servomotor Valvetronic NTY `11377548387` (102,09 €). La app aplica ±25% a cada observación y distingue genuino BMW de aftermarket. Para filtros deportivos queda una referencia comparable BMC, sin confirmar el motor exacto ni el ajuste por VIN. Los precios de Febi y CARMOTION se retiraron porque procedían de una fuente que prohíbe reproducir sus datos. Los portes y la aplicación exacta por VIN no están confirmados en todas las ofertas.

La interfaz solo muestra una referencia como buscable cuando hay fuente tanto para el número como para su aplicación al vehículo. Las demás referencias de semilla quedan ocultas en la ficha, el buscador y los enlaces de compra hasta completar su auditoría.

## Estructura

- `index.html`: interfaz y flujo del usuario.
- `src/core3d/`: Three.js, Draco y modelo GLB.
- `src/ui/`: interfaz y estilos.
- `src/search/`: búsqueda OBD y normalización.
- `src/commerce/`: enlaces de búsqueda por referencia OEM.
- `src/configuration/`: compatibilidad y guardado local de la build.
- `src/pricing/`: cálculo de rangos orientativos sobre precios observados en España.
- `src/repairs/`: preparación personal previa al trabajo; no sustituye un manual de taller.
- `src/itv/`: resolución segura de los elementos de la build seleccionados para la consulta ITV.
- `data/e87-n46b20b.json`: semilla y fuentes registradas por ficha.
- `schemas/`: contrato de datos v2; excluye los campos técnicos heredados que no tenían fuente.
- `scripts/`: validación del catálogo.
- `tests/`: Vitest para datos, búsqueda, integridad y enlaces.
- `tests/repairs/`: reglas de la lista de preparación.
- `tests/itv/`: selección de elementos de Mi build para el formulario ITV.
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
