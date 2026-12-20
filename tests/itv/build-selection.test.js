import { describe, expect, it } from "vitest";
import { getItvBuildOptions, resolveItvChangeSelection } from "../../src/itv/build-selection.js";

describe("selección de elementos de Mi build para consultar ITV", () => {
  const build = [
    { kind: "pieza", id: "filtro", nombre: "Filtro de aire (serie)" },
    { kind: "upgrade", id: "up-panel", nombre: "Filtro de alto flujo tipo panel" },
  ];
  const upgrades = [{ id: "up-panel", nombre: "Filtro de alto flujo tipo panel" }];

  it("crea opciones identificables para piezas y modificaciones de la build", () => {
    expect(getItvBuildOptions(build)).toEqual([
      { value: "build:pieza:filtro", label: "Mi build · Filtro de aire (serie)" },
      { value: "build:upgrade:up-panel", label: "Mi build · Filtro de alto flujo tipo panel" },
    ]);
  });

  it("resuelve solo opciones actuales de la build o modificaciones conocidas", () => {
    expect(resolveItvChangeSelection("build:pieza:filtro", build, upgrades))
      .toEqual({ kind: "build", item: build[0] });
    expect(resolveItvChangeSelection("up-panel", build, upgrades))
      .toEqual({ kind: "upgrade", item: upgrades[0] });
    expect(resolveItvChangeSelection("build:pieza:eliminado", build, upgrades)).toBeNull();
    expect(resolveItvChangeSelection("other", build, upgrades)).toBeNull();
  });
});
