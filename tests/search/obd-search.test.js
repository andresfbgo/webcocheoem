import { describe, expect, it } from "vitest";
import catalog from "../../data/e87-n46b20b.json";
import { normalizeObdText } from "../../src/search/normalize.js";
import { searchObdCatalog } from "../../src/search/obd-search.js";

const ids = (query) => searchObdCatalog(query, catalog.parts).map((part) => part.id);

describe("búsqueda OBD existente", () => {
  it("conserva la normalización NFD de acentos y mayúsculas", () => {
    expect(normalizeObdText("VANÓS")).toBe("vanos");
    expect(ids("tirones en frío")).toEqual(["vanos"]);
    expect(ids("TIRONES EN FRIO")).toEqual(["vanos"]);
  });

  it("conserva las coincidencias exactas y parciales de códigos OBD", () => {
    expect(ids("P0011")).toEqual(["vanos"]);
    expect(ids("P00")).toEqual(["vanos"]);
  });

  it("exige todos los tokens de síntomas que tienen al menos tres caracteres", () => {
    expect(ids("mezcla pobre")).toEqual(["filtro", "caja"]);
    expect(ids("xx")).toEqual([]);
  });

  it("no elimina puntuación ni devuelve coincidencias para consultas vacías", () => {
    expect(ids("P.0011")).toEqual([]);
    expect(ids("")).toEqual([]);
    expect(ids("   ")).toEqual([]);
    expect(ids("síntoma inexistente")).toEqual([]);
  });
});
