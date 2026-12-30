import { normalizeRepairReadiness } from "../repairs/readiness.js";
import { normalizeLaborQuote } from "./build-budget.js";

export const BUILD_STORAGE_KEY = "webcocheoem.build.e87.v1";
export const BUILD_STATUSES = ["planned", "purchased", "installed"];

export function loadBuildState(storage, vehicleId, parts, upgrades) {
  if (!storage) return [];

  try {
    const saved = JSON.parse(storage.getItem(BUILD_STORAGE_KEY) || "null");
    if (saved?.vehicleId !== vehicleId || !Array.isArray(saved.items)) return [];

    const knownItems = new Set([
      ...parts.map((part) => "pieza:" + part.id),
      ...upgrades.map((upgrade) => "upgrade:" + upgrade.id),
    ]);

    return saved.items
      .filter((item) => item && knownItems.has(item.kind + ":" + item.id))
      .map((item) => ({
        kind: item.kind,
        id: item.id,
        status: BUILD_STATUSES.includes(item.status) ? item.status : "planned",
        repairReadiness: normalizeRepairReadiness(item.repairReadiness),
        laborQuote: normalizeLaborQuote(item.laborQuote),
      }));
  } catch {
    return [];
  }
}

export function saveBuildState(storage, vehicleId, items) {
  if (!storage) return false;

  try {
    storage.setItem(BUILD_STORAGE_KEY, JSON.stringify({
      vehicleId,
      items: items.map((item) => ({
        kind: item.kind,
        id: item.id,
        status: BUILD_STATUSES.includes(item.status) ? item.status : "planned",
        repairReadiness: normalizeRepairReadiness(item.repairReadiness),
        laborQuote: normalizeLaborQuote(item.laborQuote),
      })),
    }));
    return true;
  } catch {
    return false;
  }
}
