const INBOUND_TYPES = new Set(["opening", "purchase", "return_in", "transfer_in", "adjustment_in"]);
const OUTBOUND_TYPES = new Set(["sale", "return_out", "transfer_out", "adjustment_out"]);

function quantityOf(movement) {
  const quantity = Number(movement?.quantity);
  return Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
}

export function summarizeStockMovements(movements) {
  const summary = { inbound: 0, outbound: 0, adjustments: 0 };

  for (const movement of Array.isArray(movements) ? movements : []) {
    const type = movement?.movement_type;
    const quantity = quantityOf(movement);

    if (INBOUND_TYPES.has(type)) summary.inbound += quantity;
    if (OUTBOUND_TYPES.has(type)) summary.outbound += quantity;
    if (type === "adjustment_in") summary.adjustments += quantity;
    if (type === "adjustment_out") summary.adjustments -= quantity;
  }

  return summary;
}
