import test from "node:test";
import assert from "node:assert/strict";
import {
  classifyMovement,
  computeDocumentTotals,
  dailyMovementTotals,
  isOpenStatus,
  localDateKey,
  movementLabel,
  percentage,
  periodStart,
  resolveStockThreshold,
  safeNumber,
  stockStatus,
} from "./business.ts";

test("classifies inbound, outbound, adjustment and unknown movements", () => {
  assert.equal(classifyMovement("purchase_receipt"), "in");
  assert.equal(classifyMovement("opening"), "in");
  assert.equal(classifyMovement("adjustment_in"), "in");
  assert.equal(classifyMovement("sale_issue"), "out");
  assert.equal(classifyMovement("adjustment_out"), "out");
  assert.equal(classifyMovement("inventory_adjustment"), "adjustment");
  assert.equal(classifyMovement("transfer"), "other");
  assert.equal(classifyMovement(null), "other");
});

test("returns localized movement labels", () => {
  const labels = { in: "Entrée", out: "Sortie", adjust: "Ajustement", other: "Autre" };
  assert.equal(movementLabel("purchase_receipt", labels), "Entrée");
  assert.equal(movementLabel("sale_issue", labels), "Sortie");
  assert.equal(movementLabel("stock_adjustment", labels), "Ajustement");
  assert.equal(movementLabel("mystery", labels), "Autre");
});

test("uses the highest configured stock threshold and ignores invalid values", () => {
  assert.equal(resolveStockThreshold({ safetyStock: 2, reorderPoint: 7, minStock: 5 }), 7);
  assert.equal(resolveStockThreshold({ safetyStock: "3.5", reorderPoint: null, minStock: "-4" }), 3.5);
  assert.equal(resolveStockThreshold({}), 0);
});

test("computes stock health without allowing negative quantities", () => {
  assert.equal(stockStatus(-2, 5), "out");
  assert.equal(stockStatus(0, 5), "out");
  assert.equal(stockStatus(5, 5), "low");
  assert.equal(stockStatus(5, 0), "healthy");
  assert.equal(stockStatus(6, 5), "healthy");
});

test("computes document totals with line and invoice discounts", () => {
  const totals = computeDocumentTotals(
    [
      { quantity: 2, unit_price: "100", discount: 10 },
      { quantity: "1.5", unit_price: 40, discount: "5" },
    ],
    20,
  );
  assert.deepEqual(totals, {
    gross: 260,
    lineDiscount: 15,
    net: 245,
    invoiceDiscount: 20,
    total: 225,
  });
});

test("never produces negative document totals", () => {
  const totals = computeDocumentTotals(
    [
      { quantity: -3, unit_price: 50 },
      { quantity: 1, unit_price: 10, discount: 999 },
    ],
    10,
  );
  assert.equal(totals.gross, 10);
  assert.equal(totals.net, 0);
  assert.equal(totals.total, 0);
});

test("parses unsafe numeric input safely", () => {
  assert.equal(safeNumber("12.5"), 12.5);
  assert.equal(safeNumber("not-a-number", 7), 7);
  assert.equal(safeNumber(null, 3), 3);
  assert.equal(safeNumber(Infinity, 4), 4);
});

test("builds a rolling period that includes today", () => {
  const now = new Date(2026, 11, 11, 15, 30, 0);
  const start = periodStart(7, now);
  assert.equal(localDateKey(start), "2026-12-05");
  assert.equal(localDateKey(now), "2026-12-11");
});

test("aggregates daily movement totals in local time and ignores out-of-range rows", () => {
  const now = new Date(2026, 11, 11, 12, 0, 0);
  const rows = [
    { occurred_at: new Date(2026, 11, 11, 9, 0, 0).toISOString(), quantity: 4, movement_type: "purchase_receipt" },
    { occurred_at: new Date(2026, 11, 11, 10, 0, 0).toISOString(), quantity: -2, movement_type: "sale_issue" },
    { occurred_at: new Date(2026, 11, 10, 10, 0, 0).toISOString(), quantity: 3, movement_type: "opening" },
    { occurred_at: new Date(2026, 10, 1, 10, 0, 0).toISOString(), quantity: 99, movement_type: "purchase_receipt" },
  ];
  const series = dailyMovementTotals(rows, 3, now);
  assert.equal(series.length, 3);
  assert.deepEqual(series.map((row) => row.key), ["2026-12-09", "2026-12-10", "2026-12-11"]);
  assert.deepEqual(series[2], { key: "2026-12-11", incoming: 4, outgoing: 2 });
  assert.deepEqual(series[1], { key: "2026-12-10", incoming: 3, outgoing: 0 });
  assert.deepEqual(series[0], { key: "2026-12-09", incoming: 0, outgoing: 0 });
});

test("detects open request and repair statuses", () => {
  assert.equal(isOpenStatus("pending"), true);
  assert.equal(isOpenStatus("issued"), false);
  assert.equal(isOpenStatus("in_progress", "repair"), true);
  assert.equal(isOpenStatus("scrapped", "repair"), false);
  assert.equal(isOpenStatus(null), true);
});

test("clamps percentages and handles empty totals", () => {
  assert.equal(percentage(5, 10), 50);
  assert.equal(percentage(20, 10), 100);
  assert.equal(percentage(-1, 10), 0);
  assert.equal(percentage(1, 0), 0);
});

test("returns an empty date key for invalid dates", () => {
  assert.equal(localDateKey("not-a-date"), "");
});
