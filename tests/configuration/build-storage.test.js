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
  it("guarda y recupera solo identificadores y estado para el vehículo elegido", () => {
    const storage = createStorage();
    const build = [
      { kind: "pieza", id: "filtro", nombre: "Filtro (serie)", status: "purchased" },
      { kind: "upgrade", id: "up-conico", nombre: "Filtro cónico", status: "planned" },
    ];

    expect(saveBuildState(storage, "e87-118i-prelci", build)).toBe(true);
    expect(loadBuildState(storage, "e87-118i-prelci", parts, upgrades)).toEqual([
      { kind: "pieza", id: "filtro", status: "purchased" },
      { kind: "upgrade", id: "up-conico", status: "planned" },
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
      { kind: "pieza", id: "filtro", status: "planned" },
    ]);
    expect(loadBuildState(null, "e87-118i-prelci", parts, upgrades)).toEqual([]);
    expect(saveBuildState(null, "e87-118i-prelci", [])).toBe(false);
  });
});
