# Radiografía del repositorio WebCocheOEM

Estado comprobado el 9 de diciembre de 2026. La rama `feat/v2-architecture` contiene la propuesta de migración; `main` conserva la versión publicada hasta que Andrés revise y apruebe el pull request.

## Estado anterior a la propuesta v2

El `index.html` monolítico medía 9.429.762 bytes e incluía la aplicación, CSS, Three.js r186, los datos del catálogo, un decodificador Draco, y el modelo GLB, varios de ellos codificados en Base64. No había `package.json`, módulos fuente, datos JSON, esquema ni tests automatizados.

El modelo binario `models/bmw-e87.glb` sí existe en la rama base y mide 2,47 MB. Tiene Draco + WebP, 122 mallas y 316.285 triángulos; el nodo de capó es `se87_hood` y la longitud usada por el visor es 4,42 m. Procede de una carrocería LCI 2007–2011 y solo se usa con fin visual para el piloto Pre-LCI.

## Arquitectura v2 preparada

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
  ui/application.js
  ui/main.css
  search/                 (reservado para el Issue 1)
scripts/
  copy-draco.mjs
  validate-data.mjs
tests/
  dataIntegrity.test.js
  search/                  (reservado para el Issue 1)
.github/workflows/ci.yml
```

Vite sirve la web como ES Modules. Three.js se instala por npm y usa los loaders oficiales de GLTF y Draco; el script de build copia el decodificador localmente. El HTML conserva el shell y la aplicación existente se extrae a un módulo, aún pendiente de dividir por responsabilidad. Los 11 registros y 6 mejoras pasan a un JSON único y se validan con JSON Schema/Ajv. Vitest comprueba esquema, referencias protegidas y el GLB.

## Hallazgos y límites

- La aplicación conserva el buscador OBD en `src/ui/application.js`; ya elimina acentos mediante normalización NFD. El primer Issue lo extraerá conservando su comportamiento y añadirá casos límite; no se reinventa el normalizador.
- El catálogo aún cubre solo la semilla existente; no están verificadas las piezas de escape, electrónica, transmisión e interior.
- Las mejoras de Stage 1 y escape que no tienen ficha siguen sin colgar de una pieza; sus campos existentes se han preservado.
- No se reescribieron los datos de precios, pares de apriete, montaje o compatibilidad.
- La propuesta mantiene `src/core3d/` protegida para Jules salvo autorización expresa en un Issue.
- Las pruebas y el build se ejecutan en CI; la base no debe considerarse aprobada hasta revisión de Andrés y auditoría de Codex.

## Orden de trabajo

1. Separar el monolito y retirar los Base64 de librerías, decodificador y modelo.
2. Mantener el catálogo como JSON tipado y validado por esquema, sin ampliar su contenido.
3. Dejar Vitest, validación de datos y build en CI.
4. Tras la aprobación de Andrés: Issues atómicas de Jules, primero buscador OBD y tests, después regresión de datos y finalmente móvil.
