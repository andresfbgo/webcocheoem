import { describe, expect, it } from "vitest";
import { estimatePriceRange } from "../../src/pricing/estimate.js";

describe("rango orientativo de precio", () => {
  it("aplica el margen por defecto de más o menos 25 por ciento", () => {
    expect(estimatePriceRange(29.5)).toEqual([22.13, 36.88]);
  });

  it("permite un margen alternativo y rechaza valores inválidos", () => {
    expect(estimatePriceRange(100, 0.1)).toEqual([90, 110]);
    expect(() => estimatePriceRange(-1)).toThrow(TypeError);
    expect(() => estimatePriceRange(100, 1)).toThrow(RangeError);
  });
});

