export function extractOemReferences(value) {
  if (Array.isArray(value)) return [...new Set(value.map((e) => e?.reference).filter((r) => /^\d{11}$/.test(r || "")))];
  return [...new Set(String(value || "").match(/\b\d{7,14}\b/g) || [])];
}

export function buildRetailerSearchLinks(oem, partName) {
  const references = extractOemReferences(oem);
  return references.flatMap((reference) => {
    const query = "BMW " + reference + " " + String(partName || "").trim();
    return [
      {
        retailer: "AUTODOC",
        reference,
        url: "https://www.autodoc.es/repuestos/oem/" + encodeURIComponent(reference),
      },
      {
        retailer: "Amazon.es",
        reference,
        url: "https://www.amazon.es/s?" + new URLSearchParams({ k: query }),
      },
    ];
  });
}
