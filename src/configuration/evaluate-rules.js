function itemKey(item) {
  return item && typeof item.kind === "string" && typeof item.id === "string"
    ? item.kind + ":" + item.id
    : null;
}

export function evaluateBuildRules(rules, build, vehicleId) {
  const installed = new Set((Array.isArray(build) ? build : []).map(itemKey).filter(Boolean));
  if (!Array.isArray(rules)) return [];

  return rules.filter((rule) => {
    if (!rule || rule.vehicleId !== vehicleId || !Array.isArray(rule.items) || rule.items.length < 2) return false;
    return rule.items.every((item) => {
      const key = itemKey(item);
      return key !== null && installed.has(key);
    });
  });
}
