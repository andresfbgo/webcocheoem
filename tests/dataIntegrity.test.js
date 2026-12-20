import { describe, expect, it } from "vitest";
import Ajv2020 from "ajv/dist/2020.js";
import { readFileSync } from "node:fs";
import catalog from "../data/e87-n46b20b.json";
import schema from "../schemas/e87-n46b20b.schema.json";
import { findCatalogInvariantViolations } from "../scripts/catalog-invariants.mjs";

const ajv = new Ajv2020({ allErrors: true, strict: true });
const validateCatalog = ajv.compile(schema);

describe("catálogo E87 N46B20B", () => {
  it("cumple el esquema v3 sin conteos congelados de piezas ni mejoras", () => {
    expect(validateCatalog(catalog), ajv.errorsText(validateCatalog.errors)).toBe(true);
    expect(catalog.schemaVersion).toBe(3);
    expect(catalog.parts.length).toBeGreaterThanOrEqual(11);
    expect(catalog.upgrades.length).toBeGreaterThanOrEqual(6);
  });

  it("no conserva valores heredados sin fuente para montaje, precio, taller, rendimiento o ITV", () => {
    const unsupportedPartFields = ["desmontar", "yaque", "par", "dificultad", "tiempo", "precio", "manoObra", "fab", "desc"];
    const unsupportedUpgradeFields = ["precio", "real", "percibido", "itv", "itvTxt", "nota", "homo"];
    expect(catalog.parts.every((part) => unsupportedPartFields.every((field) => !Object.hasOwn(part, field)))).toBe(true);
    expect(catalog.upgrades.every((upgrade) => unsupportedUpgradeFields.every((field) => !Object.hasOwn(upgrade, field)))).toBe(true);

    const reintroduced = structuredClone(catalog);
    reintroduced.parts[0].par = "10 Nm";
    reintroduced.upgrades[0].itv = "VERDE";
    expect(validateCatalog(reintroduced)).toBe(false);
  });

  it("conserva las referencias correctas del N46B20B y excluye las incompatibles", () => {
    expect(catalog.parts.find((part) => part.id === "vanos")?.oem[0]).toMatchObject({reference:"11367560462",role:"principal",verified:true});
    expect(catalog.parts.find((part) => part.id === "brida")?.oem[0].reference).toBe("11537583666");
    const oemReferences = catalog.parts.flatMap((part) => part.oem.map((e) => e.reference)).join(" ");
    for (const forbidden of ["11367585425", "11537519710", "31316786005", "34116854997", "13627525014", "13627809334", "34116771868"]) {
      expect(oemReferences).not.toContain(forbidden);
    }
    const disco = catalog.parts.find((part) => part.id === "disco");
    expect(disco?.oem[0].reference).toBe("34116854996");
    expect(disco?.sources?.some((source) => source.supports.includes("reference") && source.supports.includes("vehicle-fitment"))).toBe(true);
    const amortiguador = catalog.parts.find((part) => part.id === "amortiguador");
    expect(amortiguador?.oem).toEqual([]); // WCO-405: sin OEM comprable, verified por VIN
    expect(amortiguador?.oemStatus).toBe("pendiente-vin-o-fuente");
  });

  it("exige importe y moneda en euros de España para toda fuente de precio", () => {
    const invalid = structuredClone(catalog);
    const filter = invalid.parts.find((part) => part.id === "filtro");
    filter.sources.find((source) => source.supports.includes("price")).price.market = "UK";
    expect(validateCatalog(invalid)).toBe(false);
    expect(findCatalogInvariantViolations(invalid).some((error) => error.includes("mercado ES"))).toBe(true);
  });

  it("mantiene precios españoles en euros y distingue las observaciones comparables", () => {
    const prices = [...catalog.parts, ...catalog.upgrades].flatMap((record) => (record.sources || [])
      .filter((source) => source.supports.includes("price"))
      .map((source) => source.price));
    expect(prices.map((price) => price.amount).sort((a, b) => a - b))
      .toEqual([8.76, 28.34, 29.5, 50.9, 58.68, 72.37, 102.09]);
    expect(prices.every((price) => price.currency === "EUR" && price.market === "ES")).toBe(true);
    expect(prices.filter((price) => price.basis === "comparable-product")).toHaveLength(1);
  });

  it("mantiene el GLB binario, comprimido con Draco y por debajo de 15 MB", () => {
    const glb = readFileSync(new URL("../models/bmw-e87.glb", import.meta.url));
    expect(glb.subarray(0, 4).toString("ascii")).toBe("glTF");
    expect(glb.readUInt32LE(4)).toBe(2);
    expect(glb.length).toBeLessThan(15 * 1024 * 1024);
    const jsonLength = glb.readUInt32LE(12);
    const gltf = JSON.parse(glb.toString("utf8", 20, 20 + jsonLength).trim());
    expect(gltf.extensionsUsed).toContain("KHR_draco_mesh_compression");
  });

  it("pasa todos los invariantes del catálogo actual", () => {
    expect(findCatalogInvariantViolations(catalog)).toEqual([]);
  });

  it("rechaza una regla de compatibilidad sin fuente trazable", () => {
    const invalid = structuredClone(catalog);
    invalid.compatibilityRules.push({
      id: "filtro-incompatible",
      vehicleId: invalid.vehicle.id,
      type: "incompatible",
      items: [{ kind: "pieza", id: "filtro" }, { kind: "upgrade", id: "up-conico" }],
      explanation: "Regla de prueba sin respaldo.",
      recommendation: { action: "remove", target: { kind: "pieza", id: "filtro" }, text: "Quitar la pieza." },
      sources: [],
    });
    expect(validateCatalog(invalid)).toBe(false);
    expect(findCatalogInvariantViolations(invalid).some((error) => error.includes("fuente"))).toBe(true);
  });

  it("acepta una regla declarativa completa con fuente, variante y sustitución existente", () => {
    const valid = structuredClone(catalog);
    valid.compatibilityRules.push({
      id: "regla-sintetica-de-prueba",
      vehicleId: valid.vehicle.id,
      type: "replaces",
      items: [{ kind: "pieza", id: "filtro" }, { kind: "upgrade", id: "up-conico" }],
      explanation: "Regla sintética usada solo para probar el esquema.",
      recommendation: {
        action: "replace",
        target: { kind: "pieza", id: "filtro" },
        replacement: { kind: "pieza", id: "caja" },
        text: "Sustituir el elemento seleccionado.",
      },
      sources: [{
        label: "Fuente sintética de prueba",
        url: "https://example.invalid/compatibility",
        checkedAt: "2026-12-09",
        supports: ["compatibility"],
      }],
    });
    expect(validateCatalog(valid)).toBe(true);
    expect(findCatalogInvariantViolations(valid)).toEqual([]);
  });

  it("detecta IDs duplicados, referencias colgantes y descripción ausente", () => {
    const broken = structuredClone(catalog);
    broken.parts[1].id = broken.parts[0].id;
    broken.upgrades[0].id = broken.upgrades[1].id;
    broken.upgrades[0].pieza = "pieza-inexistente";
    broken.upgrades[3].piezaTxt = "";
    const errors = findCatalogInvariantViolations(broken);
    expect(errors.some((error) => error.includes("ID de pieza duplicado"))).toBe(true);
    expect(errors.some((error) => error.includes("ID de mejora duplicado"))).toBe(true);
    expect(errors.some((error) => error.includes("pieza inexistente"))).toBe(true);
    expect(errors.some((error) => error.includes("necesita piezaTxt"))).toBe(true);
  });

  it("impide presentar la carrocería LCI como compatible o borrar el scope Pre-LCI", () => {
    const wrongScope = structuredClone(catalog);
    wrongScope.model3d.usage = "parts-fitment";
    wrongScope.vehicle.variant = "LCI";
    const errors = findCatalogInvariantViolations(wrongScope);
    expect(errors.some((error) => error.includes("Pre-LCI"))).toBe(true);
    expect(errors.some((error) => error.includes("visual-only"))).toBe(true);
  });

  it("detecta las referencias BMW incompatibles en cualquier ficha OEM", () => {
    const wrongReference = structuredClone(catalog);
    wrongReference.parts[0].oem = [{reference:"11367585425",role:"principal",scope:"bmw-e87-118i-pre-lci",verified:false}];
    expect(findCatalogInvariantViolations(wrongReference).some((error) => error.includes("11367585425"))).toBe(true);
  });
});

