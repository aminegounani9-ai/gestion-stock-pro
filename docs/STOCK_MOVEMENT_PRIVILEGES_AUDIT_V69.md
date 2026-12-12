# V69 — Production stock-movement privileges audit

Date: 12 December 2026  
Project: Gestion de Stock Pro (`kguywkmfiddztkpotmbo`)  
Scope: read-only catalog inspection of the Stock Pro production database. No SQL writes, schema changes, grants, policies, records, authentication settings, or Engineering resources were modified.

## Confirmed production facts

### Stock movement triggers

The live `public.stock_movements` table currently has these non-internal triggers:

- `stock_movements_prevent_negative`: BEFORE INSERT only; executes `prevent_negative_stock()`.
- `platform_audit_stock_movements`: AFTER INSERT OR UPDATE OR DELETE; executes `capture_platform_audit_change()`.

There is no live BEFORE UPDATE trigger applying the same negative-stock check to updates. The audit trigger observes updates/deletes but is not a stock-integrity guard.

### Live RLS policies

The live table has two policies, both targeted to `authenticated`:

- `movements_read_scoped` — SELECT, with module and warehouse scope checks.
- `movements_write_scoped` — INSERT, with operation-specific module and warehouse permission checks.

No UPDATE or DELETE policy was returned by the catalog query. No policy was returned for `anon`.

### Table-level grants requiring investigation

The live `information_schema.role_table_grants` query returned table privileges for `anon` and `authenticated` including SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES and TRIGGER. It also returned the expected owner/service roles.

Important distinction: RLS does not apply to TRUNCATE. However, this catalog result alone does not establish that an unauthenticated caller can invoke TRUNCATE through the exposed Supabase Data API; the actual API exposure and execution path were not tested. Treat this as a high-priority privilege hygiene finding requiring verification, not as proof of a remotely exploitable vulnerability.

## Findings and recommended controlled follow-up

1. **V69-01 — Verify broad table grants.** Determine the source of the `anon` and `authenticated` grants (including default privileges and inherited grants), verify effective privileges with `has_table_privilege`, and test which operations are actually exposed through the Data API. Revoke only after mapping legitimate application and RPC paths and preparing a rollback.
2. **V69-02 — UPDATE stock-integrity coverage.** Inspect every application path and privileged function that can update or delete movement rows. Design concurrency-safe correction semantics before adding any trigger. A naïve trigger can double-count the old row or reject legitimate corrections.
3. **V69-03 — Movement correction authorization.** The current RLS result shows no direct UPDATE/DELETE policies. Confirm this is intentional and that correction workflows use controlled RPCs rather than direct table edits.

## Migration history status

A fresh read-only Supabase migration listing returned 91 remote migration versions. The previous repository audit recorded 20 local SQL migrations, leaving a known reconciliation gap of 71 versions at that baseline. Three remote migration names contain `engineering` / `sso` (versions `20261203094346`, `20261203094434`, `20261203094506`). They are recorded only as part of the Stock Pro project's remote history; this work does not inspect, modify, reconcile, or deploy Engineering resources.

The local migration count must be revalidated against the current `main` tree before calculating a definitive current drift. Do not run `db push`, reset, apply migrations, or modify remote migration history as part of this audit.

## Validation boundary

All findings above come from read-only production catalog queries and source inspection. No destructive operation, API penetration test, authenticated end-to-end test, or production migration was executed. Supabase project status was `ACTIVE_HEALTHY`. Supabase Preview remains unavailable under the previously recorded monthly Git Push event quota constraint.

**Release decision:** documentation and further read-only verification only. No production SQL remediation is authorized by this report.
