// WCO-415 · Rayos X sin destruir estado de materiales.
export function dedupeMaterials(materials){ return [...new Set((materials||[]).filter(Boolean))]; }
export function snapshotMaterials(materials){
  return dedupeMaterials(materials).map((m)=>({material:m,transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite}));
}
export function applyXray(snapshot, on, opacity=0.22){
  snapshot.forEach((e)=>{ if(on){e.material.transparent=true;e.material.opacity=opacity;e.material.depthWrite=false;}
    else {e.material.transparent=e.transparent;e.material.opacity=e.opacity;e.material.depthWrite=e.depthWrite;} });
}
