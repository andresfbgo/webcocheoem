import Ajv from "ajv";
import fs from "node:fs";

const data = JSON.parse(fs.readFileSync(new URL("../data/e87-n46b20b.json", import.meta.url), "utf8"));
const schema = JSON.parse(fs.readFileSync(new URL("../schemas/e87-n46b20b.schema.json", import.meta.url), "utf8"));
const ajv = new Ajv({ allErrors: true, strict: true });
const validate = ajv.compile(schema);
if (!validate(data)) {
  console.error("El catálogo no cumple el esquema:", ajv.errorsText(validate.errors, { separator: "\\n" }));
  process.exitCode = 1;
} else {
  console.log(`Catálogo válido: ${data.parts.length} piezas, ${data.upgrades.length} mejoras.`);
}
