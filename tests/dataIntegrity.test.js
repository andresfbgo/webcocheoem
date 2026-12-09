import { describe, expect, it } from "vitest";
import Ajv from "ajv";
import { readFileSync } from "node:fs";
import catalog from "../data/e87-n46b20b.json";
import schema from "../schemas/e87-n46b20b.schema.json";

const ajv = new Ajv({ allErrors: true, strict: true });
const validateCatalog = ajv.compile(schema);

describe("catálogo E87 N46B20B", () => {
  it("cumple el esquema y conserva el tamaño de la semilla validada", () => {
    expect(validateCatalog(catalog), ajv.errorsText(validateCatalog.errors)).toBe(true);
    expect(catalog.parts).toHaveLength(11);
    expect(catalog.upgrades).toHaveLength(6);
  });

  it("conserva las referencias correctas del N46B20B y excluye las incompatibles", () => {
    expect(catalog.parts.find((part) => part.id === "vanos")?.oem).toBe("11367560462");
    expect(catalog.parts.find((part) => part.id === "brida")?.oem).toBe("11537583666");
    const oemReferences = catalog.parts.map((part) => part.oem).join(" ");
    expect(oemReferences).not.toContain("11367585425");
    expect(oemReferences).not.toContain("11537519710");
  });

  it("mantiene el GLB binario, comprimido con Draco y por debajo de 15 MB", () => {
    const glb = readFileSync(new URL("../models/bmw-e87.glb", import.meta.url));
    expect(glb.subarray(0, 4).toString("ascii")).toBe("glTF");
    expect(glb.readUInt32LE(4)).toBe(2);
    expect(glb.length).toBeLessThan(15 * 1024 * 1024);
    const jsonLength = glb.readUInt32LE(12);
    const gltf = JSON.parse(glb.toString("utf8", 20, 20 + jsonLength).trim());
    expect(gltf.extensionsUsed).toContain("KHR_draco_mesh_compression");
  });
});
