export function supportsClaims(record, claims) {
  const supported = new Set((record?.sources || []).flatMap((source) => source?.supports || []));
  return claims.every((claim) => supported.has(claim));
}

export function canOfferPurchaseSearch(record) {
  return supportsClaims(record, ["reference", "vehicle-fitment"]);
}

