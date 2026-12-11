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
- [ ] Push to GitHub — blocked: `git push --dry-run` asks for GitHub credentials
      (`could not read Username for 'https://github.com'`). Read access works, write does not.
- [ ] Verify production availability if deployment is reachable.

## Known constraints / follow-ups

- Live Supabase migration history is ahead of the repository (documented in `docs/V2_AUDIT.md`).
  Reconciling it requires database credentials or the Supabase CLI; not available here.
- Vercel deployment status/URL cannot be confirmed without Vercel access. The GitHub→Vercel
  connection must be verified by the project owner.
