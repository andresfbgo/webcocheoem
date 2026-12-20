// BORRADOR P0: WCO-401/402/404/406/421. Fixtures sintéticas (example.invalid);
// ningún OEM, par, precio ni dictamen ITV real se afirma en este archivo.
import { describe, expect, it } from "vitest";
import Ajv2020 from "ajv/dist/2020.js";
import catalog from "../data/e87-n46b20b.json";
import schema from "../schemas/e87-n46b20b.schema.json";
import { FORBIDDEN_OEM_BY_VEHICLE, findCatalogInvariantViolations } from "../scripts/catalog-invariants.mjs";
import { canOfferPurchaseSearch } from "../src/data/evidence.js";

const ajv = new Ajv2020({ allErrors: true, strict: true });
const validateCatalog = ajv.compile(schema);
const PILOT = "bmw-e87-118i-pre-lci";
const syntheticSource = (supports) => ({
  label: "Fuente sintética de prueba",
  url: "https://example.invalid/fuente",
  checkedAt: "2026-12-09",
  supports,
});

describe("WCO-401/402 lista negra por vehículo", () => {
  it("cada referencia prohibida inyectada en una ficha del piloto falla", () => {
    for (const entry of FORBIDDEN_OEM_BY_VEHICLE[PILOT]) {
      expect(entry.motivo.length).toBeGreaterThan(0);
      const broken = structuredClone(catalog);
      broken.parts[0].oem = [{reference:entry.reference,role:"principal",scope:"bmw-e87-118i-pre-lci",verified:false}];
      expect(
        findCatalogInvariantViolations(broken).some((error) => error.includes(entry.reference)),
        entry.reference,
      ).toBe(true);
    }
  });

  it("la séptima referencia queda marcada pendiente de confirmar por Andres", () => {
    const seventh = FORBIDDEN_OEM_BY_VEHICLE[PILOT].find((entry) => entry.reference === "34116771868");
    expect(seventh?.estado).toBe("pendiente-confirmar-andres");
  });

  it("una referencia válida en otro vehículo no se bloquea globalmente", () => {
    const otherVehicle = structuredClone(catalog);
    otherVehicle.vehicle = { ...otherVehicle.vehicle, id: "bmw-e90-320i-pre-lci", variant: "Pre-LCI" };
    otherVehicle.parts[0].oem = [{reference:"31316786005",role:"principal",scope:"otro",verified:false}]; // E90 válido fuera del piloto
    const errors = findCatalogInvariantViolations(otherVehicle);
    expect(errors.some((error) => error.includes("31316786005"))).toBe(false);
  });

  it("ninguna ficha del piloto ofrece compra sin fuentes de referencia y fitment", () => {
    for (const part of catalog.parts) {
      const supported = new Set((part.sources || []).flatMap((source) => source.supports || []));
      if (!supported.has("reference") || !supported.has("vehicle-fitment")) {
        expect(canOfferPurchaseSearch(part), part.id).toBe(false);
      }
    }
    expect(canOfferPurchaseSearch(catalog.parts.find((part) => part.id === "amortiguador"))).toBe(false);
    expect(canOfferPurchaseSearch(catalog.parts.find((part) => part.id === "disco"))).toBe(true);
  });
});

describe("WCO-404 esquema v3", () => {
  it("acepta una pieza 12 válida sin tocar conteos", () => {
    const grown = structuredClone(catalog);
    grown.parts.push({
      id: "pieza-sintetica-12",
      n: 12,
      nombre: "Pieza sintética de prueba",
      sistema: "Prueba",
      oem: [],
      oemStatus: "pendiente-vin-o-fuente",
      ubicacion: "Solo fixture",
      obd: [],
      sintomas: ["síntoma sintético"],
      pin: [0, 0, 0],
      sources: [],
    });
    expect(validateCatalog(grown), ajv.errorsText(validateCatalog.errors)).toBe(true);
    expect(findCatalogInvariantViolations(grown)).toEqual([]);
  });

  it("rechaza campo desconocido en cada entidad", () => {
    const mutations = [
      (c) => { c.campoDesconocido = 1; },
      (c) => { c.parts[0].campoDesconocido = 1; },
      (c) => { c.upgrades[0].campoDesconocido = 1; },
      (c) => { c.vehicle.campoDesconocido = 1; },
      (c) => { c.dtc = [{ id: "dtc-x", code: "P0000", vehicleId: PILOT, titulo: "x", estado: "borrador", triage: { severidad: "desconocida", circulacion: "sin-dato" }, relatedPartIds: [], sources: [], campoDesconocido: 1 }]; },
      (c) => { c.itvReforms = [{ id: "itv-x", nombre: "x", vehicleId: PILOT, estado: "en-revision-sin-fuente", sources: [], campoDesconocido: 1 }]; },
      (c) => { c.diyGuides = [{ id: "diy-x", titulo: "x", vehicleId: PILOT, partIds: ["filtro"], safetyLevel: "bajo", torqueSpecs: [], sources: [], campoDesconocido: 1 }]; },
      (c) => { c.etkReferences = [{ id: "etk-x", reference: "00000000000", vehicleId: PILOT, diagramId: "00_0000", variantStatus: "variante-sin-confirmar", quantityPerCar: null, sources: [syntheticSource(["etk"])], campoDesconocido: 1 }]; },
    ];
    for (const mutate of mutations) {
      const broken = structuredClone(catalog);
      mutate(broken);
      expect(validateCatalog(broken)).toBe(false);
    }
  });
});

describe("WCO-406/421 contrato de entidades (fixtures mínimas)", () => {
  it("DTC: válido en borrador; verificado exige fuente dtc", () => {
    const valid = structuredClone(catalog);
    valid.dtc = [{
      id: "dtc-sintetico", code: "P0000", vehicleId: PILOT, titulo: "DTC sintético",
      estado: "borrador", triage: { severidad: "desconocida", circulacion: "sin-dato" },
      relatedPartIds: ["filtro"], sources: [],
    }];
    expect(validateCatalog(valid), ajv.errorsText(validateCatalog.errors)).toBe(true);
    expect(findCatalogInvariantViolations(valid)).toEqual([]);

    const invalid = structuredClone(valid);
    invalid.dtc[0].estado = "verificado";
    expect(validateCatalog(invalid)).toBe(false);
    expect(findCatalogInvariantViolations(invalid).some((e) => e.includes("DTC"))).toBe(true);
  });

  it("ITV: sin fuente solo cabe en-revision-sin-fuente; dictamen exige manual y fuente itv", () => {
    const valid = structuredClone(catalog);
    valid.itvReforms = [{
      id: "reforma-sintetica", nombre: "Reforma sintética", vehicleId: PILOT,
      upgradeId: "up-panel", estado: "en-revision-sin-fuente", sources: [],
    }];
    expect(validateCatalog(valid), ajv.errorsText(validateCatalog.errors)).toBe(true);
    expect(findCatalogInvariantViolations(valid)).toEqual([]);

    const invalid = structuredClone(valid);
    invalid.itvReforms[0].estado = "reforma-documentable";
    expect(validateCatalog(invalid)).toBe(false);
    expect(findCatalogInvariantViolations(invalid).some((e) => e.includes("manual"))).toBe(true);
  });

  it("DIY: par numérico sin fuente de par se rechaza; par pendiente (null) se acepta", () => {
    const valid = structuredClone(catalog);
    valid.diyGuides = [{
      id: "guia-sintetica", titulo: "Guía sintética", vehicleId: PILOT, partIds: ["filtro"],
      safetyLevel: "bajo",
      torqueSpecs: [{ label: "Par sintético pendiente", valueNm: null, sources: [] }],
      sources: [],
    }];
    expect(validateCatalog(valid), ajv.errorsText(validateCatalog.errors)).toBe(true);
    expect(findCatalogInvariantViolations(valid)).toEqual([]);

    const invalid = structuredClone(valid);
    invalid.diyGuides[0].torqueSpecs[0].valueNm = 1;
    expect(validateCatalog(invalid)).toBe(false);
    expect(findCatalogInvariantViolations(invalid).some((e) => e.includes("sin fuente de par"))).toBe(true);
  });

  it("ETK: exige fuente de diagrama y variante sin confirmar hasta VIN", () => {
    const valid = structuredClone(catalog);
    valid.etkReferences = [{
      id: "etk-sintetica", reference: "00000000000", vehicleId: PILOT, diagramId: "00_0000",
      partId: null, variantStatus: "variante-sin-confirmar", quantityPerCar: null,
      sources: [syntheticSource(["etk"])],
    }];
    expect(validateCatalog(valid), ajv.errorsText(validateCatalog.errors)).toBe(true);
    expect(findCatalogInvariantViolations(valid)).toEqual([]);

    const invalid = structuredClone(valid);
    invalid.etkReferences[0].sources = [];
    expect(validateCatalog(invalid)).toBe(false);
    expect(findCatalogInvariantViolations(invalid).some((e) => e.includes("ETK"))).toBe(true);
  });
});
