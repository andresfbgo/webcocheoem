// WCO-414 · Liberación GPU y límite de GLB del usuario.
export const USER_GLB_LIMITS = { maxBytes: 15*1024*1024, maxTriangles: 600000, verified: false,
  source: "límite provisional P1 WCO-414; ajustar con medición en móvil" };
export function validateUserGlb(file, limits = USER_GLB_LIMITS) {
  if (!file) return { ok:false, reason:"sin-archivo", message:"No se eligió ningún archivo .glb." };
  const name = String(file.name || "");
  if (name && !/\.glb$/i.test(name)) return { ok:false, reason:"extension", message:"Solo se acepta .glb (binario), no .gltf suelto." };
  if (Number.isFinite(file.size) && file.size > limits.maxBytes)
    return { ok:false, reason:"tamano", message:"GLB de "+file.size+" B supera el límite de "+limits.maxBytes+" B; rechazado antes de decodificar." };
  return { ok:true };
}
export function validateGlbTriangles(triangles, limits = USER_GLB_LIMITS) {
  return triangles <= limits.maxTriangles ? { ok:true }
    : { ok:false, reason:"triangulos", message:"GLB con "+triangles+" triángulos supera el límite de "+limits.maxTriangles+"." };
}
export function disposeObject(root) {
  const geometries=new Set(), materials=new Set(), textures=new Set(); let nodes=0;
  const visit=(o)=>{ if(!o) return; nodes++;
    if(o.geometry) geometries.add(o.geometry);
    const mats=Array.isArray(o.material)?o.material:(o.material?[o.material]:[]);
    mats.forEach((m)=>{ materials.add(m);
      Object.values(m).forEach((v)=>{ if(v && v.isTexture) textures.add(v); }); });
    (o.children||[]).forEach(visit); };
  if(root && typeof root.traverse==="function") root.traverse((o)=>visit({...o,children:[]}));
  else visit(root);
  textures.forEach((t)=>t.dispose&&t.dispose());
  materials.forEach((m)=>m.dispose&&m.dispose());
  geometries.forEach((g)=>g.dispose&&g.dispose());
  return { nodes, geometries:geometries.size, materials:materials.size, textures:textures.size };
}
