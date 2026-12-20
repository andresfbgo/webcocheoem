// Escapado sistemático y URLs seguras para la UI (WCO-424, hallazgo E-01).
// Listo para importar desde src/ui/application.js sustituyendo su escapeHtml
// local. Regla: todo dato interpolado en innerHTML pasa por escapeHtml y
// todo href externo pasa por safeHttpsUrl / externalLinkMarkup.

const HTML_ESCAPES = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
  "`": "&#96;",
};

/** Escapa texto para HTML y para atributos entre comillas. No-string -> "". */
export function escapeHtml(value) {
  if (typeof value === "number" && Number.isFinite(value)) value = String(value);
  if (typeof value !== "string") return "";
  return value.replace(/[&<>"'`]/g, (char) => HTML_ESCAPES[char]);
}

/** Alias explícito para atributos (mismo escapado, incluidas comillas). */
export function escapeAttribute(value) {
  return escapeHtml(value);
}

/**
 * Devuelve la URL normalizada solo si es https absoluta y limpia.
 * Rechaza http:, javascript:, data:, relativas, con credenciales, espacios,
 * controles o comillas que puedan romper el atributo href. Si no, null.
 */
export function safeHttpsUrl(value) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || /[\s<>"'`\\\u0000-\u001f\u007f]/.test(trimmed)) return null;
  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  if (!url.hostname) return null;
  if (url.username || url.password) return null;
  return url.href;
}

/**
 * Enlace externo seguro o, si la URL no es https válida, la etiqueta como
 * texto escapado (sin <a>). Siempre rel="noopener noreferrer".
 * options.className solo admite [a-zA-Z0-9 _-] para no inyectar atributos.
 */
export function externalLinkMarkup(url, label, options = {}) {
  const safeUrl = safeHttpsUrl(url);
  const safeLabel = escapeHtml(label);
  if (!safeUrl) return safeLabel;
  const className =
    typeof options.className === "string" && /^[a-zA-Z0-9 _-]+$/.test(options.className)
      ? ` class="${escapeAttribute(options.className)}"`
      : "";
  return `<a${className} href="${escapeAttribute(safeUrl)}" target="_blank" rel="noopener noreferrer">${safeLabel}</a>`;
}
