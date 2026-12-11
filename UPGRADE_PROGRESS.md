# Gestion Stock Pro V2 — Upgrade progress

Last updated: 2026-12-11
Working branch: `main`
Baseline commit: `c582f21583f00e53252a669872e86f1b143be74a`

## Baseline audit (validated)

- React 19 + TypeScript + Vite 7 + Supabase (Auth, PostgreSQL, RLS).
- Existing V2 work already merged: theme preferences, demo guided tour, mobile modal/table fixes,
  error recovery, migration audit and CI.
- No `.env.local` is present. The app falls back to the public Supabase URL/publishable key in
  `src/lib/supabase.ts`. No secret is exposed.
- No Supabase CLI, Vercel CLI or GitHub CLI is installed in this environment. No service-role or
  access token is available. Database migrations cannot be applied and Vercel status cannot be
  queried directly from this workspace.
- Baseline checks passed before changes: `npm test` (4/4), `npm run typecheck`, `npm run build`.

## Safety rules applied

- No table, column, policy, function or production row is dropped or rewritten.
- No SQL migration is applied. No demo or production data is inserted.
- All app changes are additive and committed in small, verifiable batches.

## Batch 1 — complete

- [x] Shared pure business helpers (`src/lib/business.ts`) + 12 unit tests.
- [x] Assignment-scope resolver covered by 9 unit tests (site/service/unit/equipment/warehouse paths
      and empty-scope blocking).
- [x] Dashboard period extension (1/7/30/365 days), shared stock/movement aggregation,
      dynamic period labels and a 12-month movement load (1,000 records max).
- [x] Real global command palette opened with Cmd/Ctrl+K, topbar trigger and mobile search button
      (modules, products, equipment, movements, quick actions, keyboard navigation, ARIA).
- [x] Removed the disruptive 650 ms auto-navigation on the old topbar search field.
- [x] Demo session controls: restart a fresh isolated demo session and exit demo.
- [x] Centralised workspace reset (`clearWorkspaceState`) used by sign-out and demo reset.
- [x] Additive design layer `src/v3-design.css` (cards, tables, skeletons, palette, dark mode, mobile).
- [x] Re-ran checks: `npm run typecheck`, `npm test` (25/25), `npm run build` — all green.
- [x] Committed locally (see git log).
- [x] Pushed to GitHub `main` (`c582f21..1b9b1a8`) using the existing SSH key; HTTPS push had no
      credentials, SSH authentication succeeded as `aminegounani9-ai`.
- [ ] Verify production availability if deployment is reachable.

## Deployment status (verified 2026-12-11)

- Active Cloudflare Pages deployment: `https://gestion-stock-pro.pages.dev` returns HTTP 200.
  After the push it serves the new build (`assets/index-CPneDJr8.css`, `assets/index-D6t_vRuH.js`),
  confirmed by fetching the deployed HTML and assets.
- The Vite build is also live on `https://gestion-stock-pro-mu.vercel.app` (listed as the GitHub
  repository homepage), with the same assets.
- `https://gestion-stock-pro.vercel.app` also returns HTTP 200, but it serves a **separate legacy
  Next.js application** (`/_next/...`, title “Gestion de Stock”), not this Vite repository.
  No Vercel CLI or token is available here, so no Vercel deployment was performed from this
  workspace and the Vercel project linkage cannot be confirmed. The Vercel domain must not be
  overwritten without the owner’s explicit decision.
- Supabase migrations were **not** applied: no CLI, access token or service credentials exist here.

## Production target & Supabase reconciliation (2026-12-11, read-only)

- [x] Infrastructure audit performed without changing any domain, DNS, routing, environment variable
      or platform setting. Evidence collected from the repo, HTTP headers, DNS-over-HTTPS and the
      public GitHub API.
- [x] `PRODUCTION_TARGET_AUDIT.md` written: Vercel `gestion-stock-pro-mu.vercel.app` serves this Vite
      build, while `gestion-stock-pro.vercel.app` serves a **different legacy Next.js app**;
      Cloudflare Pages `gestion-stock-pro.pages.dev` also serves this Vite build.
- [x] `SUPABASE_RECONCILIATION_REPORT.md` written: 20 local migrations, 19 tables + `stock_balances`
      view present remotely, 42 tables used by the code have no local migration, 7 sensitive tables
      return `42501` for the anonymous role, 0 expected object missing.
- [x] `SUPABASE_MIGRATION_VALIDATION.md` written: 0 migrations applied, RLS/RPC/index/trigger checks
      not executable without SQL access, no data read beyond `limit=0`.
- [x] `supabase/audit/readonly_schema_inventory.sql` + `supabase/audit/README.md` added: a strictly
      read-only catalog inventory (migrations, tables, columns, enums, constraints, indexes, views,
      functions, triggers, RLS policies, grants, extensions, volumes) ready to run in the Supabase
      SQL Editor to finish reconciliation without credentials stored in the repo.
- [x] `supabase/audit/expected-inventory.json` + `scripts/export-expected-inventory.mjs` added
      (`npm run audit:expected`): comparison baseline with 20 migrations, 19 tables, 1 view,
      14 functions, 40 indexes, 83 policy statements (77 unique table+name pairs), 5 triggers,
      51 code tables, 23 code RPC and 42 code tables without local migration.
- [x] **Owner decision recorded (2026-12-11): Scenario B — Cloudflare Pages is the official
      production target.** No domain, DNS, routing or environment variable was changed.
      Vercel `-mu` remains a secondary deployment without configuration change;
      `gestion-stock-pro.vercel.app` (separate Next.js app) is not touched.
- [x] Reconciliation procedure documented: the owner runs
      `supabase/audit/readonly_schema_inventory.sql` in the Supabase SQL Editor and compares the
      exported CSVs with `expected-inventory.json`.
- [ ] Supabase reconciliation completion pending the CSV exports, backup proof and a staging
      environment. No migration has been applied.

## Known constraints / follow-ups

- Live Supabase migration history is ahead of the repository (documented in `docs/V2_AUDIT.md`).
  Completing reconciliation requires the read-only SQL exports or database credentials, plus a
  verified backup and a staging project.
- Cloudflare Pages is now the official production target (owner decision, 2026-12-11).
  `gestion-stock-pro.vercel.app` hosts a separate Next.js app and must not be overwritten;
  Vercel `-mu` remains secondary without configuration change.
