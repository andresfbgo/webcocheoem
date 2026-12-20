// WCO-419 (D-02). Ejecutable con: node --test tests/search/obd-search.test.js
// Sustituye al test semilla que consagraba "P00" sin explicación y
// "P.0011" -> [] : ahora P00 es parcial explicado y P.0011 encuentra P0011.
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { normalizeObdText } from "../../src/search/normalize.js";
import { searchObdCatalog, searchObdDetailed } from "../../src/search/obd-search.js";

const PARTS = [
  { id: "vanos", nombre: "Actuador VANOS de admisión", sistema: "Motor", obd: ["P0011", "P0012"], sintomas: ["ralenti inestable", "tirones en frio", "falta de bajos"] },
  { id: "filtro", nombre: "Filtro de aire", sistema: "Admisión", obd: ["P0171"], sintomas: ["mezcla pobre", "consumo alto"] },
  { id: "caja", nombre: "Caja del filtro de aire", sistema: "Admisión", obd: ["P0171", "P0101"], sintomas: ["mezcla pobre", "silbido de admision"] },
  { id: "valvetronic", nombre: "Servomotor Valvetronic", sistema: "Motor", obd: ["P1017", "P1030"], sintomas: ["sin respuesta al acelerador", "perdida de potencia"] },
  { id: "arranque", nombre: "Pieza de arranque (fixture)", sistema: "Motor", obd: [], sintomas: ["arranca y se para"] },
  { id: "noarranca", nombre: "Pieza no arranca (fixture)", sistema: "Motor", obd: [], sintomas: ["no arranca"] },
];

const ids = (query, parts = PARTS) => searchObdCatalog(query, parts).map((p) => p.id);

describe("obd-search WCO-419", () => {
  it("normalización NFD y acentos, tolerante a no-string", () => {
    assert.equal(normalizeObdText("VANÓS"), "vanos");
    assert.equal(normalizeObdText(null), "");
    assert.equal(normalizeObdText(undefined), "");
    assert.equal(normalizeObdText(42), "42");
    assert.deepEqual(ids("tirones en frío"), ["vanos"]);
    assert.deepEqual(ids("TIRONES EN FRIO"), ["vanos"]);
  });

  it("P y P0 piden más precisión en vez de listar el catálogo", () => {
    for (const query of ["P", "P0", "p", "x"]) {
      const outcome = searchObdDetailed(query, PARTS);
      assert.equal(outcome.status, "consulta-demasiado-corta", query);
      assert.deepEqual(outcome.results, [], query);
      assert.match(outcome.message, /demasiado corta/);
    }
  });

  it("separadores en código: P.0011, P-0011 y P 0011 encuentran P0011 exacto", () => {
    for (const query of ["P0011", "P.0011", "P-0011", "P 0011", "p.0011"]) {
      const outcome = searchObdDetailed(query, PARTS);
      assert.deepEqual(ids(query), ["vanos"], query);
      assert.equal(outcome.results[0].matchType, "codigo-exacto", query);
      assert.match(outcome.results[0].explanation, /código exacto P0011/);
    }
  });

  it("P00 y 0011 son parciales explicados, no exactos", () => {
    for (const query of ["P00", "0011"]) {
      const outcome = searchObdDetailed(query, PARTS);
      assert.deepEqual(ids(query), ["vanos"], query);
      assert.equal(outcome.results[0].matchType, "codigo-parcial", query);
      assert.match(outcome.results[0].explanation, /parcial/);
    }
  });

  it("cada resultado dice por qué coincide (síntoma y mixto)", () => {
    const symptom = searchObdDetailed("mezcla pobre", PARTS);
    assert.deepEqual(symptom.results.map((r) => r.part.id).sort(), ["caja", "filtro"]);
    assert.ok(symptom.results.every((r) => r.matchType === "sintoma" && /síntoma/.test(r.explanation)));
    const mixed = searchObdDetailed("P0011 tirones", PARTS);
    assert.equal(mixed.results[0].part.id, "vanos");
    assert.equal(mixed.results[0].matchType, "mixto");
    assert.match(mixed.results[0].explanation, /código exacto/);
    assert.match(mixed.results[0].explanation, /síntoma/);
  });

  it("puntuación parcial de síntomas: 2 de 3 tokens basta y se explica", () => {
    const outcome = searchObdDetailed("tirones en frío al arrancar", PARTS);
    assert.deepEqual(outcome.results.map((r) => r.part.id), ["vanos"]);
    assert.match(outcome.results[0].explanation, /2 de 3/);
  });

  it("la negación no se pierde: «no arranca» no devuelve «arranca y se para»", () => {
    const outcome = searchObdDetailed("no arranca", PARTS);
    assert.deepEqual(outcome.results.map((r) => r.part.id), ["noarranca"]);
    assert.match(outcome.warnings.join(" "), /Negación conservada/);
    assert.deepEqual(ids("sin respuesta"), ["valvetronic"]);
  });

  it("código de fabricante / no genérico: mensaje propio sin inventar significado", () => {
    const outcome = searchObdDetailed("2A87", PARTS);
    assert.equal(outcome.status, "codigo-no-generico");
    assert.deepEqual(outcome.results, []);
    assert.match(outcome.message, /fabricante/);
    assert.match(outcome.message, /no se interpreta/);
    const other = searchObdDetailed("U0100", PARTS);
    assert.equal(other.status, "codigo-no-generico");
  });

  it("entradas no-string y piezas malformadas no rompen", () => {
    for (const query of [null, undefined, {}, [], Number.NaN]) {
      assert.doesNotThrow(() => searchObdDetailed(query, PARTS));
      assert.deepEqual(searchObdCatalog(query, PARTS), []);
    }
    const dirty = [null, "x", 42, { id: "roto" }, { id: "roto2", obd: "P0011", sintomas: null }, ...PARTS];
    assert.doesNotThrow(() => searchObdDetailed("P0011", dirty));
    assert.ok(ids("P0011", dirty).includes("vanos"));
    assert.deepEqual(searchObdCatalog("P0011", null), []);
    assert.deepEqual(ids(""), []);
    assert.deepEqual(ids("   "), []);
    assert.deepEqual(ids("síntoma inexistente"), []);
  });
});
