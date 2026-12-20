// WCO-413 · BORRADOR para zona protegida src/core3d/ (no aplicado al repo).
// Decodificador Draco servido desde el propio origen (public/draco/),
// precargado al activar el visor, un único loader reutilizable, progreso
// real de descarga con cancelación y errores distinguidos por causa.
//
// PENDIENTE antes de integrar: copiar los binarios del decodificador desde
// la dependencia three instalada a public/draco/ con
// scripts/copy-draco-decoder.mjs (ver DRACO_PENDIENTE.md del borrador).
// Sin esos archivos la carga fallará como error "decoder", nunca en silencio
// ni tirando de un CDN externo.
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { ModelLoadError, classifyModelLoadError } from "./model-load-errors.js";

export { ModelLoadError, classifyModelLoadError, modelLoadErrorMessage } from "./model-load-errors.js";

// Ruta del decodificador en el propio origen. Con base "./" de Vite se
// resuelve contra la URL de la página; con base absoluta, contra el origen.
// Nunca una URL externa: sin red de terceros el GLB carga igual.
export function resolveDracoDecoderPath(options = {}) {
  const baseUrl = options.baseUrl ?? import.meta.env?.BASE_URL ?? "./";
  const base = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  const relative = `${base}draco/`;
  if (options.href) return new URL(relative, options.href).href;
  if (typeof window !== "undefined" && window.location) {
    return new URL(relative, window.location.href).href;
  }
  return relative;
}

let sharedInstance = null;

// Un único GLTFLoader + DRACOLoader para toda la sesión: la segunda carga
// (archivo del usuario, reintento, reset y recarga) no redescarga el
// decodificador ni rearranca su worker. No llamar a dispose() tras cada
// carga; disposeSharedModelLoader() es solo para teardown/tests.
export function getSharedModelLoader(options = {}) {
  if (!sharedInstance) {
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(resolveDracoDecoderPath(options));
    const loader = new GLTFLoader();
    loader.setDRACOLoader(dracoLoader);
    sharedInstance = { loader, dracoLoader };
  }
  return sharedInstance;
}

// Compatibilidad con la API anterior de la semilla. Cambio de semántica
// deliberado (B-03): devuelve la instancia compartida, no una nueva por
// carga; el llamador ya no debe disponer el dracoLoader al terminar.
export function createModelLoader(options = {}) {
  return getSharedModelLoader(options);
}

export function disposeSharedModelLoader() {
  if (sharedInstance) {
    sharedInstance.dracoLoader.dispose();
    sharedInstance = null;
  }
}

// Arranca el worker y la descarga del decodificador propio en cuanto se
// activa el visor, en paralelo a la descarga del GLB. DRACOLoader.preload()
// no devuelve promesa: un fallo de ruta se manifiesta al decodificar y se
// clasifica como "decoder" en loadModel.
export function preloadDracoDecoder(options = {}) {
  const { dracoLoader } = getSharedModelLoader(options);
  dracoLoader.preload();
  return dracoLoader;
}

async function fetchArrayBufferWithProgress(url, { signal, onProgress }) {
  let response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    throw classifyModelLoadError(error, signal && signal.aborted ? "aborted" : "fetch");
  }
  if (!response.ok) {
    throw new ModelLoadError("network", `Descarga del modelo rechazada (HTTP ${response.status}).`, {
      phase: "fetch",
      status: response.status,
    });
  }
  const totalHeader = Number(response.headers.get("content-length"));
  const total = Number.isFinite(totalHeader) && totalHeader > 0 ? totalHeader : null;
  if (!response.body || typeof response.body.getReader !== "function") {
    const buffer = await response.arrayBuffer();
    if (onProgress) onProgress({ phase: "fetch", loaded: buffer.byteLength, total: total ?? buffer.byteLength });
    return buffer;
  }
  const reader = response.body.getReader();
  const chunks = [];
  let loaded = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      if (onProgress) onProgress({ phase: "fetch", loaded, total });
    }
  } catch (error) {
    throw classifyModelLoadError(error, signal && signal.aborted ? "aborted" : "fetch");
  }
  const buffer = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    buffer.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return buffer.buffer;
}

function resourcePathFor(source) {
  if (typeof source !== "string") return "";
  const clean = source.split(/[?#]/)[0];
  const slash = clean.lastIndexOf("/");
  return slash >= 0 ? clean.slice(0, slash + 1) : "";
}

// Carga un modelo con progreso real y cancelación.
// source: URL (string, mismo origen para el GLB incluido), Blob/File del
// usuario o ArrayBuffer. options: { signal, onProgress, decoderOptions }.
// onProgress recibe { phase: "fetch"|"parse", loaded, total }.
// Rechaza con ModelLoadError: kind network|decoder|file|aborted|unknown.
export async function loadModel(source, options = {}) {
  const { signal, onProgress } = options;
  if (signal && signal.aborted) {
    throw new ModelLoadError("aborted", "Carga cancelada antes de empezar.", { phase: "aborted" });
  }
  // Precarga del decodificador propio en paralelo a la descarga del GLB.
  preloadDracoDecoder(options.decoderOptions);
  const { loader } = getSharedModelLoader(options.decoderOptions);

  let buffer;
  if (typeof source === "string") {
    buffer = await fetchArrayBufferWithProgress(source, { signal, onProgress });
  } else if (source instanceof ArrayBuffer) {
    buffer = source;
  } else if (source && typeof source.arrayBuffer === "function") {
    try {
      buffer = await source.arrayBuffer();
    } catch (error) {
      throw classifyModelLoadError(error, signal && signal.aborted ? "aborted" : "parse");
    }
    if (onProgress) onProgress({ phase: "fetch", loaded: buffer.byteLength, total: buffer.byteLength });
  } else {
    throw new ModelLoadError("file", "Fuente de modelo no reconocida.", { phase: "parse" });
  }

  if (signal && signal.aborted) {
    throw new ModelLoadError("aborted", "Carga cancelada antes de decodificar.", { phase: "aborted" });
  }
  if (onProgress) onProgress({ phase: "parse", loaded: buffer.byteLength, total: buffer.byteLength });
  try {
    // La decodificación Draco ocurre dentro de parseAsync; si el
    // decodificador propio falta o falla, el error se clasifica "decoder".
    // Nota: parseAsync no acepta AbortSignal; cancelar durante la
    // decodificación descarta el resultado al volver (lo hace el visor
    // comprobando su token de carga), no interrumpe el worker.
    return await loader.parseAsync(buffer, resourcePathFor(source));
  } catch (error) {
    throw classifyModelLoadError(error, "parse");
  }
}
