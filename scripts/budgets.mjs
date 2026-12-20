// WCO-427 · Presupuestos provisionales (verified:false) hasta que Andres fije cifras.
export const BUDGETS = { verified:false,
  source:"provisional P1 WCO-427 sobre medición 2026-12-20; Andres puede ajustarlos",
  initialBytesMax: 400000, glbBytesMax: 3000000, glbTrianglesMax: 300000, glbPrimitivesMax: 300,
  minPartsWithReferenceAndFitment: 6 };
export function sourceCoverage(catalog){
  const parts=catalog?.parts||[];
  const covered=parts.filter((p)=>{const s=new Set((p.sources||[]).flatMap((x)=>x.supports||[]));
    return s.has("reference")&&s.has("vehicle-fitment");});
  return { total:parts.length, covered:covered.length,
    uncoveredIds:parts.filter((p)=>!covered.includes(p)).map((p)=>p.id),
    ratio:parts.length?covered.length/parts.length:0 };
}
export function checkBudgets({initialBytes=null,manifest=null,catalog=null}={},budgets=BUDGETS){
  const errors=[];
  if(initialBytes!==null&&initialBytes>budgets.initialBytesMax)
    errors.push(`Peso inicial ${initialBytes} B > presupuesto ${budgets.initialBytesMax} B`);
  if(manifest){ if(manifest.bytes>budgets.glbBytesMax)errors.push(`GLB ${manifest.bytes} B > ${budgets.glbBytesMax} B`);
    if(manifest.triangleCount>budgets.glbTrianglesMax)errors.push(`GLB ${manifest.triangleCount} tris > ${budgets.glbTrianglesMax}`);
    if(manifest.primitiveCount>budgets.glbPrimitivesMax)errors.push(`GLB ${manifest.primitiveCount} primitivas > ${budgets.glbPrimitivesMax}`); }
  if(catalog){ const cov=sourceCoverage(catalog);
    if(cov.covered<budgets.minPartsWithReferenceAndFitment)
      errors.push(`Cobertura de fuentes ${cov.covered} < mínimo ${budgets.minPartsWithReferenceAndFitment} (sin cubrir: ${cov.uncoveredIds.join(", ")})`); }
  return errors;
}
