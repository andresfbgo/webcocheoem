// WCO-416 · Pins por id con ancla declarada; sin acoplamiento por índice.
export function pinPositionFor(part, realModel=false){
  if(!part) return null;
  const declared = realModel ? part.representation?.realModelPin : null;
  const pin = declared || part.pin;
  if(!Array.isArray(pin) || pin.length!==3 || !pin.every(Number.isFinite)) return null;
  // Sin ancla real declarada, el GLB va espejado en Z respecto al esquema.
  return declared ? [...pin] : [pin[0], pin[1], realModel ? -pin[2] : pin[2]];
}
export function layoutPinPositions(parts, realModel=false){
  const out=new Map();
  (parts||[]).forEach((p)=>{ const pos=pinPositionFor(p,realModel); if(pos) out.set(p.id,pos); });
  return out;
}
