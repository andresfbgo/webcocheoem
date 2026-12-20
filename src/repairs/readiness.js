export const REPAIR_READINESS_STEPS = Object.freeze([
  Object.freeze({ id: "vehicle", label: "He confirmado la variante del coche en un catálogo BMW usando el VIN." }),
  Object.freeze({ id: "part", label: "He comprobado la referencia de la pieza y que la aplicación cubre esta variante." }),
  Object.freeze({ id: "procedure", label: "He conseguido el procedimiento de taller aplicable a esta operación y vehículo." }),
  Object.freeze({ id: "tools-safety", label: "He revisado las herramientas, consumibles y advertencias que exige ese procedimiento." }),
]);

export function createEmptyRepairReadiness() {
  return Object.fromEntries(REPAIR_READINESS_STEPS.map(({ id }) => [id, false]));
}

export function normalizeRepairReadiness(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return Object.fromEntries(REPAIR_READINESS_STEPS.map(({ id }) => [id, source[id] === true]));
}

export function getRepairReadinessProgress(value) {
  const checklist = normalizeRepairReadiness(value);
  const total = REPAIR_READINESS_STEPS.length;
  const completed = REPAIR_READINESS_STEPS.filter(({ id }) => checklist[id]).length;
  return { completed, total, isComplete: completed === total };
}
