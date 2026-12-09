const FORBIDDEN_OEM_REFERENCES = ["11367585425", "11537519710"];

export function findCatalogInvariantViolations(catalog) {
  const errors = [];
  const parts = Array.isArray(catalog?.parts) ? catalog.parts : [];
  const upgrades = Array.isArray(catalog?.upgrades) ? catalog.upgrades : [];
  const partIds = new Set();

  for (const part of parts) {
    if (partIds.has(part.id)) errors.push("ID de pieza duplicado: " + part.id);
    partIds.add(part.id);
    for (const reference of FORBIDDEN_OEM_REFERENCES) {
      if (String(part.oem || "").includes(reference)) errors.push("Referencia OEM prohibida " + reference + " en " + part.id);
    }
    for (const source of part.sources || []) {
      const supportsPrice = source.supports?.includes("price");
      if (supportsPrice && (!source.price || !Number.isFinite(source.price.amount) || !source.price.currency)) {
        errors.push("Fuente de precio incompleta en " + part.id + ": falta importe o moneda.");
      }
    }
  }

  const upgradeIds = new Set();
  for (const upgrade of upgrades) {
    if (upgradeIds.has(upgrade.id)) errors.push("ID de mejora duplicado: " + upgrade.id);
    upgradeIds.add(upgrade.id);
    if (upgrade.pieza === null) {
      if (typeof upgrade.piezaTxt !== "string" || !upgrade.piezaTxt.trim()) {
        errors.push("Mejora " + upgrade.id + " sin pieza necesita piezaTxt.");
      }
    } else if (!partIds.has(upgrade.pieza)) {
      errors.push("Mejora " + upgrade.id + " apunta a pieza inexistente: " + upgrade.pieza);
    }
  }

  if (catalog?.vehicle?.variant !== "Pre-LCI") {
    errors.push("El vehículo piloto debe seguir identificado como Pre-LCI.");
  }
  if (String(catalog?.model3d?.sourceVariant || "").includes("LCI")
      && catalog?.model3d?.usage !== "visual-only") {
    errors.push("El modelo LCI solo puede usarse como visual-only para este piloto Pre-LCI.");
  }

  return errors;
}
