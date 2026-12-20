import { currentPriceSources } from "../data/evidence.js";
export function estimatePriceRange(observedAmount, margin = 0.25) {
  if (!Number.isFinite(observedAmount) || observedAmount < 0) throw new TypeError("El precio observado debe ser un número no negativo.");
  if (!Number.isFinite(margin) || margin < 0 || margin >= 1) throw new RangeError("El margen debe estar entre 0 y 1.");
  return [Math.round(observedAmount*(1-margin)*100)/100, Math.round(observedAmount*(1+margin)*100)/100];
}
// WCO-408: precio caducado no entra en rangos ni totales.
export function currentPriceRange(record, now = new Date(), margin = 0.25) {
  const ranges = currentPriceSources(record, now).map((s) => estimatePriceRange(s.price.amount, margin));
  if (!ranges.length) return null;
  return ranges.reduce((t, r) => [Math.min(t[0], r[0]), Math.max(t[1], r[1])], ranges[0]);
}
