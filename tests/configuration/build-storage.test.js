import { describe, expect, it } from "vitest";
import { loadBuildState, saveBuildState } from "../../src/configuration/build-storage.js";

const parts = [{ id: "filtro" }, { id: "termostato" }];
const upgrades = [{ id: "up-conico" }];

function createStorage(initialValue = null) {
  const values = new Map();
  if (initialValue) values.set("webcocheoem.build.e87.v1", JSON.stringify(initialValue));
  return {
    getItem(key) { return values.get(key) || null; },
    setItem(key, value) { values.set(key, value); },
  };
}

describe("guardado local de la build", () => {
  it("guarda IDs, estado y checks de preparación para el vehículo elegido", () => {
    const storage = createStorage();
    const build = [
      { kind: "pieza", id: "filtro", nombre: "Filtro (serie)", status: "purchased", laborQuote: 86.45, repairReadiness: { vehicle: true, part: true, procedure: false, "tools-safety": true } },
      { kind: "upgrade", id: "up-conico", nombre: "Filtro cónico", status: "planned" },
    ];

    expect(saveBuildState(storage, "e87-118i-prelci", build)).toBe(true);
    expect(loadBuildState(storage, "e87-118i-prelci", parts, upgrades)).toEqual([
      { kind: "pieza", id: "filtro", status: "purchased", laborQuote: 86.45, repairReadiness: { vehicle: true, part: true, procedure: false, "tools-safety": true } },
      { kind: "upgrade", id: "up-conico", status: "planned", laborQuote: null, repairReadiness: { vehicle: false, part: false, procedure: false, "tools-safety": false } },
    ]);
    expect(loadBuildState(storage, "otro-coche", parts, upgrades)).toEqual([]);
  });

  it("descarta elementos desconocidos y tolera almacenamiento no disponible", () => {
    const storage = createStorage({
      vehicleId: "e87-118i-prelci",
      items: [
        { kind: "pieza", id: "filtro", status: "unknown" },
        { kind: "pieza", id: "no-existe", status: "planned" },
      ],
    });

    expect(loadBuildState(storage, "e87-118i-prelci", parts, upgrades)).toEqual([
      { kind: "pieza", id: "filtro", status: "planned", laborQuote: null, repairReadiness: { vehicle: false, part: false, procedure: false, "tools-safety": false } },
    ]);
    expect(loadBuildState(null, "e87-118i-prelci", parts, upgrades)).toEqual([]);
    expect(saveBuildState(null, "e87-118i-prelci", [])).toBe(false);
  });

  it("migra una build antigua sin lista de preparación y descarta claves desconocidas", () => {
    const storage = createStorage({
      vehicleId: "e87-118i-prelci",
      items: [{ kind: "pieza", id: "filtro", status: "planned", repairReadiness: { vehicle: true, invented: true } }],
    });

    expect(loadBuildState(storage, "e87-118i-prelci", parts, upgrades)[0].repairReadiness)
      .toEqual({ vehicle: true, part: false, procedure: false, "tools-safety": false });
  });
});
