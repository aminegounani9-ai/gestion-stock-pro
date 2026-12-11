import test from "node:test";
import assert from "node:assert/strict";
import { applyAssignedScopeFilter, resolveAssignedContext } from "./assignmentScope.ts";

const data = {
  sites: [{ id: "site-1" }, { id: "site-2" }],
  services: [{ id: "srv-1", site_id: "site-1" }, { id: "srv-2", site_id: "site-2" }],
  units: [{ id: "unit-1", service_id: "srv-1", site_id: "site-1" }],
  equipment: [{ id: "eq-1", unit_id: "unit-1", service_id: "srv-1", site_id: "site-1" }],
  warehouses: [{ id: "wh-1", site_id: "site-1", service_id: "srv-1", unit_id: "unit-1", equipment_id: "eq-1" }],
};

test("returns an empty context when no explicit scope is assigned", () => {
  const result = resolveAssignedContext([], data);
  assert.deepEqual(result.values, { site_id: "", service_id: "", unit_id: "", equipment_id: "", warehouse_id: "" });
  assert.deepEqual(result.locked, { site_id: false, service_id: false, unit_id: false, equipment_id: false, warehouse_id: false });
  assert.deepEqual(result.paths, []);
});

test("ignores revoked scopes, management scopes and unknown types", () => {
  const result = resolveAssignedContext(
    [
      { scope_type: "site", scope_id: "site-1", can_view: false },
      { scope_type: "management", scope_id: "site-1", can_view: true },
      { scope_type: "planet", scope_id: "site-1", can_view: true },
    ],
    data,
  );
  assert.equal(result.paths.length, 0);
});

test("locks the assigned site", () => {
  const result = resolveAssignedContext([{ scope_type: "site", scope_id: "site-1", can_view: true }], data);
  assert.deepEqual(result.values, { site_id: "site-1", service_id: "", unit_id: "", equipment_id: "", warehouse_id: "" });
  assert.equal(result.locked.site_id, true);
  assert.equal(result.locked.service_id, false);
});

test("resolves the parent site of a service scope", () => {
  const result = resolveAssignedContext([{ scope_type: "service", scope_id: "srv-1", can_view: true }], data);
  assert.equal(result.values.site_id, "site-1");
  assert.equal(result.values.service_id, "srv-1");
  assert.equal(result.locked.site_id, true);
  assert.equal(result.locked.service_id, true);
  assert.equal(result.locked.unit_id, false);
});

test("resolves unit, service and site for a unit scope", () => {
  const result = resolveAssignedContext([{ scope_type: "unit", scope_id: "unit-1", can_view: true }], data);
  assert.equal(result.values.unit_id, "unit-1");
  assert.equal(result.values.service_id, "srv-1");
  assert.equal(result.values.site_id, "site-1");
  assert.equal(result.locked.unit_id, true);
  assert.equal(result.locked.equipment_id, false);
});

test("resolves equipment hierarchy and keeps unrelated fields unlocked", () => {
  const result = resolveAssignedContext([{ scope_type: "equipment", scope_id: "eq-1", can_view: true }], data);
  assert.equal(result.values.equipment_id, "eq-1");
  assert.equal(result.values.unit_id, "unit-1");
  assert.equal(result.values.service_id, "srv-1");
  assert.equal(result.values.site_id, "site-1");
  assert.equal(result.locked.equipment_id, true);
  assert.equal(result.locked.warehouse_id, false);
});

test("resolves warehouse parents and unlocks a narrower field when a broader scope exists", () => {
  const result = resolveAssignedContext(
    [
      { scope_type: "warehouse", scope_id: "wh-1", can_view: true },
      { scope_type: "site", scope_id: "site-2", can_view: true },
    ],
    data,
  );
  const siteIds = result.paths.map((path) => path.site_id).filter(Boolean);
  assert.equal(new Set(siteIds).size, 2);
  assert.equal(result.locked.site_id, false);
  assert.equal(result.locked.warehouse_id, false);
  assert.equal(result.values.warehouse_id, "");
  const warehousePath = result.paths.find((path) => path.warehouse_id === "wh-1");
  assert.equal(warehousePath.site_id, "site-1");
  assert.equal(warehousePath.service_id, "srv-1");
  assert.equal(warehousePath.unit_id, "unit-1");
  assert.equal(warehousePath.equipment_id, "eq-1");
});

test("blocked scope sets are filtered with a non-matching id", () => {
  const calls = [];
  const query = { eq(column, value) { calls.push([column, value]); return query; } };

  assert.equal(applyAssignedScopeFilter(query, [], {}, "product_id"), query);
  assert.deepEqual(calls, [["product_id", "00000000-0000-0000-0000-000000000000"]]);
});

test("assigned scope sets leave RLS as the authorization boundary", () => {
  const calls = [];
  const query = { eq(column, value) { calls.push([column, value]); return query; } };

  assert.equal(applyAssignedScopeFilter(query, [{ scope_type: "site", scope_id: "site-1", can_view: true }], {}), query);
  assert.deepEqual(calls, []);
});
