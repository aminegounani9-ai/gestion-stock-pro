import test from "node:test";
import assert from "node:assert/strict";
import { getUtcDateRange, localDateInputValue } from "./reportDateRange.mjs";

test("formats date inputs using the local calendar date", () => {
  const date = new Date(2026, 11, 12, 0, 30);
  assert.equal(localDateInputValue(date), "2026-12-12");
});

test("builds an inclusive local date range using an exclusive UTC end", () => {
  const range = getUtcDateRange("2026-12-01", "2026-12-12");
  assert.equal(range.startInclusive, new Date(2026, 11, 1).toISOString());
  assert.equal(range.endExclusive, new Date(2026, 11, 13).toISOString());
});

test("rejects reversed date ranges", () => {
  assert.throws(() => getUtcDateRange("2026-12-13", "2026-12-12"), /date de début/);
});

test("rejects impossible calendar dates", () => {
  assert.throws(() => getUtcDateRange("2026-02-30", "2026-03-01"), /date invalide/);
});

test("rejects malformed dates", () => {
  assert.throws(() => getUtcDateRange("12/01/2026", "2026-12-12"), /période.*invalide/);
});
