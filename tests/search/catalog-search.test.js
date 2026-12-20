// WCO-418 (D-01). Ejecutable con: node --test tests/search/catalog-search.test.js
// Fixtures mínimas tomadas de la semilla 072ccba (data/e87-n46b20b.json).
import assert from "node:assert/strict";
import { describe, it } from "vitest";
import { buildCatalogIndex, searchCatalog } from "../../src/search/catalog-search.js";

const PARTS = [
  {
    id: "vanos",
    nombre: "Actuador VANOS de admisión",
    oem: "11367560462",
    sistema: "Motor",
    ubicacion: "Frente de la culata",
    obd: ["P0011", "P0012"],
    sintomas: ["ralenti inestable", "tirones en frio", "falta de bajos"],
    sources: [{ label: "fuente", url: "https://example.com", supports: ["reference"] }],
  },
  {
    id: "tapa",
    nombre: "Tapa de balancines",
    oem: "11127555212",
    sistema: "Motor",
    ubicacion: "Sobre la culata",
    obd: ["P0171"],
    sintomas: ["fuga de aceite"],
    // sin sources: referencia pendiente de auditar
  },
  {
    id: "filtro",
    nombre: "Filtro de aire (cartucho)",
    oem: "13717532754",
    sistema: "Admisión",
    ubicacion: "Caja del filtro",
    obd: ["P0171"],
    sintomas: ["mezcla pobre"],
    sources: [{ label: "fuente", url: "https://example.com", supports: ["reference"] }],
  },
];

const index = buildCatalogIndex(PARTS);
const ids = (outcome) => outcome.results.map((r) => r.part.id);

describe("catalog-search WCO-418", () => {
  it("acepta referencia BMW con espacios y con guiones", () => {
    for (const query of ["11 36 7 560 462", "1136-7560-462", "11367560462"]) {
      const outcome = searchCatalog(index, query);
      assert.equal(outcome.status, "ok", query);
      assert.deepEqual(ids(outcome), ["vanos"], query);
      assert.equal(outcome.results[0].matchType, "referencia-exacta");
      assert.equal(outcome.results[0].referenceStatus, "con-fuente");
    }
  });

  it("10 dígitos avisa de referencia incompleta y no la da por exacta", () => {
    const outcome = searchCatalog(index, "1136756046");
    assert.deepEqual(ids(outcome), ["vanos"]);
    assert.equal(outcome.results[0].matchType, "referencia-parcial");
    assert.equal(outcome.queryInfo.isPartialReference, true);
    assert.match(outcome.warnings.join(" "), /10 dígitos/);
    assert.match(outcome.warnings.join(" "), /incompleta/);
  });

  it("referencia sin fuente: pendiente de auditar, enmascarada, no sin-resultado", () => {
    const outcome = searchCatalog(index, "11127555212");
    assert.equal(outcome.status, "pendiente-de-auditar");
    assert.deepEqual(ids(outcome), ["tapa"]);
    assert.equal(outcome.results[0].referenceStatus, "pendiente-de-auditar");
    assert.equal(outcome.results[0].displayReference, "referencia pendiente de auditar");
    assert.match(outcome.message, /pendiente de auditar/);
  });

  it("referencia inexistente: sin-resultado distinguible del pendiente", () => {
    const outcome = searchCatalog(index, "99999999999");
    assert.equal(outcome.status, "sin-resultado");
    assert.deepEqual(outcome.results, []);
    assert.match(outcome.message, /Sin resultado/);
  });

  it("ranking: referencia exacta > código > nombre > síntoma", () => {
    const parts = [
      { id: "sintoma", nombre: "Otra pieza", oem: "", sistema: "Motor", ubicacion: "", obd: [], sintomas: ["vanos ruidoso"] },
      { id: "nombre", nombre: "Vanos generico", oem: "", sistema: "Motor", ubicacion: "", obd: [], sintomas: [] },
      { id: "codigo", nombre: "Pieza codigo", oem: "", sistema: "Motor", ubicacion: "", obd: ["P0011"], sintomas: ["vanos"] },
      { id: "exacta", nombre: "Pieza exacta", oem: "11367560462", sistema: "Motor", ubicacion: "", obd: ["P0011"], sintomas: ["vanos"], sources: [{ supports: ["reference"] }] },
    ];
    const byText = searchCatalog(buildCatalogIndex(parts), "vanos");
    assert.equal(ids(byText)[0], "nombre");
    assert.equal(byText.results[0].matchType, "nombre");
    const symptomResult = byText.results.find((r) => r.part.id === "sintoma");
    assert.equal(symptomResult.matchType, "sintoma");
    assert.ok(byText.results[0].score > symptomResult.score);
    const mixed = searchCatalog(buildCatalogIndex(parts), "11367560462 P0011 vanos");
    assert.equal(ids(mixed)[0], "exacta");
    assert.equal(mixed.results[0].matchType, "referencia-exacta");
    const byCode = searchCatalog(buildCatalogIndex(parts), "P0011");
    assert.ok(byCode.results.every((r) => r.matchType === "codigo-exacto"));
  });

  it("sinónimos solo desde datos/opciones, no desde código", () => {
    const without = searchCatalog(index, "balancines tapa");
    assert.ok(ids(without).includes("tapa")); // nombre literal
    const synonymOnly = searchCatalog(index, "cubierta");
    assert.deepEqual(synonymOnly.results, []);
    const withData = searchCatalog(index, "cubierta", {
      synonyms: { cubierta: ["tapa"] },
    });
    assert.deepEqual(ids(withData), ["tapa"]);
    assert.match(withData.results[0].explanation, /sinónimo de datos/);
  });

  it("consulta vacía devuelve catálogo; 1 carácter pide precisión; filtro sistema", () => {
    assert.equal(searchCatalog(index, "").results.length, 3);
    assert.equal(searchCatalog(index, "v").status, "consulta-demasiado-corta");
    assert.deepEqual(ids(searchCatalog(index, "", { system: "Admisión" })), ["filtro"]);
    assert.deepEqual(ids(searchCatalog(index, "filtro", { system: "Motor" })), []);
  });

  it("entradas no-string y piezas malformadas no rompen", () => {
    for (const query of [null, undefined, {}, [], Number.NaN]) {
      assert.doesNotThrow(() => searchCatalog(index, query));
    }
    const dirty = buildCatalogIndex([null, "x", 42, { id: "ok", nombre: "Filtro", obd: "P0171", sintomas: null, sources: "no" }, PARTS[0]]);
    assert.equal(dirty.size, 2);
    assert.deepEqual(ids(searchCatalog(dirty, "11367560462")), ["vanos"]);
    assert.equal(searchCatalog(null, "vanos").status, "indice-invalido");
  });

  it("rendimiento: índice sintético de 12.364 referencias reutilizable", () => {
    const synthetic = Array.from({ length: 12364 }, (_, i) => ({
      id: `p${i}`,
      nombre: `Pieza sintetica ${i}`,
      oem: String(10000000000 + i),
      sistema: "Motor",
      ubicacion: "Vano",
      obd: [],
      sintomas: ["sintoma sintetico"],
      sources: [{ supports: ["reference"] }],
    }));
    const started = performance.now();
    const bigIndex = buildCatalogIndex(synthetic);
    const outcome = searchCatalog(bigIndex, "10 000 001 234");
    const textOutcome = searchCatalog(bigIndex, "sintetica");
    const elapsedMs = performance.now() - started;
    assert.equal(bigIndex.size, 12364);
    assert.deepEqual(ids(outcome), ["p1234"]);
    assert.ok(textOutcome.results.length > 0);
    assert.ok(elapsedMs < 5000, `índice+2 búsquedas: ${elapsedMs.toFixed(1)} ms`);
  });
});
