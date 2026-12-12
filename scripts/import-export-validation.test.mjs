import test from "node:test";
import assert from "node:assert/strict";
import { parseImportBoolean, validateImportHeadersAndKeys } from "../src/lib/importExportValidation.mjs";

test("parseImportBoolean accepts explicit true and false values", () => {
  for (const value of ["true", "1", "yes", "oui", "vrai"]) assert.equal(parseImportBoolean(value), true);
  for (const value of ["false", "0", "no", "non", "faux"]) assert.equal(parseImportBoolean(value), false);
});

test("parseImportBoolean rejects ambiguous values instead of silently converting them to false", () => {
  assert.throws(() => parseImportBoolean("peut-être", "is_active"), /Valeur booléenne invalide: is_active/);
});

test("validateImportHeadersAndKeys rejects unknown columns", () => {
  assert.throws(
    () => validateImportHeadersAndKeys([{ sku: "A", name: "Article", extra: "x" }], [{ key: "sku", required: true }, { key: "name", required: true }], "sku"),
    /extra/
  );
});

test("validateImportHeadersAndKeys requires mandatory columns in the header", () => {
  assert.throws(
    () => validateImportHeadersAndKeys([{ sku: "A" }], [{ key: "sku", required: true }, { key: "name", required: true }], "sku"),
    /Colonnes obligatoires absentes: name/
  );
});

test("validateImportHeadersAndKeys rejects duplicate keys in the same workbook", () => {
  assert.throws(
    () => validateImportHeadersAndKeys([{ sku: "A" }, { sku: " a " }], [{ key: "sku", required: true }], "sku"),
    /Clé en double/
  );
});

test("validateImportHeadersAndKeys accepts unique rows with the required headers", () => {
  assert.doesNotThrow(() =>
    validateImportHeadersAndKeys([{ sku: "A" }, { sku: "B" }], [{ key: "sku", required: true }], "sku")
  );
});
