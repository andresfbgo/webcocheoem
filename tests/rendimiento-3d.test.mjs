// WCO-409/WCO-413 · Tests borrador sin dependencias (node --test).
// Ejecutar desde la raíz del borrador/repo:
//   node --test tests/rendimiento-3d.test.mjs
// Al integrar, decidir con Andres si se adaptan a Vitest o se añade un
// script node --test; no se ha tocado package.json en este borrador.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  createViewerGateState,
  transitionViewerGate,
  canActivateViewer,
  canCancelViewer,
  formatViewerProgress,
} from "../src/ui/viewer-gate.js";
import {
  ModelLoadError,
  classifyModelLoadError,
  modelLoadErrorMessage,
} from "../src/core3d/model-load-errors.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (relative) => readFileSync(join(root, relative), "utf8");
const staticImports = (source) =>
  [...source.matchAll(/^\s*import\s+(?:[^"']*\s+from\s+)?["']([^"']+)["']/gm)].map((m) => m[1]);

test("WCO-409: el arranque no importa visor, Three.js, GLB ni core3d", () => {
  for (const file of ["src/main.js", "src/ui/application.js"]) {
    const imports = staticImports(read(file));
    for (const specifier of imports) {
      assert.doesNotMatch(specifier, /three|viewer\.js|\.glb|core3d|OrbitControls/, `${file} importa ${specifier}`);
    }
  }
});

test("WCO-409: application importa el visor solo con import() dinámico", () => {
  const application = read("src/ui/application.js");
  assert.match(application, /import\("\.\/viewer\.js"\)/);
  assert.match(application, /IntersectionObserver/);
  assert.match(application, /rootMargin:"600px 0px"/);
  assert.match(application, /viewerActivate/);
  assert.match(application, /AbortController/);
  // Catálogo/OBD/ITV se renderizan antes del bloque del visor.
  assert.ok(application.indexOf("renderList();renderDetail();renderBuild();") < application.indexOf('import("./viewer.js")'));
});

test("WCO-409: index no precarga visor/Three/GLB y trae puerta, progreso y cancelación", () => {
  const index = read("index.html");
  assert.doesNotMatch(index, /rel="(?:preload|modulepreload)"/);
  assert.doesNotMatch(index, /(?:href|src)="[^"]*\.glb/);
  for (const id of ["viewerGate", "viewerActivate", "viewerLoadBar", "viewerProgress", "viewerCancel", "viewerRetry"]) {
    assert.match(index, new RegExp(`id="${id}"`), `falta #${id}`);
  }
  assert.doesNotMatch(index, /Cargando carrocería visual/);
  assert.match(index, /Visor 3D en pausa/);
});

test("WCO-409: el chunk diferido concentra Three.js, GLB y core3d", () => {
  const imports = staticImports(read("src/ui/viewer.js"));
  assert.ok(imports.includes("three"));
  assert.ok(imports.some((s) => s.includes("OrbitControls")));
  assert.ok(imports.some((s) => s.endsWith(".glb?url")));
  assert.ok(imports.some((s) => s.includes("core3d/model-loader")));
  const viewer = read("src/ui/viewer.js");
  assert.match(viewer, /preloadDracoDecoder\(\)/);
  assert.match(viewer, /onProgress/);
  assert.doesNotMatch(viewer, /dracoLoader\.dispose/);
  assert.doesNotMatch(viewer, /createModelLoader/);
});

test("WCO-413: Draco propio, precarga y loader único sin CDN", () => {
  const loader = read("src/core3d/model-loader.js");
  assert.match(loader, /setDecoderPath\(resolveDracoDecoderPath/);
  assert.match(loader, /draco\//);
  assert.match(loader, /\.preload\(\)/);
  assert.match(loader, /let sharedInstance/);
  assert.doesNotMatch(loader, /https?:\/\//);
  assert.doesNotMatch(loader, /gstatic/i);
  assert.match(loader, /parseAsync/);
  assert.match(loader, /content-length/);
});

test("WCO-413: errores distinguidos red/decodificador/archivo/cancelación", () => {
  assert.equal(classifyModelLoadError(new Error("fetch failed"), "fetch").kind, "network");
  assert.equal(classifyModelLoadError(new Error("Draco decoder failed"), "parse").kind, "decoder");
  assert.equal(classifyModelLoadError(new Error("Invalid glTF magic"), "parse").kind, "file");
  const abort = new Error("aborted");
  abort.name = "AbortError";
  assert.equal(classifyModelLoadError(abort, "fetch").kind, "aborted");
  assert.equal(classifyModelLoadError(new Error("no webgl"), "webgl").kind, "webgl");
  assert.equal(classifyModelLoadError(new Error("chunk"), "viewer").kind, "chunk");
  const messages = ["network", "decoder", "file", "aborted", "webgl", "chunk"].map((kind) =>
    modelLoadErrorMessage(new ModelLoadError(kind, kind)),
  );
  assert.equal(new Set(messages).size, messages.length, "cada causa debe decir algo distinto");
  assert.match(messages[0], /esquema provisional/);
  assert.match(messages[4], /catálogo, OBD e ITV siguen operativos/);
});

test("WCO-409: máquina de estados de la puerta de carga", () => {
  let state = createViewerGateState();
  assert.equal(state.status, "idle");
  assert.ok(canActivateViewer(state));
  assert.ok(!canCancelViewer(state));
  state = transitionViewerGate(state, { type: "ACTIVATE" });
  assert.equal(state.status, "loading-viewer");
  assert.ok(canCancelViewer(state));
  state = transitionViewerGate(state, { type: "VIEWER_READY" });
  assert.equal(state.status, "loading-model");
  state = transitionViewerGate(state, {
    type: "PROGRESS",
    progress: { phase: "fetch", loaded: 1234432, total: 2468864 },
  });
  assert.equal(state.progress.ratio, 0.5);
  assert.match(formatViewerProgress(state), /50 %/);
  state = transitionViewerGate(state, { type: "CANCEL" });
  assert.equal(state.status, "provisional");
  assert.equal(state.errorKind, "aborted");
  state = transitionViewerGate(state, { type: "ACTIVATE" });
  assert.equal(state.status, "loading-model", "reintentar desde provisional no reimporta el visor");
  state = transitionViewerGate(state, { type: "MODEL_READY" });
  assert.equal(state.status, "ready");
  assert.equal(transitionViewerGate(state, { type: "CANCEL" }).status, "ready");
});

test("WCO-409: progreso sin total no inventa porcentaje", () => {
  let state = transitionViewerGate(createViewerGateState(), { type: "ACTIVATE" });
  state = transitionViewerGate(state, { type: "VIEWER_READY" });
  state = transitionViewerGate(state, {
    type: "PROGRESS",
    progress: { phase: "fetch", loaded: 500000, total: null },
  });
  assert.equal(state.progress.ratio, null);
  assert.doesNotMatch(formatViewerProgress(state), /%/);
});

test("WCO-413: script Draco sin red y fallo claro si three no está", () => {
  const script = read("scripts/copy-draco-decoder.mjs");
  assert.doesNotMatch(script, /fetch\(|https?:\/\//);
  for (const file of ["draco_decoder.js", "draco_decoder.wasm", "draco_wasm_wrapper.js"]) {
    assert.match(script, new RegExp(file.replace(".", "\\.")));
  }
  const run = spawnSync(
    process.execPath,
    [join(root, "scripts/copy-draco-decoder.mjs"), "--source", join(root, "no-existe-three"), "--target", join(root, "no-existe-target")],
    { encoding: "utf8" },
  );
  assert.equal(run.status, 2);
  assert.match(run.stderr, /npm ci/);
  assert.match(run.stderr, /No se ha copiado nada/);
});
