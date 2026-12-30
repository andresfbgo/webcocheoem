import { describe, expect, it } from "vitest";
import { normalizeLaborQuote, summarizeBuildBudget } from "../../src/configuration/build-budget.js";

describe("presupuesto personal de mano de obra", () => {
  it("acepta importes finitos no negativos y conserva céntimos", () => {
    expect(normalizeLaborQuote(84.567)).toBe(84.57);
    expect(normalizeLaborQuote(0)).toBe(0);
    expect(normalizeLaborQuote(null)).toBeNull();
    expect(normalizeLaborQuote("84.50")).toBeNull();
    expect(normalizeLaborQuote(-1)).toBeNull();
    expect(normalizeLaborQuote(Number.POSITIVE_INFINITY)).toBeNull();
  });

  it("suma rangos de piezas y presupuestos introducidos por separado", () => {
    const items = [
      { id: "filtro", laborQuote: 25.5 },
      { id: "termostato", laborQuote: null },
      { id: "radiador", laborQuote: 0 },
    ];
    const ranges = { filtro: [20, 30], termostato: [40, 60], radiador: null };

    expect(summarizeBuildBudget(items, (item) => ranges[item.id])).toEqual({
      itemCount: 3,
      partsWithEstimate: 2,
      partsMissingEstimate: 1,
      partsLow: 60,
      partsHigh: 90,
      laborQuoteCount: 2,
      laborQuoteMissingCount: 1,
      laborQuoteTotal: 25.5,
    });
  });

  it("no cuenta rangos inválidos como estimaciones", () => {
    const summary = summarizeBuildBudget([
      { id: "bad-order", laborQuote: null },
      { id: "negative", laborQuote: null },
    ], (item) => item.id === "bad-order" ? [30, 20] : [-1, 5]);

    expect(summary.partsWithEstimate).toBe(0);
    expect(summary.partsMissingEstimate).toBe(2);
  });
});
