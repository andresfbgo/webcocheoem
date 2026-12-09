const FORBIDDEN_OEM_REFERENCES = ["11367585425", "11537519710"];

export function findCatalogInvariantViolations(catalog) {
  const errors = [];
  const parts = Array.isArray(catalog?.parts) ? catalog.parts : [];
  const upgrades = Array.isArray(catalog?.upgrades) ? catalog.upgrades : [];
  const rules = Array.isArray(catalog?.compatibilityRules) ? catalog.compatibilityRules : [];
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
      if (supportsPrice && source.price && (source.price.market !== "ES" || source.price.currency !== "EUR")) {
        errors.push("El precio de " + part.id + " debe usar mercado ES y euros.");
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

  const ruleIds = new Set();
  for (const rule of rules) {
    if (ruleIds.has(rule.id)) errors.push("ID de regla de compatibilidad duplicado: " + rule.id);
    ruleIds.add(rule.id);
    if (rule.vehicleId !== catalog?.vehicle?.id) errors.push("Regla " + rule.id + " apunta a un vehículo distinto del catálogo.");
    const itemKeys = new Set();
    for (const item of rule.items || []) {
      const knownIds = item.kind === "pieza" ? partIds : item.kind === "upgrade" ? upgradeIds : new Set();
      const key = item.kind + ":" + item.id;
      if (itemKeys.has(key)) errors.push("Regla " + rule.id + " repite el elemento " + key + ".");
      itemKeys.add(key);
      if (!knownIds.has(item.id)) errors.push("Regla " + rule.id + " apunta a un elemento inexistente: " + key + ".");
    }
    const target = rule.recommendation?.target;
    if (!target || !itemKeys.has(target.kind + ":" + target.id)) {
      errors.push("La recomendación de " + rule.id + " debe actuar sobre uno de sus elementos.");
    }
    const replacement = rule.recommendation?.replacement;
    if (replacement) {
      const knownIds = replacement.kind === "pieza" ? partIds : replacement.kind === "upgrade" ? upgradeIds : new Set();
      if (!knownIds.has(replacement.id)) errors.push("Regla " + rule.id + " recomienda un elemento inexistente.");
    }
    if (!Array.isArray(rule.sources) || !rule.sources.some((source) => source.supports?.includes("compatibility"))) {
      errors.push("Regla " + rule.id + " necesita una fuente que respalde la compatibilidad.");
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

