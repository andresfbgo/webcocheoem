// Normalización compartida de los buscadores (WCO-418 / WCO-419).
// Módulo puro: sin DOM, sin datos OEM/ITV y sin sinónimos codificados.
// Toda entrada no-string se degrada a texto vacío en vez de lanzar (D-02).

export const NEGATION_TOKENS = ["no", "sin", "nunca", "jamas", "tampoco"];

export const STOPWORD_TOKENS = [
  "a", "al", "con", "de", "del", "el", "en", "la", "las", "le", "lo",
  "los", "me", "o", "para", "por", "que", "se", "un", "una", "y",
];

/** Convierte valores seguros a texto; null/undefined/objetos -> "". */
export function asText(value) {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  if (typeof value === "boolean") return String(value);
  return "";
}

/** Minúsculas y sin acentos (NFD). Entrada no-string -> "". */
export function normalizeText(value) {
  return asText(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

/** Nombre histórico del módulo semilla; ahora tolera entradas no-string. */
export function normalizeObdText(value) {
  return normalizeText(value);
}

/** Tokens alfanuméricos normalizados. */
export function tokenizeText(value, options = {}) {
  const minLength = Number.isInteger(options.minLength) ? options.minLength : 1;
  return normalizeText(value)
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= minLength);
}

/**
 * Referencias BMW completas (11 dígitos) presentes en un campo `oem`.
 * Acepta campos compuestos de la semilla, p. ej. "13717536594 · alt. 13717543163",
 * y formatos con espacios/guiones "11 36 7 560 462" / "1136-7560-462".
 * No inventa referencias: solo extrae secuencias de 11 dígitos ya presentes.
 */
export function extractReferences(value) {
  const text = asText(value);
  const found = [];
  const push = (digits) => {
    if (digits.length === 11 && !found.includes(digits)) found.push(digits);
  };
  for (const match of text.matchAll(/\d{11}/g)) push(match[0]);
  // Grupos de dígitos separados por espacio, guión, punto o barra.
  for (const match of text.matchAll(/\d[\d\s.\-/]*\d/g)) {
    push(match[0].replace(/\D/g, ""));
  }
  return found;
}

/**
 * Si la consulta es solo dígitos y separadores, devuelve los dígitos.
 * En caso contrario devuelve null (no es una consulta de referencia pura).
 */
export function referenceQueryDigits(value) {
  const text = asText(value).trim();
  if (!text || !/^[\d\s.\-/]+$/.test(text)) return null;
  const digits = text.replace(/\D/g, "");
  return digits.length > 0 ? digits : null;
}

/** Código OBD sin separadores: "P.0011" / "P-0011" / "P 0011" -> "P0011". */
export function normalizeObdCode(value) {
  return asText(value).toUpperCase().replace(/[^A-Z0-9]/g, "");
}

/** Lista segura de strings a partir de array, string suelto o basura. */
export function asTextList(value) {
  if (Array.isArray(value)) return value.map(asText).filter(Boolean);
  const single = asText(value).trim();
  return single ? [single] : [];
}
