export function estimatePriceRange(observedAmount, margin = 0.25) {
  if (!Number.isFinite(observedAmount) || observedAmount < 0) {
    throw new TypeError("El precio observado debe ser un número no negativo.");
  }
  if (!Number.isFinite(margin) || margin < 0 || margin >= 1) {
    throw new RangeError("El margen debe estar entre 0 y 1.");
  }

  return [
    Math.round(observedAmount * (1 - margin) * 100) / 100,
    Math.round(observedAmount * (1 + margin) * 100) / 100,
  ];
}

