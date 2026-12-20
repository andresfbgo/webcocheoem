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
