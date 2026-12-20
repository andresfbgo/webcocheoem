// WCO-413 · Clasificación pura de fallos de carga del modelo 3D.
// Sin Three.js y sin DOM: model-loader.js lo usa y los tests lo ejecutan
// con node --test. Cada causa tiene mensaje distinto y salida conocida.

export const MODEL_LOAD_ERROR_KINDS = [
  "network", // fetch del GLB falló o respondió no-2xx
  "decoder", // decodificador Draco (ruta propia) no cargó o no decodificó
  "file", // el archivo llegó pero no es un GLB válido para este visor
  "aborted", // cancelación del usuario
  "webgl", // sin contexto WebGL en este navegador/dispositivo
  "chunk", // el import() dinámico del visor no llegó
  "unknown",
];

export class ModelLoadError extends Error {
  constructor(kind, message, options = {}) {
    super(message);
    this.name = "ModelLoadError";
    this.kind = MODEL_LOAD_ERROR_KINDS.includes(kind) ? kind : "unknown";
    this.phase = options.phase || null;
    this.status = options.status || null;
    if (options.cause) this.cause = options.cause;
  }
}

const DECODER_PATTERN = /draco|decoder|decodific|wasm/i;
const FILE_PATTERN = /gltf|glb|magic|unexpected|parse|invalid|unsupported|extension|webp/i;

// phase: "fetch" | "decoder" | "parse" | "viewer" | "webgl" | null
export function classifyModelLoadError(error, phase) {
  if (error instanceof ModelLoadError) return error;
  const message = error && error.message ? String(error.message) : String(error || "");
  if ((error && error.name === "AbortError") || phase === "aborted") {
    return new ModelLoadError("aborted", "Carga cancelada.", { phase, cause: error });
  }
  if (phase === "webgl") {
    return new ModelLoadError("webgl", message || "WebGL no disponible.", { phase, cause: error });
  }
  if (phase === "viewer") {
    return new ModelLoadError("chunk", message || "No se pudo descargar el visor.", { phase, cause: error });
  }
  if (phase === "decoder" || DECODER_PATTERN.test(message)) {
    return new ModelLoadError("decoder", message || "Fallo del decodificador Draco.", { phase, cause: error });
  }
  if (phase === "fetch") {
    return new ModelLoadError("network", message || "Fallo de red al descargar el modelo.", { phase, cause: error });
  }
  if (phase === "parse" || FILE_PATTERN.test(message)) {
    return new ModelLoadError("file", message || "Archivo de modelo no válido.", { phase, cause: error });
  }
  return new ModelLoadError("unknown", message || "Fallo desconocido al cargar el modelo.", { phase, cause: error });
}

// Mensaje para la UI. Siempre nombra la causa y la salida: el esquema
// provisional con pins sigue activo y el resto de la página no se toca.
export function modelLoadErrorMessage(error) {
  const classified = classifyModelLoadError(error, error && error.phase);
  switch (classified.kind) {
    case "network":
      return "No se pudo descargar el modelo (fallo de red). Se muestra el esquema provisional con pins activos; el catálogo, OBD e ITV siguen operativos.";
    case "decoder":
      return "El decodificador Draco de este sitio no cargó o no pudo decodificar el modelo. Se muestra el esquema provisional con pins activos.";
    case "file":
      return "El archivo del modelo no es válido para este visor. Se muestra el esquema provisional con pins activos.";
    case "aborted":
      return "Carga del modelo cancelada. Se muestra el esquema provisional con pins activos.";
    case "webgl":
      return "Este navegador no pudo crear el contexto WebGL del visor. El catálogo, OBD e ITV siguen operativos sin el 3D.";
    case "chunk":
      return "No se pudo descargar el visor 3D. El catálogo, OBD e ITV siguen operativos; puedes reintentarlo.";
    default:
      return "El visor 3D no pudo cargar el modelo. Se muestra el esquema provisional con pins activos.";
  }
}
