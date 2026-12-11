import test from "node:test";
import assert from "node:assert/strict";
import { fetchAllRows } from "../src/lib/fetchAllRows.mjs";

function mockQuery(pages, error = null) {
  const ranges = [];
  return {
    ranges,
    range(from, to) {
      ranges.push([from, to]);
      const page = pages[Math.floor(from / (to - from + 1))] ?? [];
      return Promise.resolve({ data: page, error });
    },
  };
}

test("fetchAllRows retrieves successive pages until a short page", async () => {
  const query = mockQuery([[1, 2], [3, 4], [5]]);
  assert.deepEqual(await fetchAllRows(query, 2), { data: [1, 2, 3, 4, 5], error: null });
  assert.deepEqual(query.ranges, [[0, 1], [2, 3], [4, 5]]);
});

test("fetchAllRows returns an empty result when no rows exist", async () => {
  const query = mockQuery([[]]);
  assert.deepEqual(await fetchAllRows(query, 500), { data: [], error: null });
  assert.deepEqual(query.ranges, [[0, 499]]);
});

test("fetchAllRows propagates database errors", async () => {
  const failure = new Error("database unavailable");
  await assert.rejects(fetchAllRows(mockQuery([], failure), 2), /database unavailable/);
});

test("fetchAllRows rejects unsafe page sizes", async () => {
  await assert.rejects(fetchAllRows(mockQuery([]), 0), /pageSize/);
  await assert.rejects(fetchAllRows(mockQuery([]), 1001), /pageSize/);
});
