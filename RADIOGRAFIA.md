# Radiografía de WebCocheOEM

Estado del checkout `feat/v2-architecture` al 9 de diciembre de 2026. El PR #1 sigue abierto y no está integrado en `main`.

## Repositorio y arquitectura

```
index.html
package.json
vite.config.js
data/e87-n46b20b.json
schemas/e87-n46b20b.schema.json
models/bmw-e87.glb
src/
  main.js
  core3d/model-loader.js
  commerce/retailer-search.js
  search/normalize.js
  search/obd-search.js
  ui/application.js
  ui/main.css
scripts/
  catalog-invariants.mjs
  copy-draco.mjs
  validate-data.mjs
tests/
  dataIntegrity.test.js
  retailerSearch.test.js
  search/obd-search.test.js
.github/workflows/ci.yml
```

La app conserva 11 piezas y 6 modificaciones del catálogo semilla. Ajv valida la forma del JSON y un validador adicional comprueba IDs únicos, referencias entre fichas, exclusiones N52/M54 y el límite de uso del modelo LCI. Vitest cubre estos invariantes y el GLB.

## Estado funcional

- El buscador OBD se extrajo a una función pura y conserva la normalización NFD existente.
- El perfil del vehículo es manual y único. La UI no solicita VIN/matrícula mientras no haya un proveedor autorizado.
- Las fichas pueden abrir búsquedas actuales por referencia OEM en AUTODOC y Amazon. No hay precios en vivo, afiliación ni garantía de compatibilidad.
- Tres fichas tienen fuente de referencia/aplicación (VANOS, termostato y brida trasera); VANOS y termostato incluyen precio genuino observado en BMW UK, con fecha y moneda. Las demás siguen pendientes de auditoría.
- Se ocultaron de la UI los precios, pares, tiempos, rendimientos y juicios ITV de la semilla que aún no tienen fuente/fecha registrada. La build muestra que falta validar.
- Las reglas heredadas de combinación se presentan como posibles conflictos pendientes, sin afirmar incompatibilidad o legalidad concluyente.
- La comprobación visual en 360×800, 720×900 y 1280×800 pasó sin desbordamiento horizontal; el formulario se apila en móvil y los controles principales alcanzan 44 px.

## Modelo 3D y alcance

`models/bmw-e87.glb` mide 2,47 MB, usa Draco + WebP y tiene 122 mallas y 316.285 triángulos. Procede de un mod BeamNG LCI 2007–2011. Es una carrocería visual: no representa el motor N46B20B, sus piezas internas, ni una ubicación segura para intervenir. Los pins del catálogo son aproximados. No hay .glb de piezas internas ni CAD/diagramas de reparación verificados para el piloto.

## Límites que bloquean fases futuras

- Identificación VIN/matrícula: falta proveedor con licencia, tratamiento de datos aprobado y credenciales gestionadas en servidor. La consulta puede devolver más de una variante; hay que resolverla con datos del coche.
- Datos de piezas: faltan fuentes por afirmación para la mayoría de referencias, variantes, precios, pares, herramientas, tiempos y procedimientos.
- Precios de tienda: requieren feed/API permitido o búsquedas externas; no se deben cachear en cifras estáticas sin fecha, moneda y enlace de fuente.
- Compatibilidad y modificaciones: las reglas de la semilla todavía no llevan evidencias por combinación. Requieren reglas de montaje/componentes documentadas.
- ITV España: usar el Manual de Reformas vigente y el procedimiento ITV aplicable. La web no debe emitir VERDE/AMARILLO/ROJO sin revisar la reforma exacta, el componente y la documentación.
- Reparación 3D: faltan modelos Pre-LCI de piezas internas y procedimientos de taller; no fingir una secuencia manipulable sobre el GLB de carrocería LCI.

## Qué estaba roto antes de v2

La rama anterior concentraba HTML, CSS, Three.js, catálogo, GLB y Draco en un único `index.html` de 9.429.762 bytes, con recursos en Base64 y sin build, esquema, tests o módulos. V2 separó el arranque, la UI, el loader, los datos, el esquema y el build.

## Próximas fases

El orden y las dependencias externas están registrados en [ROADMAP.md](ROADMAP.md). No se empieza a ampliar a otras marcas mientras el perfil E87 no tenga la identificación, las fuentes y los flujos de reparación validados.
