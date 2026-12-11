const finiteNumber = (value) => value !== "" && value !== null && value !== undefined && Number.isFinite(Number(value));

export function validateCommercialDocument(lines, invoiceDiscount = 0, isSale = false) {
  if (!Array.isArray(lines) || lines.length === 0) return "Ajoutez au moins un article au document.";
  const seen = new Set();
  let netBeforeInvoiceDiscount = 0;
  for (const line of lines) {
    if (!line?.product_id) return "Chaque ligne du document doit avoir un article.";
    if (seen.has(line.product_id)) return "Un article ne peut apparaître qu’une seule fois dans le même document.";
    seen.add(line.product_id);
    if (!finiteNumber(line.quantity) || Number(line.quantity) <= 0) return "La quantité doit être un nombre supérieur à zéro.";
    if (!finiteNumber(line.unit_price) || Number(line.unit_price) < 0) return "Le prix unitaire doit être un nombre positif ou nul.";
    const gross = Number(line.quantity) * Number(line.unit_price);
    const discount = isSale ? (line.discount === "" || line.discount == null ? 0 : Number(line.discount)) : 0;
    if (!Number.isFinite(discount) || discount < 0) return "La remise de ligne doit être un nombre positif ou nul.";
    if (discount > gross) return "La remise d’une ligne ne peut pas dépasser son montant.";
    netBeforeInvoiceDiscount += gross - discount;
  }
  const totalDiscount = isSale ? (invoiceDiscount === "" || invoiceDiscount == null ? 0 : Number(invoiceDiscount)) : 0;
  if (!Number.isFinite(totalDiscount) || totalDiscount < 0) return "La remise du document doit être un nombre positif ou nul.";
  if (totalDiscount > netBeforeInvoiceDiscount) return "La remise du document ne peut pas dépasser le montant restant.";
  return null;
}
