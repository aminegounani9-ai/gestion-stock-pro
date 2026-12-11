# Migration history reconciliation — production safety gate

## Known baseline (read-only audit, 11 December 2026)

- Repository inventory: 20 SQL migration files under `supabase/migrations/`.
- Live Supabase migration history observed during the audit: 91 entries.
- Difference: 71 remote versions are not represented by files in the checked-out repository.
- No migration was applied, reverted, deleted, or rewritten as part of that audit.

## Required reconciliation before any schema deployment

1. Export the complete remote migration version/name inventory from the linked Stock Pro Supabase project.
2. Compare it with the repository filenames and inspect every missing version from the original deployment history or database change records.
3. Recover the exact SQL for missing migrations where possible. If exact SQL cannot be recovered, document the resulting live schema state and obtain a reviewed baseline strategy; do not fabricate historical migrations.
4. Compare the reconstructed sequence with the current live schema, including policies, grants, triggers, functions, indexes, extensions, and constraints.
5. Prepare a reviewed, reversible forward-only plan. Prefer additive changes and explicit rollback notes.
6. Validate against an isolated non-production database before considering production.
7. Obtain explicit approval before any production migration or schema mutation.

## Automated repository check

`npm run audit:migrations` verifies that every local SQL filename uses a 14-digit version prefix and a unique version. `npm test` covers valid names, malformed names, duplicate versions, and empty inventories.

**Important:** this is a repository hygiene check only. It does not connect to Supabase, prove that local and remote histories match, validate SQL semantics, or authorize `db push` / `apply_migration`.

## Current decision

Production migration execution remains blocked until the 91-entry remote history has been reconciled with the local repository and the proposed changes have been reviewed.
