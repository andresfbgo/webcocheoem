export function normalizeLaborQuote(value) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) return null;

  const cents = Math.round(value * 100);
  return Number.isSafeInteger(cents) ? cents / 100 : null;
}

export function summarizeBuildBudget(items, getPartRange) {
  const list = Array.isArray(items) ? items : [];
  const summary = {
    itemCount: list.length,
    partsWithEstimate: 0,
    partsMissingEstimate: 0,
    partsLow: 0,
    partsHigh: 0,
    laborQuoteCount: 0,
    laborQuoteMissingCount: 0,
    laborQuoteTotal: 0,
  };

  for (const item of list) {
    const range = typeof getPartRange === "function" ? getPartRange(item) : null;
    if (Array.isArray(range)
      && range.length === 2
      && range.every((amount) => Number.isFinite(amount) && amount >= 0)
      && range[1] >= range[0]) {
      summary.partsWithEstimate += 1;
      summary.partsLow += range[0];
      summary.partsHigh += range[1];
    } else {
      summary.partsMissingEstimate += 1;
    }

    const laborQuote = normalizeLaborQuote(item.laborQuote);
    if (laborQuote === null) {
      summary.laborQuoteMissingCount += 1;
    } else {
      summary.laborQuoteCount += 1;
      summary.laborQuoteTotal += laborQuote;
    }
  }

  return summary;
}
