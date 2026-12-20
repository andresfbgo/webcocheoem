// P1/P2 WCO-405..430. Fixtures sintéticas; datos reales solo del catálogo/GLB del repo.
import { describe, expect, it } from "vitest";
import fs from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";
import catalog from "../data/e87-n46b20b.json";
import schema from "../schemas/e87-n46b20b.schema.json";
import classification from "../data/glb-node-classification.json";
import { findCatalogInvariantViolations, checkModelManifest } from "../scripts/catalog-invariants.mjs";
import { parseGlb, webpDimensions } from "../scripts/glb-manifest.mjs";
import { checkBudgets, sourceCoverage } from "../scripts/budgets.mjs";
import { oemReferences, primaryOem, formatOem } from "../src/data/oem.js";
import { canOfferPurchaseSearch, isSourceCurrent, sourceExpiry } from "../src/data/evidence.js";
import { currentPriceRange } from "../src/pricing/estimate.js";
import { RenderGate, shouldRender, pinBobOffset, pixelRatioFor } from "../src/ui/render-loop.js";
import { disposeObject, validateUserGlb, validateGlbTriangles, USER_GLB_LIMITS } from "../src/ui/dispose.js";
import { snapshotMaterials, applyXray } from "../src/ui/xray.js";
import { layoutPinPositions, pinPositionFor } from "../src/ui/pins.js";
import { validateItvConsultation, isItvDraftStale } from "../src/itv/build-selection.js";
import { buildCatalogIndex, searchCatalog } from "../src/search/catalog-search.js";
import { searchObdDetailed } from "../src/search/obd-search.js";

const validate = new Ajv2020({ allErrors: true, strict: true }).compile(schema);
const glb = fs.readFileSync(new URL("../models/bmw-e87.glb", import.meta.url));
const { manifest } = parseGlb(glb);
const clone = () => structuredClone(catalog);

describe("WCO-405 patrones de dominio y oem[]", () => {
  it("caja migra a dos referencias con rol, sin perder ninguna", () => {
    const caja = catalog.parts.find((p) => p.id === "caja");
    expect(caja.oem).toEqual([
      expect.objectContaining({ reference: "13717536594", role: "principal", verified: false }),
      expect.objectContaining({ reference: "13717543163", role: "alternativa", verified: false }),
    ]);
    expect(formatOem(caja)).toBe("13717536594 · alt. 13717543163");
    expect(primaryOem(catalog.parts[0])).toBe("11367560462");
    expect(oemReferences({ oem: "11367560462" })[0].reference).toBe("11367560462");
  });
  it.each([
    ["id no slug", (c) => { c.parts[0].id = "VANOS!"; }],
    ["n no positivo", (c) => { c.parts[0].n = 0; }],
    ["obd inválido", (c) => { c.parts[0].obd = ["X999"]; }],
    ["obd duplicado", (c) => { c.parts[0].obd = ["P0011", "P0011"]; }],
    ["síntoma vacío", (c) => { c.parts[0].sintomas = ["  "]; }],
    ["pin fuera de caja", (c) => { c.parts[0].pin = [9, 1, 0]; }],
    ["url no https", (c) => { c.parts[0].sources[0].url = "http://example.invalid"; }],
    ["supports duplicado", (c) => { c.parts[0].sources[0].supports = ["reference", "reference"]; }],
    ["precio 0", (c) => { c.parts[0].sources[1].price.amount = 0; }],
    ["precio sin basis", (c) => { delete c.parts[0].sources[1].price.basis; }],
    ["oem string heredado", (c) => { c.parts[0].oem = "11367560462"; }],
  ])("rechaza %s", (_name, mutate) => { const c = clone(); mutate(c); expect(validate(c)).toBe(false); });
  it("invariantes: n duplicado, dos principales, checkedAt irreal/futuro", () => {
    const c = clone(); c.parts[1].n = c.parts[0].n;
    expect(findCatalogInvariantViolations(c).join()).toMatch(/duplicado/);
    const c2 = clone(); c2.parts[3].oem[1].role = "principal";
    expect(findCatalogInvariantViolations(c2).join()).toMatch(/exactamente una/);
    const c3 = clone(); c3.parts[0].sources[0].checkedAt = "2026-02-30";
    expect(findCatalogInvariantViolations(c3).join()).toMatch(/fecha real|futuro/);
  });
});

describe("WCO-407/411/412/430 manifiesto GLB", () => {
  it("hash/conteos/nodos contra GLB real", () => {
    expect(checkModelManifest(catalog, manifest)).toEqual([]);
    expect(manifest).toMatchObject({ bytes: 2468864, nodeCount: 126, meshCount: 121,
      primitiveCount: 245, triangleCount: 265594, textureCount: 19, interactiveNodes: ["se87_hood"] });
    expect(manifest.shadowPrimitiveCount).toBeLessThan(manifest.primitiveCount);
    expect(manifest.license.verified).toBe(false);
  });
  it("GLB cambiado sin actualizar manifiesto rompe", () => {
    const fake = { ...manifest, glbSha256: "0".repeat(64) };
    expect(checkModelManifest(catalog, fake).join()).toMatch(/glbSha256/);
  });
  it("19 texturas WebP con resolución y VRAM estimada", () => {
    expect(manifest.textures).toHaveLength(19);
    for (const t of manifest.textures) { expect(t.width).toBeGreaterThan(0); expect(t.material).toBeTruthy(); }
    expect(manifest.vramBytesEstimate).toBe(manifest.textures.reduce((s, t) => s + t.vramBytesEstimate, 0));
    expect(webpDimensions(Buffer.from("no-webp"))).toBeNull();
  });
  it("clasificación de nodos propuesta verified:false, capó interactivo", () => {
    expect(classification.verified).toBe(false);
    expect(classification.nodes).toHaveLength(126);
    expect(classification.nodes.filter((n) => n.proposedClass === "interactive").map((n) => n.name)).toEqual(["se87_hood"]);
  });
  it("pins fuera de caja rechazados y representación declarada", () => {
    for (const p of catalog.parts) expect(p.representation).toMatchObject({ approximate: true, verified: false });
    const c = clone(); c.parts[0].pin = [0, 5, 0];
    expect(findCatalogInvariantViolations(c).join()).toMatch(/fuera de la caja/);
  });
});

describe("WCO-408 caducidad y alcance", () => {
  const src = (supports, scope, extra = {}) => ({ label: "s", url: "https://example.invalid",
    checkedAt: "2026-12-09", supports, scope, ...extra });
  it("variantes cruzadas no autorizan compra; misma variante sí", () => {
    const a = { vehicleId: "bmw-e87-118i-pre-lci", variant: "Pre-LCI UF31/UF32" };
    const b = { vehicleId: "bmw-e87-118i-pre-lci", variant: "LCI" };
    expect(canOfferPurchaseSearch({ sources: [src(["reference"], a), src(["vehicle-fitment"], b)] })).toBe(false);
    expect(canOfferPurchaseSearch({ sources: [src(["reference"], a), src(["vehicle-fitment"], a)] })).toBe(true);
    expect(canOfferPurchaseSearch({ sources: [src(["reference"], a), src(["vehicle-fitment"], a)] }, "otro-vehiculo")).toBe(false);
  });
  it("caducidad en el límite exacto (90 días provisional)", () => {
    const price = src(["price"], null, { price: { amount: 10, currency: "EUR", market: "ES",
      productType: "aftermarket", vatIncluded: true, basis: "exact-product", shippingIncluded: null } });
    expect(sourceExpiry(price)).toBe("2027-03-09");
    expect(isSourceCurrent(price, new Date("2027-03-09T12:00:00Z"))).toBe(true);
    expect(isSourceCurrent(price, new Date("2027-03-10T00:00:00Z"))).toBe(false);
    expect(currentPriceRange({ sources: [price] }, new Date("2027-03-10T00:00:00Z"))).toBeNull();
    expect(currentPriceRange({ sources: [price] }, new Date("2026-12-20T00:00:00Z"))).toEqual([7.5, 12.5]);
  });
});

describe("WCO-410/414/415/416 visor puro", () => {
  it("sin frames fuera de pantalla ni con pestaña oculta; reduced motion sin balanceo", () => {
    const gate = new RenderGate(); expect(gate.tick()).toBe(true);
    gate.set({ visible: false, dirty: true }); expect(gate.tick()).toBe(false);
    gate.set({ visible: true, documentHidden: true }); expect(gate.tick()).toBe(false);
    expect(shouldRender({ visible: true, documentHidden: false, dirty: false, animating: false })).toBe(false);
    expect(pinBobOffset(1, 2, true)).toBe(0);
    expect(pixelRatioFor({ devicePixelRatio: 3, hardwareConcurrency: 2 })).toBe(1.5);
    expect(pixelRatioFor({ devicePixelRatio: 3, hardwareConcurrency: 8 })).toBe(2);
  });
  it("dispose deduplica y límite de GLB rechaza antes de decodificar", () => {
    let disposed = 0; const geo = { dispose: () => disposed++ };
    const mat = { dispose: () => disposed++, map: { isTexture: true, dispose: () => disposed++ } };
    const root = { children: [{ geometry: geo, material: mat, children: [] }, { geometry: geo, material: mat, children: [] }] };
    expect(disposeObject(root)).toMatchObject({ geometries: 1, materials: 1, textures: 1 });
    expect(disposed).toBe(3);
    expect(validateUserGlb({ name: "x.glb", size: USER_GLB_LIMITS.maxBytes + 1 }).ok).toBe(false);
    expect(validateUserGlb({ name: "x.gltf", size: 10 }).ok).toBe(false);
    expect(validateGlbTriangles(USER_GLB_LIMITS.maxTriangles + 1).ok).toBe(false);
  });
  it("rayos X ida y vuelta exacta, sin duplicados", () => {
    const paint = { transparent: false, opacity: 1, depthWrite: true };
    const glass = { transparent: true, opacity: 0.92, depthWrite: true };
    const snap = snapshotMaterials([paint, paint, glass]); expect(snap).toHaveLength(2);
    applyXray(snap, true); expect(paint.opacity).toBe(0.22);
    applyXray(snap, false);
    expect(paint).toEqual({ transparent: false, opacity: 1, depthWrite: true });
    expect(glass).toEqual({ transparent: true, opacity: 0.92, depthWrite: true });
  });
  it("reordenar piezas no mueve pins; pieza sin pin no rompe", () => {
    const parts = catalog.parts;
    const a = layoutPinPositions(parts, true);
    const b = layoutPinPositions([...parts].reverse(), true);
    for (const p of parts) expect(b.get(p.id)).toEqual(a.get(p.id));
    expect(a.get("brida")[0]).toBe(1.05); // ancla declarada, no REAL_PIN_X
    const sinPin = layoutPinPositions([{ id: "x" }, parts[0]], false);
    expect(sinPin.has("x")).toBe(false); expect(sinPin.has(parts[0].id)).toBe(true);
    expect(pinPositionFor(null)).toBeNull();
  });
});

describe("WCO-420 DTC únicos", () => {
  it("7 códigos una vez; P0171 relaciona 3 piezas sin rol inventado", () => {
    expect(catalog.dtc.map((d) => d.code)).toEqual(["P0011","P0012","P0101","P0171","P0597","P1017","P1030"]);
    const p0171 = catalog.dtc.find((d) => d.code === "P0171");
    expect(p0171.relatedPartIds).toEqual(["filtro", "caja", "tapa"]);
    expect(p0171.relatedParts.every((r) => r.role === "sin-determinar" && r.verified === false)).toBe(true);
    expect(p0171.triage.ordenComprobacion).toBeUndefined();
    expect(catalog.dtc.every((d) => d.verified === false && d.sources.length === 0)).toBe(true);
  });
  it("duplicado, rol sin fuente y orden sin fuente fallan", () => {
    const c = clone(); c.dtc.push(structuredClone(c.dtc[0]));
    expect(findCatalogInvariantViolations(c).join()).toMatch(/DTC duplicado/);
    const c2 = clone(); c2.dtc[0].relatedParts[0].role = "causa";
    expect(findCatalogInvariantViolations(c2).join()).toMatch(/sin verificar/);
    const c3 = clone(); c3.dtc[0].triage.ordenComprobacion = ["mirar"];
    expect(findCatalogInvariantViolations(c3).join()).toMatch(/orden de comprobación sin fuente/);
  });
});

describe("WCO-422/427 coherencia ITV y presupuestos", () => {
  const build = [{ kind: "upgrade", id: "up-panel", nombre: "Filtro de alto flujo tipo panel" }];
  const upgrades = catalog.upgrades;
  it("quitar el ítem invalida; descripción de otro ítem avisa; longitudes en JS", () => {
    expect(isItvDraftStale("upgrade:up-panel", [], upgrades)).toBe(false); // sigue en catálogo
    expect(isItvDraftStale("upgrade:up-panel", build, [])).toBe(true);
    expect(isItvDraftStale("upgrade:up-panel", [], [])).toBe(true);
    const mismatch = validateItvConsultation({ selected: "build:upgrade:up-panel", build, upgrades,
      description: "Escape deportivo sin catalizador" });
    expect(mismatch.warnings.join()).toMatch(/otro ítem/);
    const long = validateItvConsultation({ selected: "other", build, upgrades, description: "x".repeat(1201) });
    expect(long.ok).toBe(false);
    const gone = validateItvConsultation({ selected: "build:upgrade:up-panel", build: [], upgrades, description: "algo" });
    expect(gone.ok).toBe(false);
  });
  it("presupuesto superado falla; cobertura lista ids sin fuente", () => {
    expect(checkBudgets({ initialBytes: 10 ** 9, manifest, catalog }).join()).toMatch(/Peso inicial/);
    expect(checkBudgets({ manifest: { ...manifest, triangleCount: 10 ** 9 }, catalog }).join()).toMatch(/tris/);
    expect(sourceCoverage(catalog)).toMatchObject({ covered: 6, total: 11,
      uncoveredIds: ["caja", "tapa", "radiador", "bomba-vacio", "amortiguador"] });
  });
});

describe("WCO-423 adversarios buscadores/ITV", () => {
  const index = buildCatalogIndex(catalog.parts);
  it("referencia parcial, prohibida y malformada no se confirman", () => {
    expect(searchCatalog(index, "1136756046").results[0]?.explanation || "").toMatch(/incompleta|parcial/i);
    const forbidden = searchCatalog(index, "31316786005");
    expect(forbidden.results.every((r) => r.displayReference !== "31316786005")).toBe(true);
    expect(() => searchCatalog(index, null)).not.toThrow();
    expect(() => searchObdDetailed("P", catalog.parts)).not.toThrow();
    expect(searchObdDetailed("P.0011", catalog.parts).results[0]?.part.id).toBe("vanos");
    expect(searchObdDetailed("no fuga de refrigerante", catalog.parts).warnings.join(" ")).toMatch(/negaci/i);
  });
});

describe("WCO-425/426 foco y markup sin DOM completo", () => {
  it("restaura foco por data-focus-key tras re-render", async () => {
    const { captureFocus, restoreFocus } = await import("../src/ui/focus.js");
    const { priceEstimateMarkup } = await import("../src/ui/catalog-markup.js");
    let focused = null;
    const el = { id: "", getAttribute: (k) => (k === "data-focus-key" ? "repair-x" : null),
      focus: () => { focused = "repair-x"; } };
    const doc = { activeElement: el, body: {}, getElementById: () => null,
      querySelector: () => el };
    expect(restoreFocus(captureFocus(doc), doc)).toBe(true);
    expect(focused).toBe("repair-x");
    const expired = priceEstimateMarkup(catalog.parts[0], new Date("2028-01-01T00:00:00Z"));
    expect(expired).toMatch(/caducó/); expect(expired).not.toMatch(/Rango orientativo/);
  });
});
