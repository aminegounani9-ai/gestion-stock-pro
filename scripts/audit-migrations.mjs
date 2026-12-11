import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const migrationDirectory = fileURLToPath(new URL("../supabase/migrations/", import.meta.url));
const migrationPattern = /^(\d{14})_([a-z0-9][a-z0-9_-]*)\.sql$/;

export function auditMigrationNames(fileNames) {
  const errors = [];
  const versions = new Map();

  for (const fileName of fileNames) {
    const match = migrationPattern.exec(fileName);
    if (!match) {
      errors.push(`Invalid migration filename: ${fileName}`);
      continue;
    }

    const [, version] = match;
    const previous = versions.get(version);
    if (previous) {
      errors.push(`Duplicate migration version ${version}: ${previous} and ${fileName}`);
    } else {
      versions.set(version, fileName);
    }
  }

  if (fileNames.length === 0) {
    errors.push("No SQL migrations found.");
  }

  return errors;
}

async function main() {
  const fileNames = (await readdir(migrationDirectory))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const errors = auditMigrationNames(fileNames);

  if (errors.length > 0) {
    for (const error of errors) console.error(`✖ ${error}`);
    process.exitCode = 1;
    return;
  }

  console.log(`Migration filename audit passed: ${fileNames.length} local SQL files, unique 14-digit versions.`);
  console.log("Note: this checks repository filenames only; it does not compare the live Supabase migration history.");
}

if (process.argv[1] && join(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
