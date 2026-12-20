// Buscador OBD con semántica de coincidencia explicada (WCO-419, D-02).
//
// Cambios deliberados frente a la semilla (tests antiguos actualizados):
// - "P" y "P0" ya no devuelven medio catálogo: piden más precisión.
// - "P.0011" / "P-0011" / "P 0011" encuentran P0011 (antes: vacío).
// - "P00" y "0011" siguen encontrando, pero explicados como parciales.
// - Síntomas con puntuación parcial: 2 de 3 tokens aciertan y se explica.
// - Las negaciones ("no arranca", "sin respuesta") no se pierden: forman
//   frase con el token siguiente y ese token no cuenta como positivo suelto.
// - Entradas no-string y piezas malformadas no rompen la búsqueda.
// - Códigos de formato no genérico (fabricante/sistema) tienen mensaje
//   propio y no se interpretan: sin datos, no se inventa su significado.

import {
  NEGATION_TOKENS,
  STOPWORD_TOKENS,
  asText,
  asTextList,
  normalizeObdCode,
  normalizeText,
  tokenizeText,
} from "./normalize.js";

const SCORE = { codeExact: 1000, codePartial: 700, symptom: 400 };

function safePartView(part) {
  if (!part || typeof part !== "object" || Array.isArray(part)) return null;
  try {
    return {
      part,
      codes: asTextList(part.obd).map(normalizeObdCode).filter(Boolean),
      symptomText: normalizeText(
        [asText(part.nombre), asText(part.sistema), ...asTextList(part.sintomas)].join(" "),
      ),
      symptomWords: tokenizeText(
        [asText(part.nombre), asText(part.sistema), ...asTextList(part.sintomas)].join(" "),
      ),
    };
  } catch {
    return null;
  }
}

// Extrae códigos con separadores opcionales y devuelve también el resto
// de la consulta (síntomas) sin los códigos ya consumidos.
function parseQuery(raw) {
  const upper = asText(raw).toUpperCase();
  const exactCodes = [];
  const partialCodes = [];
  const manufacturerCodes = [];
  let rest = ` ${upper} `;

  const consume = (regex, bucket, format) => {
    rest = rest.replace(regex, (match, ...groups) => {
      const code = format(groups);
      if (code && !bucket.includes(code)) bucket.push(code);
      return " ";
    });
  };

  // Código completo con separadores: P0011, P.0011, P-0011, P 0011, U0100...
  consume(/\b([PBCU])[\s.\-]*([0-9A-F]{4})\b/g, exactCodes, ([l, d]) => l + d);
  // Código parcial con letra: P00, P001 (3-4 caracteres en total).
  consume(/\b([PBCU])([0-9]{2,3})\b/g, partialCodes, ([l, d]) => l + d);
  // Posible código de fabricante: 4 hexadecimales con alguna letra (2A87).
  // El lookahead evita consumir sufijos numéricos puros como "0011".
  consume(/\b((?=[0-9A-F]*[A-F])[0-9A-F]{4})\b/g, manufacturerCodes, ([code]) => code);
  // Sufijo numérico de 4 dígitos: 0011 -> parcial de P0011.
  consume(/\b(\d{4})\b/g, partialCodes, ([digits]) => digits);

  return { exactCodes, partialCodes, manufacturerCodes, rest: rest.toLowerCase() };
}

function parseSymptoms(rest) {
  const tokens = tokenizeText(rest);
  const units = []; // { phrase, token, negated }
  const negations = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (NEGATION_TOKENS.includes(token)) {
      const next = tokens[i + 1];
      if (next && !STOPWORD_TOKENS.includes(next)) {
        units.push({ phrase: `${token} ${next}`, token: next, negated: true });
        negations.push(`${token} ${next}`);
        i += 1;
      } else {
        negations.push(token);
      }
      continue;
    }
    if (STOPWORD_TOKENS.includes(token) || token.length < 3) continue;
    units.push({ phrase: token, token, negated: false });
  }
  return { units, negations };
}

function symptomMatch(view, units) {
  const matched = [];
  for (const unit of units) {
    if (unit.negated) {
      // Solo cuenta si la frase negada aparece tal cual; el token suelto
      // en positivo NO suma (la negación no se pierde en silencio).
      if (view.symptomText.includes(unit.phrase)) matched.push(unit);
    } else if (
      view.symptomWords.some(
        (word) =>
          word === unit.token ||
          (unit.token.length >= 3 && word.startsWith(unit.token)) ||
          (unit.token.length >= 4 && word.includes(unit.token)),
      )
    ) {
      matched.push(unit);
    }
  }
  return matched;
}

/**
 * Búsqueda detallada. Devuelve { status, message, warnings, results } con
 * results: [{ part, score, matchType, explanation, matchedCodes,
 *             matchedTokens, negations, warnings }].
 * matchType: "codigo-exacto" | "codigo-parcial" | "sintoma" | "mixto".
 * status: "ok" | "sin-resultado" | "consulta-vacia" |
 *         "consulta-demasiado-corta" | "codigo-no-generico".
 */
export function searchObdDetailed(query, parts) {
  const raw = asText(query).trim();
  const views = (Array.isArray(parts) ? parts : []).map(safePartView).filter(Boolean);

  if (!raw) {
    return { status: "consulta-vacia", message: "", warnings: [], results: [] };
  }
  const compact = normalizeObdCode(raw);
  if (compact.length <= 2) {
    return {
      status: "consulta-demasiado-corta",
      message:
        "Consulta demasiado corta: escribe el código completo (p. ej. P0011), al menos P00 para una coincidencia parcial, o describe el síntoma.",
      warnings: ["consulta de 1-2 caracteres: no se lista el catálogo"],
      results: [],
    };
  }

  const { exactCodes, partialCodes, manufacturerCodes, rest } = parseQuery(raw);
  const { units, negations } = parseSymptoms(rest);
  const warnings = negations.length
    ? [
        `Negación conservada en la búsqueda: «${negations.join("», «")}». Solo suma si la frase negada aparece en la ficha; no se ha buscado el síntoma contrario.`,
      ]
    : [];

  const results = [];
  for (const view of views) {
    const reasons = [];
    const matchedCodes = [];
    let base = 0;
    let kind = null;

    for (const code of exactCodes) {
      if (view.codes.includes(code)) {
        matchedCodes.push(code);
        base = Math.max(base, SCORE.codeExact);
        kind = "codigo-exacto";
        reasons.push(`código exacto ${code}`);
      }
    }
    for (const code of manufacturerCodes) {
      if (view.codes.includes(code)) {
        matchedCodes.push(code);
        base = Math.max(base, SCORE.codeExact);
        kind = "codigo-exacto";
        reasons.push(
          `código ${code} registrado en la ficha (formato no genérico; no se interpreta su significado sin fuente)`,
        );
      }
    }
    for (const code of partialCodes) {
      const hit = view.codes.find(
        (known) => known.startsWith(code) || known.endsWith(code),
      );
      if (hit && !matchedCodes.includes(hit)) {
        matchedCodes.push(hit);
        if (base < SCORE.codePartial) {
          base = SCORE.codePartial;
          kind = kind || "codigo-parcial";
        }
        reasons.push(`coincidencia parcial de código: «${code}» dentro de ${hit}, no es el código completo`);
      }
    }

    const matchedUnits = units.length ? symptomMatch(view, units) : [];
    const symptomRatio = units.length ? matchedUnits.length / units.length : 0;
    const symptomOk = units.length > 0 && symptomRatio >= 0.5;
    if (symptomOk) {
      const phrases = matchedUnits.map((unit) => `«${unit.phrase}»`).join(", ");
      reasons.push(
        matchedUnits.length === units.length
          ? `síntoma: coinciden ${phrases}`
          : `síntoma parcial: coinciden ${matchedUnits.length} de ${units.length} términos (${phrases})`,
      );
      if (!base) {
        base = SCORE.symptom;
        kind = "sintoma";
      } else {
        kind = "mixto";
      }
    }

    if (!base) continue;
    // Con código y síntomas en la consulta, el código manda y el síntoma
    // solo ordena; sin código, manda la proporción de síntoma.
    const score =
      base + Math.round(symptomRatio * 90) + Math.min(9, matchedCodes.length);
    results.push({
      part: view.part,
      score,
      matchType: kind,
      explanation: reasons.join("; "),
      matchedCodes,
      matchedTokens: matchedUnits.map((unit) => unit.phrase),
      negations,
      warnings,
    });
  }

  results.sort(
    (a, b) =>
      b.score - a.score ||
      asText(a.part.nombre).localeCompare(asText(b.part.nombre), "es"),
  );

  if (!results.length && manufacturerCodes.length) {
    return {
      status: "codigo-no-generico",
      message: `«${manufacturerCodes.join("», «")}» no tiene formato de código genérico P0xxx: puede ser un código específico de fabricante o de otro sistema. No consta en la semilla y no se interpreta sin fuente; prueba con el código genérico si lo tienes o describe el síntoma.`,
      warnings,
      results: [],
    };
  }
  if (!results.length && exactCodes.length && exactCodes.every((c) => !c.startsWith("P"))) {
    return {
      status: "codigo-no-generico",
      message:
        "Ese código no es de motor (P): puede pertenecer a otro sistema. No consta en la semilla actual, que solo cubre códigos P de motor, y no se interpreta sin fuente.",
      warnings,
      results: [],
    };
  }
  return {
    status: results.length ? "ok" : "sin-resultado",
    message: results.length
      ? ""
      : "Sin coincidencia en la semilla actual. Revisa el código completo (p. ej. P0011) o describe el síntoma con otras palabras.",
    warnings,
    results,
  };
}

/**
 * Compatibilidad con la semilla: devuelve solo las piezas, ya ordenadas.
 * Ojo: "P"/"P0" ahora devuelven [] (piden precisión) y "P.0011" encuentra.
 */
export function searchObdCatalog(query, parts) {
  return searchObdDetailed(query, parts).results.map((result) => result.part);
}
