const finiteNumber = (value) => value !== "" && value !== null && value !== undefined && Number.isFinite(Number(value));

export function validateInventoryLines(lines) {
  if (!Array.isArray(lines) || lines.length === 0) return "Ajoutez au moins une ligne d’inventaire.";
  const seen = new Set();
  for (const line of lines) {
    if (!line?.product_id) return "Chaque ligne d’inventaire doit avoir un article.";
    if (seen.has(line.product_id)) return "Un article ne peut apparaître qu’une seule fois dans un inventaire.";
    seen.add(line.product_id);
    if (!finiteNumber(line.quantity) || Number(line.quantity) < 0) return "La quantité comptée doit être un nombre positif ou nul.";
  }
  return null;
}

export function validateTransferDraft(sourceWarehouseId, destinationWarehouseId, lines) {
  if (!sourceWarehouseId || !destinationWarehouseId) return "Sélectionnez les entrepôts source et destination.";
  if (sourceWarehouseId === destinationWarehouseId) return "Les entrepôts source et destination doivent être différents.";
  if (!Array.isArray(lines) || lines.length === 0) return "Ajoutez au moins une ligne au transfert.";
  const seen = new Set();
  for (const line of lines) {
    if (!line?.product_id) return "Chaque ligne du transfert doit avoir un article.";
    if (seen.has(line.product_id)) return "Un article ne peut apparaître qu’une seule fois dans un transfert.";
    seen.add(line.product_id);
    if (!finiteNumber(line.quantity) || Number(line.quantity) <= 0) return "La quantité transférée doit être supérieure à zéro.";
    if (line.unit_price !== undefined && line.unit_price !== null && line.unit_price !== "" && (!finiteNumber(line.unit_price) || Number(line.unit_price) < 0)) return "Le coût unitaire doit être un nombre positif ou nul.";
  }
  return null;
}

export function validateTransferReceipt(receipts, transferItems) {
  if (!Array.isArray(receipts) || receipts.length === 0) return "Saisissez au moins une quantité réceptionnée.";
  const byId = new Map((transferItems || []).map((item) => [item.id, item]));
  const seen = new Set();
  for (const receipt of receipts) {
    if (!receipt?.item_id || !byId.has(receipt.item_id)) return "Une ligne réceptionnée ne correspond pas à ce transfert.";
    if (seen.has(receipt.item_id)) return "Une ligne de transfert ne peut être réceptionnée qu’une seule fois par opération.";
    seen.add(receipt.item_id);
    const item = byId.get(receipt.item_id);
    const remaining = Number(item.quantity) - Number(item.received_quantity || 0);
    if (!finiteNumber(receipt.quantity) || Number(receipt.quantity) <= 0) return "La quantité réceptionnée doit être supérieure à zéro.";
    if (Number(receipt.quantity) > remaining) return "La quantité réceptionnée dépasse la quantité restante à recevoir.";
  }
  return null;
}
