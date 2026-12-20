import { describe, expect, it } from "vitest";
import { createEmptyRepairReadiness, getRepairReadinessProgress, normalizeRepairReadiness } from "../../src/repairs/readiness.js";

describe("preparación personal de una reparación", () => {
  it("empieza con todas las comprobaciones desmarcadas", () => {
    expect(createEmptyRepairReadiness()).toEqual({
      vehicle: false,
      part: false,
      procedure: false,
      "tools-safety": false,
    });
  });

  it("solo conserva las cuatro claves conocidas marcadas literalmente como true", () => {
    expect(normalizeRepairReadiness({ vehicle: true, part: 1, procedure: true, unknown: true }))
      .toEqual({ vehicle: true, part: false, procedure: true, "tools-safety": false });
  });

  it("cuenta el avance sin llamarlo validación técnica", () => {
    expect(getRepairReadinessProgress({ vehicle: true, part: true }))
      .toEqual({ completed: 2, total: 4, isComplete: false });
    expect(getRepairReadinessProgress({ vehicle: true, part: true, procedure: true, "tools-safety": true }).isComplete)
      .toBe(true);
  });
});
