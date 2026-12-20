import { describe, expect, it } from "vitest";
import catalog from "../../data/e87-n46b20b.json";
import { canOfferPurchaseSearch } from "../../src/data/evidence.js";

describe("publicación de referencias en compra", () => {
  it("exige fuente tanto para la referencia como para su aplicación al vehículo", () => {
    expect(canOfferPurchaseSearch({ oem: "12345678901", sources: [] })).toBe(false);
    expect(canOfferPurchaseSearch({ sources: [{ supports: ["reference"] }] })).toBe(false);
    expect(canOfferPurchaseSearch({ sources: [{ supports: ["vehicle-fitment"] }] })).toBe(false);
    expect(canOfferPurchaseSearch({ sources: [{ supports: ["reference", "vehicle-fitment"] }] })).toBe(true);
  });

  it("no confunde una fuente de precio con una referencia aplicable", () => {
    expect(canOfferPurchaseSearch({ sources: [{ supports: ["price"] }] })).toBe(false);
  });

  it("solo permite ofrecer referencias con fuente de aplicación actual", () => {
    expect(catalog.parts.filter(canOfferPurchaseSearch).map((part) => part.id))
      .toEqual(["vanos", "brida", "filtro", "valvetronic", "termostato", "disco"]);
  });
});
