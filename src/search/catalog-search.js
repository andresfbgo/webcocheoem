// Buscador de catálogo puro con índice precalculado (WCO-418, hallazgo D-01).
//
// - Acepta referencias BMW con espacios/guiones: "11 36 7 560 462",
//   "1136-7560-462" encuentran la referencia 11367560462 si está en los datos.
// - Una referencia parcial (p. ej. 10 dígitos) encuentra coincidencias pero
//   avisa de que está incompleta: nunca se presenta como exacta.
// - Distingue "sin resultado" de "pendiente de auditar": si la referencia
//   buscada existe en una ficha sin fuente de referencia, el resultado lo
//   explica y la referencia se enmascara (displayReference), no se confirma.
// - Ranking: referencia exacta > código OBD exacto > referencia parcial >
//   código parcial > nombre > sistema/ubicación > síntoma.
// - Sinónimos solo desde datos/opciones (options.synonyms), nunca en código.
// - Piezas malformadas se saltan; entradas no-string no rompen la búsqueda.

import { formatOem, oemReferences } from "../data/oem.js";
import {
  asText,
  asTextList,
  extractReferences,
  normalizeObdCode,
  normalizeText,
  referenceQueryDigits,
  tokenizeText,
} from "./normalize.js";

const SCORE = {
  referenceExact: 1000,
  codeExact: 900,
  referencePartial: 800,
  codePartial: 700,
  name: 600,
  systemLocation: 500,
  symptom: 400,
};

function hasSourcedReferenceDefault(part) {
  const sources = Array.isArray(part?.sources) ? part.sources : [];
  return sources.some(
    (source) => Array.isArray(source?.supports) && source.supports.includes("reference"),
  );
}

function normalizeSynonyms(raw) {
  const map = new Map();
  if (!raw || typeof raw !== "object") return map;
  for (const [key, values] of Object.entries(raw)) {
    const token = normalizeText(key).trim();
    if (!token) continue;
    const alternatives = asTextList(values)
      .flatMap((value) => tokenizeText(value))
      .filter((value) => value && value !== token);
    if (alternatives.length) map.set(token, [...new Set(alternatives)]);
  }
  return map;
}

function buildEntry(part, order, hasSourcedReference) {
  const references = oemReferences(part).map((e) => e.reference);
  const sourced = hasSourcedReference(part);
  const codes = asTextList(part.obd).map(normalizeObdCode).filter(Boolean);
  return {
    part,
    order,
    id: asText(part.id),
    system: asText(part.sistema),
    references,
    codes,
    hasSourcedReference: sourced,
    displayReference:
      sourced && references.length ? formatOem(part) : "referencia pendiente de auditar",
    referenceStatus: !references.length
      ? "sin-referencia"
      : sourced
        ? "con-fuente"
        : "pendiente-de-auditar",
    fields: {
      name: tokenizeText(part.nombre),
      systemLocation: [
        ...tokenizeText(part.sistema),
        ...tokenizeText(part.ubicacion),
      ],
      symptom: asTextList(part.sintomas).flatMap((s) => tokenizeText(s)),
    },
  };
}

/**
 * Índice precalculado: construir una vez por catálogo y reutilizar en cada
 * tecla. options: { synonyms, hasSourcedReference }.
 */
export function buildCatalogIndex(parts, options = {}) {
  const hasSourcedReference =
    typeof options.hasSourcedReference === "function"
      ? options.hasSourcedReference
      : hasSourcedReferenceDefault;
  const entries = [];
  const byReference = new Map();
  const byCode = new Map();
  const list = Array.isArray(parts) ? parts : [];
  list.forEach((part, order) => {
    if (!part || typeof part !== "object" || Array.isArray(part)) return;
    let entry;
    try {
      entry = buildEntry(part, order, hasSourcedReference);
    } catch {
      return; // una pieza malformada no rompe el índice entero
    }
    entries.push(entry);
    for (const reference of entry.references) {
      if (!byReference.has(reference)) byReference.set(reference, []);
      byReference.get(reference).push(entry);
    }
    for (const code of entry.codes) {
      if (!byCode.has(code)) byCode.set(code, []);
      byCode.get(code).push(entry);
    }
  });
  return {
    entries,
    byReference,
    byCode,
    synonyms: normalizeSynonyms(options.synonyms),
    size: entries.length,
  };
}

// Calidad de coincidencia de un token contra las palabras de un campo.
// Tokens cortos (2-3) solo casan palabra exacta o prefijo, para que "v8" o
// "e87" no generen falsos positivos por subcadena dentro de otras palabras.
function tokenQuality(token, words) {
  let best = 0;
  for (const word of words) {
    if (word === token) return 3;
    if (token.length >= 3 && word.startsWith(token)) best = Math.max(best, 2);
    else if (token.length >= 4 && word.includes(token)) best = Math.max(best, 1);
  }
  return best;
}

function makeResult(entry, score, matchType, reasons, warnings = []) {
  return {
    part: entry.part,
    score,
    matchType,
    reasons,
    explanation: reasons.join("; "),
    referenceStatus: entry.referenceStatus,
    displayReference: entry.displayReference,
    warnings,
  };
}

function sortResults(results) {
  return results.sort(
    (a, b) =>
      b.score - a.score ||
      asText(a.part.nombre).localeCompare(asText(b.part.nombre), "es") ||
      0,
  );
}

function partialReferenceWarning(digits) {
  if (digits.length === 10) {
    return "Referencia incompleta: has escrito 10 dígitos y una referencia BMW completa tiene 11. La coincidencia es parcial, no exacta: no compres solo con esto.";
  }
  if (digits.length < 11) {
    return `Referencia parcial: has escrito ${digits.length} dígitos y una referencia BMW completa tiene 11. La coincidencia no es exacta.`;
  }
  return `Has escrito ${digits.length} dígitos, más que los 11 de una referencia BMW completa. Revisa la referencia.`;
}

function searchByReference(index, digits, systemFilter) {
  const warnings = digits.length !== 11 ? [partialReferenceWarning(digits)] : [];
  const inSystem = (entry) => !systemFilter || entry.system === systemFilter;
  let results = [];

  if (digits.length === 11) {
    results = (index.byReference.get(digits) || [])
      .filter(inSystem)
      .map((entry) =>
        entry.hasSourcedReference
          ? makeResult(entry, SCORE.referenceExact, "referencia-exacta", [
              "referencia exacta con fuente",
            ])
          : makeResult(
              entry,
              SCORE.referenceExact,
              "referencia-exacta",
              [
                "la referencia buscada consta en una ficha pendiente de auditar: no está confirmada con fuente y no se muestra como verificada",
              ],
              ["pendiente de auditar"],
            ),
      );
  } else if (digits.length >= 6 && digits.length < 11) {
    results = index.entries
      .filter(inSystem)
      .filter((entry) =>
        entry.references.some((ref) => ref.startsWith(digits) || ref.includes(digits)),
      )
      .map((entry) =>
        makeResult(
          entry,
          SCORE.referencePartial,
          "referencia-parcial",
          ["coincidencia parcial de referencia (incompleta)"],
          warnings,
        ),
      );
  }

  sortResults(results);
  const onlyPending =
    results.length > 0 && results.every((r) => r.referenceStatus === "pendiente-de-auditar");
  return {
    status: !results.length
      ? "sin-resultado"
      : onlyPending
        ? "pendiente-de-auditar"
        : "ok",
    message: !results.length
      ? "Sin resultado: ninguna ficha del catálogo, ni siquiera pendiente de auditar, coincide con esa referencia."
      : onlyPending
        ? "Esa referencia consta en una ficha pendiente de auditar: existe en la semilla pero sin fuente que la confirme. No la des por verificada."
        : warnings.join(" "),
    warnings,
    results,
    queryInfo: { kind: "referencia", digits, isPartialReference: digits.length !== 11 },
  };
}

/**
 * Busca en el índice (o en un array de piezas, construyendo el índice al
 * vuelo solo para comodidad en tests; en UI pasar siempre el índice).
 * options: { system, synonyms, limit, hasSourcedReference }.
 * Devuelve { status, message, warnings, results, queryInfo }.
 * status: "ok" | "sin-resultado" | "pendiente-de-auditar" |
 *         "consulta-vacia" | "consulta-demasiado-corta" | "indice-invalido".
 */
export function searchCatalog(indexOrParts, query, options = {}) {
  const index = Array.isArray(indexOrParts)
    ? buildCatalogIndex(indexOrParts, options)
    : indexOrParts;
  if (!index || !Array.isArray(index.entries) || !(index.byReference instanceof Map)) {
    return {
      status: "indice-invalido",
      message: "Índice de catálogo no disponible.",
      warnings: [],
      results: [],
      queryInfo: { kind: "invalida" },
    };
  }
  const systemFilter = asText(options.system).trim();
  const inSystem = (entry) =>
    !systemFilter || systemFilter === "Todos" || entry.system === systemFilter;
  const raw = asText(query).trim();
  const limit = Number.isInteger(options.limit) && options.limit > 0 ? options.limit : null;
  const finish = (payload) => {
    if (limit) payload.results = payload.results.slice(0, limit);
    return payload;
  };

  if (!raw) {
    const results = index.entries
      .filter(inSystem)
      .map((entry) => makeResult(entry, 0, "catalogo", ["catálogo completo"]));
    return finish({
      status: "consulta-vacia",
      message: "",
      warnings: [],
      results,
      queryInfo: { kind: "vacia" },
    });
  }

  // Referencia pura (dígitos con espacios/guiones/puntos/barras).
  const digits = referenceQueryDigits(raw);
  if (digits && digits.length >= 6) {
    return finish(searchByReference(index, digits, systemFilter === "Todos" ? "" : systemFilter));
  }

  const normalized = normalizeText(raw);
  const tokens = tokenizeText(raw).filter((token) => token.length >= 2);
  if (!tokens.length || normalized.replace(/[^a-z0-9]/g, "").length < 2) {
    return finish({
      status: "consulta-demasiado-corta",
      message: "Consulta demasiado corta: escribe al menos 2 caracteres, una referencia, un código OBD o un síntoma.",
      warnings: [],
      results: [],
      queryInfo: { kind: "corta" },
    });
  }

  const synonyms = options.synonyms
    ? normalizeSynonyms(options.synonyms)
    : index.synonyms || new Map();

  // Códigos OBD y referencias completas embebidos en una consulta mixta.
  const codeTokens = tokens
    .map((token) => normalizeObdCode(token))
    .filter((token) => /^[PBCU][0-9A-F]{2,4}$/.test(token));
  const embeddedReferences = extractReferences(raw);
  const textTokens = tokens.filter(
    (token) =>
      !/^[pbcu][0-9a-f]{2,4}$/.test(token) &&
      !embeddedReferences.some((ref) => ref.includes(token) && token.length >= 6),
  );

  const results = [];
  for (const entry of index.entries) {
    if (!inSystem(entry)) continue;
    const reasons = [];
    let base = 0;
    let matchType = null;
    const raise = (score, type, reason) => {
      reasons.push(reason);
      if (score > base) {
        base = score;
        matchType = type;
      }
    };

    for (const reference of embeddedReferences) {
      if (entry.references.includes(reference)) {
        raise(
          SCORE.referenceExact,
          "referencia-exacta",
          entry.hasSourcedReference
            ? "referencia exacta con fuente"
            : "referencia en ficha pendiente de auditar (sin confirmar)",
        );
      }
    }
    for (const code of codeTokens) {
      if (entry.codes.includes(code)) {
        raise(SCORE.codeExact, "codigo-exacto", `código OBD exacto ${code}`);
      } else if (
        code.length >= 3 &&
        entry.codes.some((known) => known.startsWith(code))
      ) {
        raise(SCORE.codePartial, "codigo-parcial", `código OBD parcial ${code}`);
      }
    }
    // Token de 4 dígitos: posible sufijo de código (p. ej. "0011" -> P0011).
    for (const token of tokens) {
      if (/^\d{4}$/.test(token) && entry.codes.some((code) => code.endsWith(token))) {
        raise(SCORE.codePartial, "codigo-parcial", `sufijo de código OBD ${token} (parcial)`);
      }
    }

    let matchedTextTokens = 0;
    let textBonus = 0;
    let nameLeadBonus = 0;
    for (const token of textTokens) {
      const alternatives = [token, ...(synonyms.get(token) || [])];
      let bestField = null;
      let bestQuality = 0;
      let bestAlternative = token;
      for (const alternative of alternatives) {
        const checks = [
          ["name", SCORE.name, "nombre"],
          ["systemLocation", SCORE.systemLocation, "sistema/ubicación"],
          ["symptom", SCORE.symptom, "síntoma"],
        ];
        for (const [field, fieldScore, label] of checks) {
          const quality = tokenQuality(alternative, entry.fields[field]);
          if (quality > bestQuality || (quality === bestQuality && quality > 0 && fieldScore > (bestField?.score || 0))) {
            bestQuality = quality;
            bestField = { field, score: fieldScore, label };
            bestAlternative = alternative;
          }
        }
      }
      if (bestQuality > 0 && bestField) {
        matchedTextTokens += 1;
        textBonus += bestQuality;
        // "Filtro de aire" antes que "Caja del filtro" para "filtro".
        if (bestField.field === "name" && entry.fields.name[0] === bestAlternative) {
          nameLeadBonus = 10;
        }
        const viaSynonym = bestAlternative !== token;
        raise(
          bestField.score,
          bestField.field === "name"
            ? "nombre"
            : bestField.field === "symptom"
              ? "sintoma"
              : "sistema-ubicacion",
          viaSynonym
            ? `«${token}» coincide por sinónimo de datos «${bestAlternative}» en ${bestField.label}`
            : `«${token}» en ${bestField.label}`,
        );
      }
    }

    const hasAnchor = base >= SCORE.codePartial;
    const allTextMatched = textTokens.length === 0 || matchedTextTokens === textTokens.length;
    if (!base) continue;
    if (!hasAnchor && !allTextMatched) continue;
    const score = base + Math.min(49, textBonus * 5 + matchedTextTokens + nameLeadBonus);
    results.push(makeResult(entry, score, matchType, reasons));
  }

  sortResults(results);
  return finish({
    status: results.length ? "ok" : "sin-resultado",
    message: results.length
      ? ""
      : "Sin resultado: ninguna ficha coincide con ese criterio. Prueba con una referencia completa, un código OBD o un síntoma.",
    warnings: [],
    results,
    queryInfo: { kind: "texto", tokens },
  });
}
