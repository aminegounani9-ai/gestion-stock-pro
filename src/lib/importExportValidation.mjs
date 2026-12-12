export function parseImportBoolean(value, field = "value") {
  const normalized = String(value).trim().toLowerCase();
  if (["true", "1", "yes", "oui", "vrai"].includes(normalized)) return true;
  if (["false", "0", "no", "non", "faux"].includes(normalized)) return false;
  throw new Error("Valeur booléenne invalide: " + field + " (" + value + "). Utilisez true/false.");
}

export function validateImportHeadersAndKeys(rows, fields, key, invalidMessage = "Fichier non conforme") {
  const allowed = new Set(fields.map((field) => field.key));
  const headers = Object.keys(rows[0] || {});
  const unknown = headers.filter((header) => !allowed.has(header));
  if (unknown.length) throw new Error(invalidMessage + " : " + unknown.join(", "));

  const missing = fields.filter((field) => field.required && !headers.includes(field.key)).map((field) => field.key);
  if (missing.length) throw new Error("Colonnes obligatoires absentes: " + missing.join(", "));

  const seenKeys = new Set();
  for (let index = 0; index < rows.length; index += 1) {
    const keyValue = String(rows[index][key] ?? "").trim().toLowerCase();
    if (!keyValue) continue;
    if (seenKeys.has(keyValue)) throw new Error("Clé en double dans le fichier (lignes " + (index + 2) + "): " + keyValue);
    seenKeys.add(keyValue);
  }
}
