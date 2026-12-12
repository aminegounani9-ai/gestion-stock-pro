import test from "node:test";
import assert from "node:assert/strict";
import { estimateStockValue } from "../src/lib/stockValuation.mjs";

test("estimates value from product purchase prices across warehouse balances", () => {
  assert.deepEqual(
    estimateStockValue(
      [{ id: "p1", purchase_price: "12.5" }, { id: "p2", purchase_price: 3 }],
      [
        { product_id: "p1", quantity_on_hand: "4" },
        { product_id: "p1", quantity_on_hand: 2 },
        { product_id: "p2", quantity_on_hand: 5 },
      ],
    ),
    { value: 90, totalQuantity: 11, unpricedQuantity: 0, unpricedProducts: 0 },
  );
});

test("reports quantities with missing or zero reference cost separately", () => {
  assert.deepEqual(
    estimateStockValue(
      [{ id: "p1", purchase_price: 0 }],
      [
        { product_id: "p1", quantity_on_hand: 8 },
        { product_id: "missing-product", quantity_on_hand: 2 },
      ],
    ),
    { value: 0, totalQuantity: 10, unpricedQuantity: 10, unpricedProducts: 2 },
  );
});

test("ignores invalid numeric values without producing NaN", () => {
  assert.deepEqual(
    estimateStockValue(
      [{ id: "p1", purchase_price: "invalid" }, { id: "p2", purchase_price: 10 }],
      [
        { product_id: "p1", quantity_on_hand: "bad" },
        { product_id: "p2", quantity_on_hand: 3 },
        { product_id: "p2", quantity_on_hand: null },
      ],
    ),
    { value: 30, totalQuantity: 3, unpricedQuantity: 0, unpricedProducts: 0 },
  );
});

test("handles empty and non-array inputs", () => {
  assert.deepEqual(
    estimateStockValue(null, null),
    { value: 0, totalQuantity: 0, unpricedQuantity: 0, unpricedProducts: 0 },
  );
});
