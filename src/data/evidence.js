// WCO-408 · Alcance y caducidad de fuentes.
// Política provisional (verified:false, cambiar aquí): precio vigente 90 días
// desde checkedAt salvo expiresAt explícito. Pendiente decisión de Andres.
export const PRICE_TTL_DAYS = 90;
export const PRICE_POLICY = { ttlDays: PRICE_TTL_DAYS, verified: false, source: "provisional P1 WCO-408; caducidad pendiente de decisión de Andres" };
function dayMs(d){ const t=Date.parse(String(d)+"T00:00:00Z"); return Number.isFinite(t)?t:null; }
export function sourceExpiry(source, ttlDays = PRICE_TTL_DAYS) {
  if (source?.price?.expiresAt) return source.price.expiresAt;
  if (source?.expiresAt) return source.expiresAt;
  const base = dayMs(source?.checkedAt);
  if (base === null || !Number.isFinite(ttlDays)) return null;
  return new Date(base + ttlDays * 86400000).toISOString().slice(0, 10);
}
export function isSourceCurrent(source, now = new Date(), ttlDays = PRICE_TTL_DAYS) {
  const expiry = sourceExpiry(source, ttlDays);
  if (!expiry) return false;
  const today = (now instanceof Date ? now : new Date(now)).toISOString().slice(0, 10);
  return today <= expiry; // vigente inclusive el día de caducidad
}
export function supportsClaims(record, claims) {
  const supported = new Set((record?.sources || []).flatMap((s) => s?.supports || []));
  return claims.every((c) => supported.has(c));
}
function scopeKey(source) {
  const s = source?.scope;
  if (!s) return null;
  return [s.vehicleId || "", s.variant || ""].join("|");
}
// Compra solo si referencia y fitment cubren la MISMA variante/vehículo.
// Fuentes heredadas sin scope solo autorizan si ninguna declara scope.
export function canOfferPurchaseSearch(record, vehicleId = null) {
  if (typeof vehicleId !== "string") vehicleId = null; // seguro ante Array.filter
  const sources = record?.sources || [];
  const ref = sources.filter((s) => s.supports?.includes("reference"));
  const fit = sources.filter((s) => s.supports?.includes("vehicle-fitment"));
  if (!ref.length || !fit.length) return false;
  return ref.some((r) => fit.some((f) => {
    const rk = scopeKey(r), fk = scopeKey(f);
    if (vehicleId && ((r.scope?.vehicleId && r.scope.vehicleId !== vehicleId) || (f.scope?.vehicleId && f.scope.vehicleId !== vehicleId))) return false;
    if (rk === null && fk === null) return true;
    return rk !== null && rk === fk;
  }));
}
export function currentPriceSources(record, now = new Date()) {
  return (record?.sources || []).filter((s) => s.supports?.includes("price") && s.price && isSourceCurrent(s, now));
}
export function expiredPriceSources(record, now = new Date()) {
  return (record?.sources || []).filter((s) => s.supports?.includes("price") && s.price && !isSourceCurrent(s, now));
}
