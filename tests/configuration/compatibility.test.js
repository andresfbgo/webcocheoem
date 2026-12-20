import { describe, expect, it } from "vitest";
import { evaluateBuildRules } from "../../src/configuration/evaluate-rules.js";

const rule = {
  id: "test-filter-conflict",
  vehicleId: "bmw-e87-118i-pre-lci",
  type: "incompatible",
  items: [
    { kind: "pieza", id: "filtro" },
    { kind: "upgrade", id: "up-conico" },
  ],
  explanation: "Conflicto sintético de prueba.",
  recommendation: {
    action: "remove",
    target: { kind: "pieza", id: "filtro" },
    text: "Quitar la pieza de serie si el kit verificado la sustituye.",
  },
  sources: [{ label: "Fuente de prueba", url: "https://example.invalid/rule", checkedAt: "2026-12-09", supports: ["compatibility"] }],
};

describe("evaluación de reglas de configuración", () => {
  it("activa una regla solo cuando están todos sus elementos", () => {
    const build = [
      { kind: "pieza", id: "filtro" },
      { kind: "upgrade", id: "up-conico" },
    ];
    expect(evaluateBuildRules([rule], build, rule.vehicleId)).toEqual([rule]);
    expect(evaluateBuildRules([rule], build.slice(0, 1), rule.vehicleId)).toEqual([]);
  });

  it("no activa reglas para otro vehículo ni altera la build", () => {
    const build = [
      { kind: "pieza", id: "filtro" },
      { kind: "upgrade", id: "up-conico" },
    ];
    const snapshot = structuredClone(build);
    expect(evaluateBuildRules([rule], build, "otro-vehiculo")).toEqual([]);
    expect(build).toEqual(snapshot);
  });

  it("trata las reglas ausentes como falta de evaluación, no como compatibilidad", () => {
    expect(evaluateBuildRules([], [{ kind: "pieza", id: "filtro" }], rule.vehicleId)).toEqual([]);
    expect(evaluateBuildRules(null, [{ kind: "pieza", id: "filtro" }], rule.vehicleId)).toEqual([]);
  });
});
