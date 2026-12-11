import test from "node:test";
import assert from "node:assert/strict";
import { auditMigrationNames } from "./audit-migrations.mjs";

test("accepts timestamped SQL migration filenames", () => {
  assert.deepEqual(
    auditMigrationNames([
      "20261117120000_create_inventory.sql",
      "20261201153000_add_stock_guard.sql",
    ]),
    [],
  );
});

test("rejects malformed migration filenames", () => {
  assert.deepEqual(
    auditMigrationNames(["create_inventory.sql"]),
    ["Invalid migration filename: create_inventory.sql"],
  );
});

test("rejects duplicate migration versions", () => {
  assert.deepEqual(
    auditMigrationNames([
      "20261117120000_create_inventory.sql",
      "20261117120000_add_stock_guard.sql",
    ]),
    ["Duplicate migration version 20261117120000: 20261117120000_create_inventory.sql and 20261117120000_add_stock_guard.sql"],
  );
});

test("rejects an empty migration inventory", () => {
  assert.deepEqual(auditMigrationNames([]), ["No SQL migrations found."]);
});
