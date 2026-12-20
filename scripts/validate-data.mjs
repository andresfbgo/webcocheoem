// BORRADOR P0 (WCO-404): esquema v3 draft 2020-12 ($defs/$ref, $id).
import Ajv2020 from "ajv/dist/2020.js";
import fs from "node:fs";
import { findCatalogInvariantViolations } from "./catalog-invariants.mjs";

const data = JSON.parse(fs.readFileSync(new URL("../data/e87-n46b20b.json", import.meta.url), "utf8"));
const schema = JSON.parse(fs.readFileSync(new URL("../schemas/e87-n46b20b.schema.json", import.meta.url), "utf8"));
const ajv = new Ajv2020({ allErrors: true, strict: true });
const validate = ajv.compile(schema);
const schemaValid = validate(data);
const invariantErrors = findCatalogInvariantViolations(data);

if (!schemaValid || invariantErrors.length) {
  if (!schemaValid) console.error("El catálogo no cumple el esquema:", ajv.errorsText(validate.errors));
  for (const error of invariantErrors) console.error("Invariante de catálogo:", error);
  process.exitCode = 1;
} else {
  const withSources = data.parts.filter((part) => (part.sources || []).length > 0).length;
  console.log(
    "Catálogo válido: " + data.parts.length + " piezas (" + withSources + " con fuente), " +
    data.upgrades.length + " mejoras, " + (data.dtc || []).length + " DTC, " +
    (data.itvReforms || []).length + " reformas ITV, " + (data.diyGuides || []).length +
    " guías DIY, " + (data.etkReferences || []).length + " referencias ETK.",
  );
}
