# WebCocheOEM

Visor 3D para inspeccionar y modificar coches pieza por pieza.

## Coche piloto

BMW Serie 1 (E87) 118i, motor N46B20B, Pre-LCI, 5 puertas (UF31/UF32).

El modelo de carrocería disponible procede de un mod BeamNG LCI 2007–2011. Se usa solo como visualización; no valida referencias OEM, faros ni piezas de carrocería del piloto Pre-LCI.

## Estructura

- `index.html`: shell del visor.
- `src/core3d/`: carga Three.js y el modelo GLB con Draco.
- `src/ui/`: interfaz y estilos.
- `src/search/`: lógica de búsqueda, pendiente de extraer en el primer Issue de Jules.
- `data/e87-n46b20b.json`: semilla actual de 11 piezas y 6 mejoras.
- `schemas/`: contrato de validación del catálogo.
- `tests/`: Vitest, integridad del catálogo y del modelo.
- `models/bmw-e87.glb`: modelo 3D existente, 2,47 MB.

Los datos de catálogo se han movido desde el HTML sin ampliar la semilla ni corregir valores por intuición. No se inventan referencias OEM, precios ni datos técnicos. VANOS N46: `11367560462`; brida trasera: `11537583666`. No usar las referencias incompatibles N52 `11367585425` ni M54 `11537519710`.

## Desarrollo

Requiere Node.js 22.12 o posterior.

```sh
npm install
npm run dev
npm run validate:data
npm test
npm run build
```

Vite empaqueta los assets del decodificador Draco desde Three.js como archivos locales del build. `node_modules/` y `dist/` no se versionan.

## Flujo del equipo

Jules trabaja solo mediante Issues atómicas y pull requests. Codex audita los cambios y Andrés decide si se aceptan. La arquitectura v2 está en un pull request de revisión; las tareas de Jules quedan bloqueadas hasta que Andrés lo apruebe.
