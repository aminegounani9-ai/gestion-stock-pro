import test from "node:test";
import assert from "node:assert/strict";
import { validateInventoryLines, validateTransferDraft, validateTransferReceipt } from "../src/lib/stockOperationValidation.mjs";

test("inventory counts accept zero and reject negative, nonnumeric and duplicate quantities", () => {
  assert.equal(validateInventoryLines([{ product_id: "p1", quantity: "0" }]), null);
  assert.match(validateInventoryLines([{ product_id: "p1", quantity: "-1" }]), /positive ou nul/);
  assert.match(validateInventoryLines([{ product_id: "p1", quantity: "abc" }]), /positive ou nul/);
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
