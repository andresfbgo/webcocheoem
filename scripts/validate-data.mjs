// Esquema v3 + invariantes + manifiesto GLB (WCO-407) + presupuestos/cobertura (WCO-427).
import Ajv2020 from "ajv/dist/2020.js";
import fs from "node:fs";
import { findCatalogInvariantViolations, checkModelManifest } from "./catalog-invariants.mjs";
import { parseGlb } from "./glb-manifest.mjs";
import { checkBudgets, sourceCoverage, BUDGETS } from "./budgets.mjs";
const read=(p)=>fs.readFileSync(new URL(p,import.meta.url),"utf8");
const data=JSON.parse(read("../data/e87-n46b20b.json"));
const schema=JSON.parse(read("../schemas/e87-n46b20b.schema.json"));
const ajv=new Ajv2020({allErrors:true,strict:true});
const validate=ajv.compile(schema);
const schemaValid=validate(data);
const manifest=parseGlb(fs.readFileSync(new URL("../models/bmw-e87.glb",import.meta.url))).manifest;
// Peso inicial aprox. de fuente sin visor (index+css+main+application+datos)
const initialFiles=["../index.html","../src/ui/main.css","../src/main.js","../src/ui/application.js","../data/e87-n46b20b.json"];
const initialBytes=initialFiles.reduce((s,f)=>s+fs.statSync(new URL(f,import.meta.url)).size,0);
const errors=[...findCatalogInvariantViolations(data),...checkModelManifest(data,manifest),
  ...checkBudgets({initialBytes,manifest,catalog:data})];
const cov=sourceCoverage(data);
console.log(`Cobertura fuentes referencia+fitment: ${cov.covered}/${cov.total} · sin cubrir: ${cov.uncoveredIds.join(", ")||"ninguna"}`);
console.log(`GLB: ${manifest.bytes} B · ${manifest.triangleCount} tris · ${manifest.primitiveCount} primitivas · sombras ${manifest.shadowPrimitiveCount} · texturas ${manifest.textureCount} · VRAM est. ${manifest.vramBytesEstimate} B`);
console.log(`Peso inicial fuente sin visor (aprox.): ${initialBytes} B / presupuesto ${BUDGETS.initialBytesMax} B (verified:${BUDGETS.verified})`);
if(!schemaValid||errors.length){
  if(!schemaValid)console.error("El catálogo no cumple el esquema:",ajv.errorsText(validate.errors));
  errors.forEach((e)=>console.error("Invariante/presupuesto:",e));
  process.exitCode=1;
}else{
  console.log(`Catálogo válido: ${data.parts.length} piezas, ${data.upgrades.length} mejoras, ${(data.dtc||[]).length} DTC, ${(data.itvReforms||[]).length} reformas ITV, ${(data.diyGuides||[]).length} guías DIY, ${(data.etkReferences||[]).length} referencias ETK.`);
}
