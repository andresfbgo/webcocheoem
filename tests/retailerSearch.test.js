import { describe, expect, it } from "vitest";
import { buildRetailerSearchLinks, extractOemReferences } from "../src/commerce/retailer-search.js";

describe("búsqueda externa por referencia OEM", () => {
  it("extrae referencias principales y alternativas sin duplicados", () => {
    expect(extractOemReferences("13717536594 · alt. 13717543163 · 13717536594"))
      .toEqual(["13717536594", "13717543163"]);
  });

  it("crea búsquedas exactas en AUTODOC y Amazon para cada referencia", () => {
    const links = buildRetailerSearchLinks("11367560462", "Actuador VANOS");
    expect(links).toHaveLength(2);
    expect(links[0]).toMatchObject({
      retailer: "AUTODOC",
      url: "https://www.autodoc.es/repuestos/oem/11367560462",
    });
    expect(links[1].retailer).toBe("Amazon.es");
    expect(new URL(links[1].url).searchParams.get("k"))
      .toBe("BMW 11367560462 Actuador VANOS");
  });

  it("no inventa enlaces cuando la ficha no contiene una referencia numérica", () => {
    expect(buildRetailerSearchLinks("sin referencia OEM", "Pieza"))
      .toEqual([]);
  });
});
