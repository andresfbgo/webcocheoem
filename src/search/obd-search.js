import { normalizeObdText } from "./normalize.js";

export function searchObdCatalog(query, parts) {
  const raw = query.trim();
  if (!raw) return [];

  const normalizedQuery = normalizeObdText(raw);
  const tokens = normalizedQuery.split(/\s+/).filter((token) => token.length >= 3);

  return parts.filter((part) => {
    const codeHit = part.obd.some((code) => {
      const normalizedCode = normalizeObdText(code);
      return normalizedCode === normalizedQuery
        || normalizedCode.indexOf(normalizedQuery) >= 0
        || (normalizedQuery.length >= 4 && normalizedQuery.indexOf(normalizedCode) >= 0);
    });
    if (codeHit) return true;

    const symptoms = normalizeObdText(part.nombre + " " + part.sistema + " " + part.sintomas.join(" "));
    if (normalizedQuery.length >= 3 && symptoms.indexOf(normalizedQuery) >= 0) return true;
    return tokens.length > 0 && tokens.every((token) => symptoms.indexOf(token) >= 0);
  });
}
