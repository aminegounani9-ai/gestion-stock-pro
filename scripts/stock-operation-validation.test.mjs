import test from "node:test";
import assert from "node:assert/strict";
import { validateInventoryLines, validateTransferDraft, validateTransferReceipt, validateReturnLines, validatePositiveAmount, validateOptionalNonNegative, validateLotDraft } from "../src/lib/stockOperationValidation.mjs";

test("inventory counts accept zero and reject negative, nonnumeric and duplicate quantities", () => {
  assert.equal(validateInventoryLines([{ product_id: "p1", quantity: "0" }]), null);
  assert.match(validateInventoryLines([{ product_id: "p1", quantity: "-1" }]), /positif ou nul/);
  assert.match(validateInventoryLines([{ product_id: "p1", quantity: "abc" }]), /positif ou nul/);
  assert.match(validateInventoryLines([{ product_id: "p1", quantity: "2" }, { product_id: "p1", quantity: "3" }]), /une seule fois/);
});

test("transfer drafts require distinct warehouses and unique positive product lines", () => {
  assert.match(validateTransferDraft("w1", "w1", [{ product_id: "p1", quantity: "1" }]), /différents/);
  assert.match(validateTransferDraft("w1", "w2", [{ product_id: "p1", quantity: "0" }]), /supérieure à zéro/);
  assert.match(validateTransferDraft("w1", "w2", [{ product_id: "p1", quantity: "1" }, { product_id: "p1", quantity: "2" }]), /une seule fois/);
  assert.equal(validateTransferDraft("w1", "w2", [{ product_id: "p1", quantity: "1.25", unit_price: "0" }]), null);
});

test("transfer receipts cannot exceed remaining quantity or reference foreign lines", () => {
  const items = [{ id: "i1", quantity: 10, received_quantity: 6 }];
  assert.equal(validateTransferReceipt([{ item_id: "i1", quantity: 4 }], items), null);
  assert.match(validateTransferReceipt([{ item_id: "i1", quantity: 5 }], items), /dépasse/);
  assert.match(validateTransferReceipt([{ item_id: "missing", quantity: 1 }], items), /ne correspond pas/);
  assert.match(validateTransferReceipt([{ item_id: "i1", quantity: 0 }], items), /supérieure à zéro/);
});


test("validates return quantities, duplicate products and unit costs", () => {
  assert.equal(validateReturnLines([{ product_id: "p1", quantity: "2", unit_price: "4.5" }]), null);
  assert.match(validateReturnLines([{ product_id: "p1", quantity: "0" }]), /supérieure à zéro/);
  assert.match(validateReturnLines([{ product_id: "p1", quantity: "1" }, { product_id: "p1", quantity: "2" }]), /une seule fois/);
  assert.match(validateReturnLines([{ product_id: "p1", quantity: "1", unit_price: "-1" }]), /prix unitaire/);
});
test("requires strictly positive payment and expense amounts", () => {
  assert.equal(validatePositiveAmount("0.01"), null);
  assert.match(validatePositiveAmount("0"), /strictement supérieur à zéro/);
  assert.match(validatePositiveAmount("NaN"), /strictement supérieur à zéro/);
});
test("validates optional non-negative values and lot date order", () => {
  assert.equal(validateOptionalNonNegative("0"), null);
  assert.match(validateOptionalNonNegative("-0.1"), /positif ou nul/);
  assert.equal(validateLotDraft("2", "0", "2026-01-01", "2026-12-31"), null);
  assert.match(validateLotDraft("0", "2", "", ""), /quantité du lot/);
  assert.match(validateLotDraft("1", "2", "2026-12-31", "2026-01-01"), /péremption/);
});
