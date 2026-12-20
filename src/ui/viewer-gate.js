// WCO-409 · Estado puro de la puerta de carga del visor 3D.
// Sin DOM y sin dependencias: application.js lo usa para pintar la UI y los
// tests lo ejecutan con node --test. El visor (Three.js + GLB) no se importa
// hasta que el estado pasa de "idle" a "loading-viewer".

export const VIEWER_GATE_STATUSES = [
  "idle", // sin descargar Three.js ni el GLB
  "loading-viewer", // import() dinámico del chunk del visor en curso
  "loading-model", // escena creada; descargando/decodificando el GLB
  "ready", // modelo real instalado
  "provisional", // visor vivo con esquema provisional (error o cancelación del modelo)
  "error", // el visor no pudo arrancar (WebGL, chunk, init)
  "cancelled", // cancelado antes de crear la escena; no se descargó el GLB
];

export function createViewerGateState() {
  return { status: "idle", errorKind: null, progress: null };
}

function withProgress(progress) {
  if (!progress) return null;
  const loaded = Number.isFinite(progress.loaded) ? progress.loaded : null;
  const total = Number.isFinite(progress.total) && progress.total > 0 ? progress.total : null;
  return {
    phase: progress.phase || "fetch",
    loaded,
    total,
    ratio: loaded !== null && total !== null ? Math.min(1, Math.max(0, loaded / total)) : null,
  };
}

// Transiciones válidas; un evento no válido devuelve el estado sin tocar
// (p. ej. cancelar cuando ya está "ready" no hace nada).
export function transitionViewerGate(state, event) {
  const type = event && event.type;
  switch (type) {
    case "ACTIVATE":
      if (["idle", "error", "cancelled"].includes(state.status)) {
        return { status: "loading-viewer", errorKind: null, progress: null };
      }
      if (state.status === "provisional") {
        // La escena ya existe: reintentar solo recarga el modelo.
        return { status: "loading-model", errorKind: null, progress: null };
      }
      return state;
    case "VIEWER_READY":
      if (state.status === "loading-viewer") {
        return { status: "loading-model", errorKind: null, progress: null };
      }
      return state;
    case "PROGRESS":
      if (state.status === "loading-viewer" || state.status === "loading-model") {
        return { ...state, progress: withProgress(event.progress) };
      }
      return state;
    case "MODEL_READY":
      if (state.status === "loading-model") {
        return { status: "ready", errorKind: null, progress: null };
      }
      return state;
    case "MODEL_FAILED":
      if (state.status === "loading-model") {
        return { status: "provisional", errorKind: event.errorKind || "unknown", progress: null };
      }
      return state;
    case "VIEWER_FAILED":
      if (state.status === "loading-viewer") {
        return { status: "error", errorKind: event.errorKind || "unknown", progress: null };
      }
      return state;
    case "CANCEL":
      if (state.status === "loading-viewer") {
        return { status: "cancelled", errorKind: null, progress: null };
      }
      if (state.status === "loading-model") {
        return { status: "provisional", errorKind: "aborted", progress: null };
      }
      return state;
    default:
      return state;
  }
}

export function canActivateViewer(state) {
  return ["idle", "error", "cancelled", "provisional"].includes(state.status);
}

export function canCancelViewer(state) {
  return state.status === "loading-viewer" || state.status === "loading-model";
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return "—";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["kB", "MB", "GB"];
  let value = bytes / 1024;
  let unit = units[0];
  for (let i = 1; i < units.length && value >= 1024; i += 1) {
    value /= 1024;
    unit = units[i];
  }
  return `${value.toLocaleString("es-ES", { maximumFractionDigits: 2 })} ${unit}`;
}

// Texto de progreso real: porcentaje solo si el servidor declaró el total;
// si no, bytes descargados sin inventar un porcentaje.
export function formatViewerProgress(state) {
  if (state.status === "loading-viewer") return "Cargando el visor 3D (Three.js)…";
  if (state.status !== "loading-model") return "";
  const progress = state.progress;
  if (!progress) return "Preparando la descarga del modelo…";
  if (progress.phase === "parse") return "Decodificando el modelo (Draco)…";
  if (progress.ratio !== null) {
    const pct = Math.round(progress.ratio * 100);
    return `Descargando el modelo… ${pct} % (${formatBytes(progress.loaded)} de ${formatBytes(progress.total)})`;
  }
  if (progress.loaded !== null) {
    return `Descargando el modelo… ${formatBytes(progress.loaded)}`;
  }
  return "Descargando el modelo…";
}
