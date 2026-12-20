# public/draco — PENDIENTE de copiar binarios (WCO-413)

Esta carpeta debe contener el decodificador Draco servido desde el propio
origen. **Todavía no contiene los binarios**: en este borrador no se han
descargado ni inventado.

Archivos que faltan, a copiar desde la dependencia `three` instalada
(`node_modules/three/examples/jsm/libs/draco/gltf/`):

- `draco_decoder.js` (fallback sin WebAssembly)
- `draco_decoder.wasm`
- `draco_wasm_wrapper.js`

Instrucción exacta, en la raíz del repo y tras `npm ci` aprobado:

```sh
node scripts/copy-draco-decoder.mjs
node scripts/copy-draco-decoder.mjs --check
```

El script copia los tres archivos (y la LICENSE si la trae la dependencia),
imprime bytes y sha256 de cada uno y falla sin usar la red si `three` no
está instalado. Hasta que se ejecute, `setDecoderPath` apunta aquí y la
carga del GLB fallará como error de decodificador distinguido, con el
esquema provisional y el resto de la página operativos. No integrar en
`main` sin este paso verificado y sin la aprobación de Andres.
