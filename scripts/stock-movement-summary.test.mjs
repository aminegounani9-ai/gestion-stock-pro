import test from "node:test";
import assert from "node:assert/strict";
import { summarizeStockMovements } from "../src/lib/stockMovementSummary.mjs";

test("classifies purchases and sales as inbound and outbound", () => {
  assert.deepEqual(
    summarizeStockMovements([
      { movement_type: "purchase", quantity: "12" },
      { movement_type: "sale", quantity: 5 },
    ]),
    { inbound: 12, outbound: 5, adjustments: 0 },
  );
});

test("includes returns, transfers and opening balances in the correct direction", () => {
  assert.deepEqual(
    summarizeStockMovements([
      { movement_type: "opening", quantity: 20 },
      { movement_type: "return_in", quantity: 2 },
      { movement_type: "transfer_in", quantity: 7 },
      { movement_type: "return_out", quantity: 3 },
      { movement_type: "transfer_out", quantity: 4 },
    ]),
    { inbound: 29, outbound: 7, adjustments: 0 },
  );
});

test("reports inventory adjustments as a signed net quantity", () => {
  assert.deepEqual(
    summarizeStockMovements([
      { movement_type: "adjustment_in", quantity: 4.5 },
      { movement_type: "adjustment_out", quantity: 1.25 },
    ]),
    { inbound: 4.5, outbound: 1.25, adjustments: 3.25 },
  );
});

test("ignores unknown movement types and invalid quantities", () => {
  assert.deepEqual(
    summarizeStockMovements([
      { movement_type: "unknown", quantity: 100 },
      { movement_type: "sale", quantity: "not-a-number" },
      { movement_type: "purchase", quantity: -3 },
      { movement_type: "purchase", quantity: 2 },
    ]),
    { inbound: 2, outbound: 0, adjustments: 0 },
  );
});

test("handles empty or non-array input", () => {
  assert.deepEqual(summarizeStockMovements([]), { inbound: 0, outbound: 0, adjustments: 0 });
  assert.deepEqual(summarizeStockMovements(null), { inbound: 0, outbound: 0, adjustments: 0 });
});
