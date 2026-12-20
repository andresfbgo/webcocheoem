#!/usr/bin/env node
// WCO-409 · Medición estática de bytes iniciales antes/después.
// Cuenta bytes de fuente (sin minificar ni comprimir, salvo gzip citado
// aparte) de los archivos que el navegador descarga al arrancar sin llegar
// al visor. Three.js compilado y los binarios Draco quedan como pendiente:
// sin node_modules ni build no se inventan sus tamaños.
//
// Uso: node scripts/measure-initial-bytes.mjs --seed <repo-semilla> --draft <borrador>
import { readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

const args = process.argv.slice(2);
function option(name) {
  const index = args.indexOf(name);
  if (index < 0 || !args[index + 1]) {
    console.error(`Falta ${name} <ruta>`);
    process.exit(2);
  }
  return resolve(args[index + 1]);
}
const seed = option("--seed");
const draft = option("--draft");

const NON_3D_MODULES = [
  "src/search/normalize.js",
  "src/search/obd-search.js",
  "src/commerce/retailer-search.js",
  "src/configuration/build-storage.js",
  "src/configuration/evaluate-rules.js",
  "src/data/evidence.js",
  "src/pricing/estimate.js",
  "src/repairs/readiness.js",
  "src/itv/build-selection.js",
];

function entry(root, relative, label) {
  const path = join(root, relative);
  const bytes = statSync(path).size;
  const isText = /\.(html|css|js|json)$/.test(relative);
  return {
    label: label || relative,
    file: relative,
    bytes,
    gzipBytes: isText ? gzipSync(readFileSync(path)).length : null,
  };
}
function total(entries) {
  return entries.reduce((sum, item) => sum + item.bytes, 0);
}

const beforeInitial = [
  entry(seed, "index.html"),
  entry(seed, "src/ui/main.css"),
  entry(seed, "src/main.js"),
  entry(seed, "src/ui/application.js", "src/ui/application.js (incluye el visor)"),
  entry(seed, "data/e87-n46b20b.json"),
  ...NON_3D_MODULES.map((file) => entry(seed, file)),
  entry(seed, "models/bmw-e87.glb", "models/bmw-e87.glb (descarga ansiosa al arrancar)"),
];
const afterInitial = [
  entry(draft, "index.html"),
  entry(seed, "src/ui/main.css"),
  entry(draft, "src/main.js"),
  entry(draft, "src/ui/application.js", "src/ui/application.js (sin visor ni Three.js)"),
  entry(draft, "src/ui/viewer-gate.js"),
  entry(seed, "data/e87-n46b20b.json"),
  ...NON_3D_MODULES.map((file) => entry(seed, file)),
];
const deferredAfter = [
  entry(draft, "src/ui/viewer.js"),
  entry(draft, "src/core3d/model-loader.js"),
  entry(draft, "src/core3d/model-load-errors.js"),
  entry(seed, "models/bmw-e87.glb", "models/bmw-e87.glb (solo al activar el visor)"),
];

const beforeTotal = total(beforeInitial);
const afterTotal = total(afterInitial);
const glbBytes = entry(seed, "models/bmw-e87.glb").bytes;
const result = {
  method:
    "Análisis estático de bytes de fuente sin minificar; no es el bundle de Vite. Three.js compilado y binarios Draco: pendientes de medir tras npm ci + build aprobados.",
  seedCommit: "072ccba",
  glbBytes,
  before: { initialKnownBytes: beforeTotal, entries: beforeInitial },
  after: { initialKnownBytes: afterTotal, entries: afterInitial },
  deferredAfterActivation: { knownBytes: total(deferredAfter), entries: deferredAfter },
  deltaInitialKnownBytes: afterTotal - beforeTotal,
  deltaInitialKnownPercent: Math.round(((afterTotal - beforeTotal) / beforeTotal) * 1000) / 10,
  glbShareOfBeforeInitialPercent: Math.round((glbBytes / beforeTotal) * 1000) / 10,
  pendingMeasurement: [
    "Three.js + OrbitControls compilados (chunk del visor): sin node_modules/build en la semilla",
    "Binarios Draco en public/draco/: pendientes de copiar desde three instalado",
    "Tamaños reales de bundle Vite (minificado, gzip/brotli) y modulepreload generado",
  ],
};
console.log(JSON.stringify(result, null, 2));
