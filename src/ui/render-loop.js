// WCO-410 · Control puro de render: pausa fuera de pantalla / pestaña oculta.
export function shouldRender({ visible = true, documentHidden = false, dirty = true, animating = false } = {}) {
  if (!visible || documentHidden) return false;
  return Boolean(dirty || animating);
}
export function pinBobOffset(timeSeconds, index, reducedMotion) {
  return reducedMotion ? 0 : Math.sin(timeSeconds * 2 + index) * 0.012;
}
export function pixelRatioFor({ devicePixelRatio = 1, hardwareConcurrency = 8, deviceMemory = null } = {}) {
  const modest = hardwareConcurrency <= 4 || (deviceMemory !== null && deviceMemory <= 4);
  return Math.min(devicePixelRatio || 1, modest ? 1.5 : 2);
}
export class RenderGate {
  constructor(){ this.visible=true; this.documentHidden=false; this.dirty=true; this.animating=false; this.frames=0; }
  set(patch){ Object.assign(this, patch); }
  tick(){ if(!shouldRender(this)) return false; this.frames++; this.dirty=false; return true; }
}
