const finiteNumber = (value) => value !== "" && value !== null && value !== undefined && Number.isFinite(Number(value));

export function validateSparePartRequestLines(lines) {
  if (!Array.isArray(lines) || lines.length === 0) return "Ajoutez au moins une pièce à la demande.";
  const seen = new Set();
  for (const line of lines) {
    if (!line?.product_id) return "Chaque ligne doit contenir une pièce.";
    if (seen.has(line.product_id)) return "Une pièce ne peut apparaître qu’une seule fois dans la même demande.";
    seen.add(line.product_id);
    if (!finiteNumber(line.quantity) || Number(line.quantity) <= 0) return "La quantité demandée doit être un nombre supérieur à zéro.";
  }
  return null;
}

export function validateSparePartIssueLines(items, quantities) {
  const lines = [];
  const seen = new Set();
  for (const item of Array.isArray(items) ? items : []) {
    const raw = quantities?.[item.id];
    const quantity = raw === undefined || raw === "" ? Number(item.approved_quantity) - Number(item.issued_quantity) : Number(raw);
    if (!finiteNumber(quantity) || quantity < 0) return { error: "La quantité délivrée doit être un nombre positif ou nul.", lines: [] };
    if (quantity === 0) continue;
    if (!item.id || seen.has(item.id)) return { error: "Une ligne de délivrance est invalide ou répétée.", lines: [] };
    seen.add(item.id);
    const remaining = Number(item.approved_quantity) - Number(item.issued_quantity);
    if (!Number.isFinite(remaining) || remaining < 0 || quantity > remaining) return { error: "La quantité délivrée ne peut pas dépasser la quantité approuvée restante.", lines: [] };
    lines.push({ item_id: item.id, quantity });
  }
  if (!lines.length) return { error: "Saisissez au moins une quantité à délivrer.", lines: [] };
  return { error: null, lines };
}
