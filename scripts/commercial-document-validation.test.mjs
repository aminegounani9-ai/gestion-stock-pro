import test from "node:test";
import assert from "node:assert/strict";
import { validateCommercialDocument } from "../src/lib/commercialDocumentValidation.mjs";

test("commercial documents require at least one complete unique product line", () => {
  assert.match(validateCommercialDocument([]), /au moins un article/);
  assert.match(validateCommercialDocument([{ product_id: "", quantity: "1", unit_price: "10" }]), /chaque ligne/i);
  assert.match(validateCommercialDocument([{ product_id: "p1", quantity: "1", unit_price: "10" }, { product_id: "p1", quantity: "2", unit_price: "10" }]), /une seule fois/);
});

test("purchase and sale quantities and prices must be valid", () => {
  assert.equal(validateCommercialDocument([{ product_id: "p1", quantity: "2", unit_price: "0" }]), null);
  assert.match(validateCommercialDocument([{ product_id: "p1", quantity: "0", unit_price: "10" }]), /supérieur à zéro/);
  assert.match(validateCommercialDocument([{ product_id: "p1", quantity: "2", unit_price: "-1" }]), /prix unitaire/);
  assert.match(validateCommercialDocument([{ product_id: "p1", quantity: "x", unit_price: "10" }]), /quantité/);
});

test("sale discounts cannot be negative or exceed line/document totals", () => {
  const line = [{ product_id: "p1", quantity: "2", unit_price: "10", discount: "5" }];
  assert.equal(validateCommercialDocument(line, "5", true), null);
  assert.match(validateCommercialDocument([{ ...line[0], discount: "21" }], "0", true), /remise d’une ligne/);
  assert.match(validateCommercialDocument(line, "-1", true), /remise du document/);
  assert.match(validateCommercialDocument(line, "16", true), /remise du document ne peut pas dépasser/);
});
