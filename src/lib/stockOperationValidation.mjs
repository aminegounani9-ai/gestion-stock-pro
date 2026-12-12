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
  if (!Array.isArray(transferItems) || transferItems.length === 0) return "Les lignes du transfert sont indisponibles ou invalides.";

  const byId = new Map();
  for (const item of transferItems) {
    if (!item?.id || byId.has(item.id)) return "Les lignes du transfert contiennent une référence invalide ou dupliquée.";
    if (!finiteNumber(item.quantity) || Number(item.quantity) <= 0) return "Une quantité prévue du transfert est invalide.";
    const received = item.received_quantity === null || item.received_quantity === undefined || item.received_quantity === "" ? 0 : Number(item.received_quantity);
    if (!Number.isFinite(received) || received < 0 || received > Number(item.quantity)) {
      return "Une quantité déjà réceptionnée du transfert est invalide.";
    }
    byId.set(item.id, { quantity: Number(item.quantity), received });
  }

  const seen = new Set();
  for (const receipt of receipts) {
    if (!receipt?.item_id || !byId.has(receipt.item_id)) return "Une ligne réceptionnée ne correspond pas à ce transfert.";
    if (seen.has(receipt.item_id)) return "Une ligne de transfert ne peut être réceptionnée qu’une seule fois par opération.";
    seen.add(receipt.item_id);
    const item = byId.get(receipt.item_id);
    const remaining = item.quantity - item.received;
    if (!finiteNumber(receipt.quantity) || Number(receipt.quantity) <= 0) return "La quantité réceptionnée doit être supérieure à zéro.";
    if (Number(receipt.quantity) > remaining) return "La quantité réceptionnée dépasse la quantité restante à recevoir.";
  }
  return null;
}

export function validateReturnLines(lines) {
  if (!Array.isArray(lines) || lines.length === 0) return "Ajoutez au moins une ligne valide.";
  const seen = new Set();
  for (const line of lines) {
    if (!line?.product_id) return "Chaque ligne doit avoir un article.";
    if (seen.has(line.product_id)) return "Un article ne peut apparaître qu’une seule fois dans un retour.";
    seen.add(line.product_id);
    if (!finiteNumber(line.quantity) || Number(line.quantity) <= 0) return "La quantité retournée doit être supérieure à zéro.";
    if (line.unit_price !== undefined && line.unit_price !== null && line.unit_price !== "" && (!finiteNumber(line.unit_price) || Number(line.unit_price) < 0)) return "Le prix unitaire doit être un nombre positif ou nul.";
  }
  return null;
}
export function validatePositiveAmount(value, label = "Le montant") {
  if (!finiteNumber(value) || Number(value) <= 0) return label + " doit être un nombre strictement supérieur à zéro.";
  return null;
}
export function validateOptionalNonNegative(value, label = "La valeur") {
  if (value === "" || value === null || value === undefined) return null;
  if (!finiteNumber(value) || Number(value) < 0) return label + " doit être un nombre positif ou nul.";
  return null;
}
export function validateLotDraft(quantity, unitCost, manufactureDate, expiryDate) {
  if (!finiteNumber(quantity) || Number(quantity) <= 0) return "La quantité du lot doit être supérieure à zéro.";
  const costError = validateOptionalNonNegative(unitCost, "Le coût unitaire");
  if (costError) return costError;
  if (manufactureDate && expiryDate && expiryDate < manufactureDate) return "La date de péremption ne peut pas précéder la date de fabrication.";
  return null;
}
