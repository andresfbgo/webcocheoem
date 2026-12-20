// WCO-405 · Referencias OEM como objetos {reference, role, scope, verified}.
// Acepta también el string heredado para fixtures/tests antiguos.
export function oemReferences(part) {
  const oem = part?.oem;
  if (Array.isArray(oem)) return oem.filter((e) => e && typeof e.reference === "string");
  if (typeof oem === "string") {
    return (oem.match(/\d{11}/g) || []).map((reference, i) => ({
      reference, role: i === 0 ? "principal" : "alternativa", scope: null, verified: false,
    }));
  }
  return [];
}
export function primaryOem(part) {
  const refs = oemReferences(part);
  return (refs.find((e) => e.role === "principal") || refs[0])?.reference || null;
}
export function formatOem(part) {
  const refs = oemReferences(part);
  if (!refs.length) return "PENDIENTE_VIN_O_FUENTE";
  return refs.map((e) => (e.role === "alternativa" ? "alt. " : "") + e.reference).join(" · ");
}
