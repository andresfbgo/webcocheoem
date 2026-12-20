export function getItvBuildOptions(build) {
  if (!Array.isArray(build)) return [];

  return build
    .filter((item) => item && (item.kind === "pieza" || item.kind === "upgrade") && item.id && item.nombre)
    .map((item) => ({
      value: "build:" + item.kind + ":" + item.id,
      label: "Mi build · " + item.nombre,
    }));
}

export function resolveItvChangeSelection(selected, build, upgrades) {
  if (typeof selected !== "string" || !selected || selected === "other") return null;

  if (selected.startsWith("build:")) {
    const key = selected.slice("build:".length);
    const item = (Array.isArray(build) ? build : []).find((candidate) =>
      candidate && candidate.kind + ":" + candidate.id === key);
    return item ? { kind: "build", item } : null;
  }

  const item = (Array.isArray(upgrades) ? upgrades : []).find((candidate) => candidate?.id === selected);
  return item ? { kind: "upgrade", item } : null;
}

// WCO-422 · Coherencia asistente ITV ↔ build.
export const ITV_FIELD_LIMITS = { brand: 100, reference: 100, description: 1200 };
export function itvSelectionKey(selected) {
  if (typeof selected !== "string" || !selected || selected === "other") return null;
  return selected.startsWith("build:") ? selected.slice(6) : "upgrade:" + selected;
}
export function isItvDraftStale(draftKey, build, upgrades) {
  if (!draftKey) return false;
  if (draftKey.startsWith("upgrade:"))
    return !(Array.isArray(upgrades) ? upgrades : []).some((u) => u?.id === draftKey.slice(8));
  return !(Array.isArray(build) ? build : []).some((i) => i && i.kind + ":" + i.id === draftKey);
}
export function validateItvConsultation({ selected, build, upgrades, brand = "", reference = "", description = "" } = {}) {
  const errors = [], warnings = [];
  for (const [field, value] of [["brand", brand], ["reference", reference], ["description", description]]) {
    if (String(value).length > ITV_FIELD_LIMITS[field])
      errors.push(field + " supera " + ITV_FIELD_LIMITS[field] + " caracteres (" + String(value).length + ").");
  }
  if (!String(description).trim()) errors.push("description vacía.");
  const resolved = resolveItvChangeSelection(selected, build, upgrades);
  if (selected && selected !== "other" && !resolved)
    errors.push("El ítem consultado ya no está en la build; borrador invalidado.");
  if (resolved) {
    const name = String(resolved.item.nombre || "").toLowerCase();
    const desc = String(description).toLowerCase();
    const others = (Array.isArray(upgrades) ? upgrades : []).filter((u) =>
      u && u.id !== resolved.item.id && u.nombre && desc.includes(String(u.nombre).toLowerCase()));
    if (others.length && !desc.includes(name))
      warnings.push("La descripción parece de otro ítem (" + others.map((u) => u.nombre).join(", ") + "), no de " + resolved.item.nombre + ".");
  }
  return { ok: errors.length === 0, errors, warnings, resolved };
}
