// BORRADOR P0 (WCO-401/402/404/406/421). No integrado en main sin decisión de Andres.
//
// Lista negra POR VEHÍCULO: una referencia prohibida como fitment del piloto
// puede ser válida en otro vehículo (p. ej. 31316786005 en E90) y no debe
// bloquearse globalmente. Cada entrada lleva motivo y estado de confirmación.
export const FORBIDDEN_OEM_BY_VEHICLE = {
  "bmw-e87-118i-pre-lci": [
    { reference: "11367585425", estado: "confirmada", motivo: "VANOS de N52 (6 cilindros); no aplica al N46B20B del 118i Pre-LCI UF31/UF32." },
    { reference: "11537519710", estado: "confirmada", motivo: "Brida trasera de culata de M54 (6 cilindros); no aplica al N46B20B del 118i Pre-LCI UF31/UF32." },
    { reference: "31316786005", estado: "confirmada", motivo: "Amortiguador delantero de E90 estándar; no es fitment del E87 118i Pre-LCI UF31/UF32 (corregido 2026-12-14)." },
    { reference: "34116854997", estado: "confirmada", motivo: "Disco 292x22 de E87 LCI/120i; no intercambiable con el 284x22 del 118i Pre-LCI UF31/UF32." },
    { reference: "13627525014", estado: "confirmada", motivo: "Sensor CMP de LCI/6 cilindros; purgado de UF31 (auditoría Gemini 2026-12-15)." },
    { reference: "13627809334", estado: "confirmada", motivo: "Sensor CKP de diésel M47; no aplica al N46B20B gasolina." },
    // Séptima: consta en el sprint pre-reset (fase1/LOG_VERIFICACION) pero NO se
    // localizó en ~/memory/topics/webcocheoem.md al verificarla el 2026-12-20.
    // Se bloquea por precaución para el piloto y queda pendiente de que Andres
    // confirme referencia y motivo técnico; no se inventa el motivo.
    { reference: "34116771868", estado: "pendiente-confirmar-andres", motivo: "Séptima referencia registrada en el sprint pre-reset-dic22; no localizada en la memoria del proyecto y motivo técnico sin confirmar por Andres." },
  ],
};

const PENDING_OEM = "PENDIENTE_VIN_O_FUENTE";
const ITV_ESTADOS = ["sin-reforma", "reforma-documentable", "reforma-con-proyecto", "no-apto-via-publica", "en-revision-sin-fuente"];

function extractReferences(value) {
  if (Array.isArray(value)) return value.map((e) => e?.reference).filter(Boolean);
  return String(value || "").match(/\d{11}/g) || [];
}
const PIN_BOUNDS = [[-2.3, 2.3], [0, 1.6], [-1, 1]];
function checkPin(pin, label, errors) {
  if (!Array.isArray(pin) || pin.length !== 3) { errors.push("Pin inválido en " + label); return; }
  pin.forEach((v, i) => { if (!Number.isFinite(v) || v < PIN_BOUNDS[i][0] || v > PIN_BOUNDS[i][1])
    errors.push("Pin fuera de la caja del coche en " + label + " eje " + i + ": " + v); });
}

function checkSources(record, ownerLabel, errors) {
  for (const source of record.sources || []) {
    const supportsPrice = source.supports?.includes("price");
    if (supportsPrice && (!source.price || !Number.isFinite(source.price.amount) || !source.price.currency)) {
      errors.push("Fuente de precio incompleta en " + ownerLabel + ": falta importe o moneda.");
    }
    if (supportsPrice && source.price && (source.price.market !== "ES" || source.price.currency !== "EUR")) {
      errors.push("El precio de " + ownerLabel + " debe usar mercado ES y euros.");
    }
    if (source.checkedAt && new Date(source.checkedAt + "T00:00:00Z").toISOString().slice(0,10) !== source.checkedAt) {
      errors.push("Fuente con checkedAt no es fecha real en " + ownerLabel + ": " + source.checkedAt);
    }
    if (source.checkedAt && source.checkedAt > new Date().toISOString().slice(0, 10)) {
      errors.push("Fuente con checkedAt futuro en " + ownerLabel + ": " + source.checkedAt);
    }
  }
}

export function findCatalogInvariantViolations(catalog) {
  const errors = [];
  const parts = Array.isArray(catalog?.parts) ? catalog.parts : [];
  const upgrades = Array.isArray(catalog?.upgrades) ? catalog.upgrades : [];
  const rules = Array.isArray(catalog?.compatibilityRules) ? catalog.compatibilityRules : [];
  const dtc = Array.isArray(catalog?.dtc) ? catalog.dtc : [];
  const itvReforms = Array.isArray(catalog?.itvReforms) ? catalog.itvReforms : [];
  const diyGuides = Array.isArray(catalog?.diyGuides) ? catalog.diyGuides : [];
  const etkReferences = Array.isArray(catalog?.etkReferences) ? catalog.etkReferences : [];
  const vehicleId = catalog?.vehicle?.id;
  const forbidden = FORBIDDEN_OEM_BY_VEHICLE[vehicleId] || [];
  const partIds = new Set();
  const partNumbers = new Set();

  for (const part of parts) {
    if (partIds.has(part.id)) errors.push("ID de pieza duplicado: " + part.id);
    partIds.add(part.id);
    if (partNumbers.has(part.n)) errors.push("Número de pin duplicado: " + part.n);
    partNumbers.add(part.n);
    for (const reference of extractReferences(part.oem)) {
      const hit = forbidden.find((entry) => entry.reference === reference);
      if (hit) {
        errors.push(
          "Referencia OEM prohibida " + reference + " en " + part.id +
          " para el vehículo " + vehicleId + ": " + hit.motivo +
          (hit.estado !== "confirmada" ? " [estado: " + hit.estado + "]" : ""),
        );
      }
    }
    const oemList = Array.isArray(part.oem) ? part.oem : [];
    const principals = oemList.filter((e) => e.role === "principal");
    if (oemList.length && principals.length !== 1)
      errors.push("Pieza " + part.id + " debe tener exactamente una referencia principal.");
    if (new Set(oemList.map((e) => e.reference)).size !== oemList.length)
      errors.push("Pieza " + part.id + " repite referencias OEM.");
    if (part.oemStatus === "pendiente-vin-o-fuente" && oemList.length)
      errors.push("Pieza " + part.id + " pendiente de VIN/fuente no puede mostrar OEM comprable.");
    if (!oemList.length && part.oemStatus !== "pendiente-vin-o-fuente")
      errors.push("Pieza " + part.id + " sin OEM debe llevar oemStatus pendiente-vin-o-fuente.");
    for (const entry of oemList) if (entry.verified && part.oemStatus !== "verificado")
      errors.push("Pieza " + part.id + " marca " + entry.reference + " verified sin oemStatus verificado.");
    checkPin(part.pin, part.id, errors);
    if (part.representation?.realModelPin) checkPin(part.representation.realModelPin, part.id + " (realModelPin)", errors);
    if (part.oemStatus === "verificado") {
      const supported = new Set((part.sources || []).flatMap((source) => source.supports || []));
      if (!supported.has("reference") || !supported.has("vehicle-fitment")) {
        errors.push("Pieza " + part.id + " marcada verificada sin fuentes de referencia y fitment.");
      }
    }
    checkSources(part, part.id, errors);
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
    checkSources(upgrade, upgrade.id, errors);
  }

  const ruleIds = new Set();
  for (const rule of rules) {
    if (ruleIds.has(rule.id)) errors.push("ID de regla de compatibilidad duplicado: " + rule.id);
    ruleIds.add(rule.id);
    if (rule.vehicleId !== vehicleId) errors.push("Regla " + rule.id + " apunta a un vehículo distinto del catálogo.");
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

  // Contrato de entidades (borrador WCO-406/421): sin volumen importado.
  const dtcCodes = new Set();
  for (const entry of dtc) {
    if (dtcCodes.has(entry.code)) errors.push("Código DTC duplicado: " + entry.code);
    dtcCodes.add(entry.code);
    for (const rel of entry.relatedParts || []) {
      if (!partIds.has(rel.partId)) errors.push("DTC " + entry.id + " relatedParts apunta a pieza inexistente: " + rel.partId);
      if (rel.role !== "sin-determinar" && !rel.verified)
        errors.push("DTC " + entry.id + " declara rol " + rel.role + " sin verificar (fuente obligatoria).");
    }
    if ((entry.triage?.ordenComprobacion || []).length &&
        !(entry.sources || []).some((source) => source.supports?.includes("dtc")))
      errors.push("DTC " + entry.id + " declara orden de comprobación sin fuente DTC.");
    for (const partId of entry.relatedPartIds || []) {
      if (!partIds.has(partId)) errors.push("DTC " + entry.id + " apunta a pieza inexistente: " + partId);
    }
    if (entry.estado === "verificado" &&
        !(entry.sources || []).some((source) => source.supports?.includes("dtc"))) {
      errors.push("DTC " + entry.id + " verificado sin fuente que respalde el DTC.");
    }
    checkSources(entry, entry.id, errors);
  }

  for (const reform of itvReforms) {
    if (!ITV_ESTADOS.includes(reform.estado)) {
      errors.push("Reforma ITV " + reform.id + " con estado fuera de los 5 estados: " + reform.estado);
    }
    if (reform.estado !== "en-revision-sin-fuente") {
      if (!reform.manual?.reformasVersion || !reform.manual?.procedimientoVersion) {
        errors.push("Reforma ITV " + reform.id + " con dictamen sin versión de manual.");
      }
      if (!(reform.sources || []).some((source) => source.supports?.includes("itv"))) {
        errors.push("Reforma ITV " + reform.id + " con dictamen sin fuente ITV.");
      }
    }
    if (reform.upgradeId && !upgradeIds.has(reform.upgradeId)) {
      errors.push("Reforma ITV " + reform.id + " apunta a mejora inexistente: " + reform.upgradeId);
    }
    checkSources(reform, reform.id, errors);
  }

  for (const guide of diyGuides) {
    for (const partId of guide.partIds || []) {
      if (!partIds.has(partId)) errors.push("Guía DIY " + guide.id + " apunta a pieza inexistente: " + partId);
    }
    for (const torque of guide.torqueSpecs || []) {
      if (typeof torque.valueNm === "number" &&
          !(torque.sources || []).some((source) => source.supports?.includes("torque"))) {
        errors.push("Guía DIY " + guide.id + " declara par «" + torque.label + "» sin fuente de par.");
      }
    }
    checkSources(guide, guide.id, errors);
  }

  for (const etk of etkReferences) {
    const hit = forbidden.find((entry) => entry.reference === etk.reference);
    if (hit) {
      errors.push(
        "Referencia ETK prohibida " + etk.reference + " en " + etk.id +
        " para el vehículo " + vehicleId + ": " + hit.motivo,
      );
    }
    if (etk.partId && !partIds.has(etk.partId)) {
      errors.push("Referencia ETK " + etk.id + " apunta a pieza inexistente: " + etk.partId);
    }
    if (!(etk.sources || []).some((source) => source.supports?.includes("etk"))) {
      errors.push("Referencia ETK " + etk.id + " sin fuente de diagrama ETK.");
    }
    checkSources(etk, etk.id, errors);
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

// WCO-407/430: manifiesto declarado vs GLB real parseado.
export function checkModelManifest(catalog, actualManifest) {
  const errors = []; const declared = catalog?.model3d?.manifest;
  if (!declared) return ["model3d sin manifiesto (WCO-407)."];
  for (const key of ["glbSha256","bytes","nodeCount","meshCount","primitiveCount","triangleCount","textureCount","vramBytesEstimate"])
    if (declared[key] !== actualManifest[key])
      errors.push("Manifiesto " + key + " declarado " + declared[key] + " != GLB real " + actualManifest[key] + " (actualizar manifiesto).");
  for (const node of declared.interactiveNodes || [])
    if (!actualManifest.interactiveNodes.includes(node) && node !== "se87_hood")
      errors.push("Nodo interactivo declarado inexistente en GLB: " + node);
  if ((declared.textures || []).length !== actualManifest.textureCount)
    errors.push("Inventario de texturas incompleto: " + (declared.textures||[]).length + " != " + actualManifest.textureCount);
  return errors;
}
