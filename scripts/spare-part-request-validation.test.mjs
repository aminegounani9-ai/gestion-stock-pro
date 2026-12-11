import test from "node:test";
import assert from "node:assert/strict";
import { validateSparePartRequestLines, validateSparePartIssueLines } from "../src/lib/sparePartRequestValidation.mjs";

test("spare-part requests require unique products and positive finite quantities", () => {
  assert.match(validateSparePartRequestLines([]), /au moins une pièce/);
  assert.match(validateSparePartRequestLines([{ product_id: "", quantity: "1" }]), /chaque ligne/);
  assert.match(validateSparePartRequestLines([{ product_id: "p1", quantity: "1" }, { product_id: "p1", quantity: "2" }]), /une seule fois/);
  assert.match(validateSparePartRequestLines([{ product_id: "p1", quantity: "0" }]), /supérieur à zéro/);
  assert.match(validateSparePartRequestLines([{ product_id: "p1", quantity: "NaN" }]), /supérieur à zéro/);
  assert.equal(validateSparePartRequestLines([{ product_id: "p1", quantity: "2.5" }]), null);
});

test("spare-part issues cannot exceed approved remaining quantities", () => {
  const items = [{ id: "i1", approved_quantity: 5, issued_quantity: 2 }, { id: "i2", approved_quantity: 4, issued_quantity: 4 }];
  assert.deepEqual(validateSparePartIssueLines(items, {}).lines, [{ item_id: "i1", quantity: 3 }]);
  assert.match(validateSparePartIssueLines(items, { i1: "4" }).error, /dépasser/);
  assert.match(validateSparePartIssueLines(items, { i1: "-1" }).error, /supérieur à zéro/);
  assert.match(validateSparePartIssueLines(items, { i1: "abc" }).error, /supérieur à zéro/);
  assert.match(validateSparePartIssueLines(items, { i2: "1" }).error, /dépasser/);
  assert.match(validateSparePartIssueLines(items, { i1: "0" }).error, /au moins une quantité/);
});
