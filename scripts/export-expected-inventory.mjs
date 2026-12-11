#!/usr/bin/env node
// Exporte l'inventaire « attendu » : objets déclarés par les migrations locales
// + objets utilisés par le code. Sert de base de comparaison avec les exports CSV
// produits par supabase/audit/readonly_schema_inventory.sql.
//
// Lecture seule : ce script ne lit que le dépôt et n'écrit qu'un fichier JSON.

import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const MIGRATIONS = path.join(ROOT, "supabase", "migrations");
const SRC = path.join(ROOT, "src");
const OUTPUT = path.join(ROOT, "supabase", "audit", "expected-inventory.json");

const add = (map, key, file) => {
  if (!map.has(key)) map.set(key, new Set());
  map.get(key).add(file);
};

const migrations = fs.readdirSync(MIGRATIONS).filter((f) => f.endsWith(".sql")).sort();
const inventory = {
  tables: new Map(),
  views: new Map(),
  functions: new Map(),
  indexes: new Map(),
  policies: new Map(),
  triggers: new Map(),
  extensions: new Map(),
  addedColumns: new Map(),
  destructive: [],
};

for (const file of migrations) {
  const sql = fs.readFileSync(path.join(MIGRATIONS, file), "utf8");
  for (const rawLine of sql.split(/\r?\n/)) {
    const line = rawLine.trim();
    let m;
    if ((m = line.match(/^create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?"?([a-z0-9_]+)"?/i))) add(inventory.tables, m[1], file);
    if ((m = line.match(/^create\s+(?:or\s+replace\s+)?view\s+(?:public\.)?"?([a-z0-9_]+)"?/i))) add(inventory.views, m[1], file);
    if ((m = line.match(/^create\s+(?:or\s+replace\s+)?function\s+(?:(public|private)\.)?"?([a-z0-9_]+)"?/i))) add(inventory.functions, `${m[1] || "public"}.${m[2]}`, file);
    if ((m = line.match(/^create\s+(?:unique\s+)?index\s+(?:if\s+not\s+exists\s+)?"?([a-z0-9_]+)"?/i))) add(inventory.indexes, m[1], file);
    if ((m = line.match(/^create\s+policy\s+"?([^"\s]+)"?\s+on\s+(?:public\.)?"?([a-z0-9_]+)"?/i))) add(inventory.policies, `${m[2]}.${m[1]}`, file);
    if ((m = line.match(/^create\s+(?:or\s+replace\s+)?trigger\s+"?([a-z0-9_]+)"?/i))) add(inventory.triggers, m[1], file);
    if ((m = line.match(/^create\s+extension\s+(?:if\s+not\s+exists\s+)?"?([a-z0-9_]+)"?/i))) add(inventory.extensions, m[1], file);
    if ((m = line.match(/^alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?(?:public\.)?"?([a-z0-9_]+)"?\s+add\s+(?:column\s+)?(?:if\s+not\s+exists\s+)?"?([a-z0-9_]+)"?/i))) add(inventory.addedColumns, `${m[1]}.${m[2]}`, file);
    if (/^(drop\s+(table|column|schema|type)|truncate\s)/i.test(line)) inventory.destructive.push({ file, statement: line.slice(0, 160) });
  }
}

const files = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry.name)) files.push(full);
  }
};
walk(SRC);

const codeTables = new Map();
const codeRpc = new Map();
for (const file of files) {
  const source = fs.readFileSync(file, "utf8");
  const relative = path.relative(ROOT, file);
  for (const match of source.matchAll(/\.from\(\s*["']([a-z0-9_]+)["']\s*\)/g)) add(codeTables, match[1], relative);
  for (const match of source.matchAll(/\.rpc\(\s*["']([a-z0-9_]+)["']/g)) add(codeRpc, match[1], relative);
}

const sorted = (map) => [...map.keys()].sort();
const localTables = new Set([...inventory.tables.keys(), ...inventory.views.keys()]);
const tablesUsedByCodeWithoutLocalMigration = sorted(codeTables).filter((t) => !localTables.has(t));
const localObjectsNotReferencedByCode = sorted(localTables).filter((t) => !codeTables.has(t));

const payload = {
  description:
    "Inventaire attendu généré depuis les migrations locales et les appels .from()/.rpc() du code. " +
    "À comparer avec les exports de supabase/audit/readonly_schema_inventory.sql. " +
    "« Attendu » ne signifie pas « appliqué » : la production reste la source de vérité.",
  localMigrations: {
    files: migrations,
    tables: sorted(inventory.tables),
    views: sorted(inventory.views),
    functions: sorted(inventory.functions),
    indexes: sorted(inventory.indexes),
    policies: sorted(inventory.policies),
    triggers: sorted(inventory.triggers),
    extensions: sorted(inventory.extensions),
    addedColumns: sorted(inventory.addedColumns),
    destructiveStatements: inventory.destructive,
  },
  codeUsage: {
    tables: sorted(codeTables),
    rpc: sorted(codeRpc),
  },
  comparison: {
    tablesUsedByCodeWithoutLocalMigration,
    localObjectsNotReferencedByCode,
  },
  counts: {
    migrations: migrations.length,
    tables: inventory.tables.size,
    views: inventory.views.size,
    functions: inventory.functions.size,
    indexes: inventory.indexes.size,
    policies: inventory.policies.size,
    triggers: inventory.triggers.size,
    codeTables: codeTables.size,
    codeRpc: codeRpc.size,
  },
};

fs.writeFileSync(OUTPUT, `${JSON.stringify(payload, null, 2)}\n`);
console.log(`Wrote ${path.relative(ROOT, OUTPUT)}`);
console.log(JSON.stringify(payload.counts, null, 2));
console.log(`tables used by code without local migration: ${tablesUsedByCodeWithoutLocalMigration.length}`);
console.log(`local objects not referenced by code: ${localObjectsNotReferencedByCode.length}`);
