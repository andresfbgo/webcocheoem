#!/usr/bin/env node
// WCO-413 · Copia el decodificador Draco desde la dependencia three ya
// instalada al propio origen (public/draco/), para que el visor no dependa
// de ningún CDN. Sin red: si three no está instalado, falla y lo dice.
//
// Uso (en la raíz del repo, tras npm ci aprobado):
//   node scripts/copy-draco-decoder.mjs
//   node scripts/copy-draco-decoder.mjs --check
// Opciones: --source <dir> --target <dir>
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

// Archivos que DRACOLoader pide en tiempo de ejecución (wasm + fallback JS).
// draco_encoder.js no se copia: el visor solo decodifica.
export const DRACO_RUNTIME_FILES = [
  "draco_decoder.js",
  "draco_decoder.wasm",
  "draco_wasm_wrapper.js",
];

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
function option(name, fallback) {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? resolve(args[index + 1]) : fallback;
}
const sourceDir = option(
  "--source",
  join(repoRoot, "node_modules", "three", "examples", "jsm", "libs", "draco", "gltf"),
);
const targetDir = option("--target", join(repoRoot, "public", "draco"));
const checkOnly = args.includes("--check");

function describe(path) {
  const bytes = readFileSync(path);
  return {
    path,
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex"),
  };
}

const missingSource = DRACO_RUNTIME_FILES.filter((file) => !existsSync(join(sourceDir, file)));
if (missingSource.length) {
  console.error(`Faltan archivos del decodificador Draco en la fuente: ${sourceDir}`);
  for (const file of missingSource) console.error(`  - ${file}`);
  console.error("Instala primero las dependencias del repo (npm ci) y reejecuta este script.");
  console.error("No se ha copiado nada y no se ha usado la red.");
  process.exit(2);
}

if (checkOnly) {
  const missingTarget = DRACO_RUNTIME_FILES.filter((file) => {
    const path = join(targetDir, file);
    return !existsSync(path) || statSync(path).size === 0;
  });
  if (missingTarget.length) {
    console.error(`public/draco incompleto en ${targetDir}: faltan ${missingTarget.join(", ")}`);
    process.exit(2);
  }
  for (const file of DRACO_RUNTIME_FILES) {
    const source = describe(join(sourceDir, file));
    const target = describe(join(targetDir, file));
    const same = source.sha256 === target.sha256;
    console.log(`${file}: ${target.bytes} B sha256=${target.sha256} ${same ? "(idéntico a three)" : "(DIFIERE de three)"}`);
    if (!same) process.exitCode = 3;
  }
  process.exit(process.exitCode || 0);
}

mkdirSync(targetDir, { recursive: true });
for (const file of DRACO_RUNTIME_FILES) {
  copyFileSync(join(sourceDir, file), join(targetDir, file));
  const copied = describe(join(targetDir, file));
  console.log(`${file}: ${copied.bytes} B sha256=${copied.sha256} -> ${copied.path}`);
}
// Licencia de Draco/three si la dependencia la trae junto al decodificador.
const licenseCandidates = [
  join(sourceDir, "..", "LICENSE"),
  join(repoRoot, "node_modules", "three", "LICENSE"),
];
const license = licenseCandidates.find((path) => existsSync(path));
if (license) {
  copyFileSync(license, join(targetDir, "LICENSE.txt"));
  console.log(`LICENSE.txt copiada desde ${license}`);
} else {
  console.log("Aviso: no se encontró LICENSE junto al decodificador; revisar antes de publicar.");
}
console.log("Decodificador Draco propio listo en public/draco/ (setDecoderPath lo sirve desde este origen).");
