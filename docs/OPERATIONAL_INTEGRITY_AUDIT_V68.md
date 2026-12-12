# V68 — Operational integrity audit

Date: 2026-12-12  
Scope: read-only review of application code and repository migrations.  
Production database, schema, policies, records, authentication and Engineering were not modified.

## Verified safeguards

- The commercial document client validator requires at least one product line, rejects duplicate product IDs, requires positive quantities, non-negative unit prices and bounds line/document discounts.
- Purchases and sales are posted through the transactional RPCs `receive_purchase_order` and `create_stock_sale`, which create their document rows, detail rows and stock movements in one database transaction.
- `stock_balances` is derived from `stock_movements`.
- The `prevent_negative_stock` trigger locks the product row and rejects inserted outbound movements exceeding available stock.
- Role-aware RLS policies distinguish purchase, sales and warehouse roles; the UI checks module and scope permissions as an additional layer.
- Transfers and inventory counts use database RPCs; return operations use `create_stock_return`.

## Findings requiring a controlled database migration

### V68-01 — SQL NULL can bypass empty-line validation in purchase and sale RPCs

Files: `supabase/migrations/20261117133000_atomic_purchase_sales.sql`  
Functions: `public.receive_purchase_order`, `public.create_stock_sale`

Both functions currently test:

```sql
jsonb_typeof(p_lines) <> 'array' OR jsonb_array_length(p_lines) = 0
```

If a caller explicitly supplies SQL NULL for `p_lines`, both expressions evaluate to SQL NULL. In PL/pgSQL, an IF condition evaluating to NULL is not TRUE, so the guard can be skipped. The subsequent `jsonb_array_elements(NULL)` yields no lines, potentially allowing an empty purchase or sale header to be created.

Recommended correction in a reviewed migration: explicitly reject `p_lines IS NULL` before evaluating its JSON type and length, then retain the non-empty-array validation. Add database-level regression tests for SQL NULL, JSON null, empty array, non-array JSON and a valid non-empty array.

Severity: high — integrity of commercial document records.

### V68-02 — Return quantity is not linked to an original sale/purchase line

File: `supabase/migrations/20261117150000_inventory_operations_modules.sql`  
Function: `public.create_stock_return`

The RPC validates product/company membership and positive quantity, but the inspected schema/function does not establish a reference to an original sale or purchase line nor compare cumulative returned quantity against the original quantity. This may be acceptable for a free-form stock correction workflow, but it is insufficient if returns are intended to enforce invoice-linked commercial returns.

Decision required before implementation: define whether customer/supplier returns must reference an original document, and how partial/multiple returns are handled. Do not silently impose a new business rule.

Severity: medium/high depending on intended return policy.

### V68-03 — Movement trigger coverage

File: `supabase/migrations/20261117130000_stock_balance_and_negative_stock.sql`

The negative-stock guard is a BEFORE INSERT trigger. The reviewed migration does not install an equivalent guard for UPDATE of existing movement rows. This should be assessed against actual grants, RLS policies and application edit/delete paths before changing it. A trigger expansion without concurrency and correction-workflow tests could block legitimate stock corrections.

Severity: medium; requires full production schema and permission reconciliation.

## Safe next steps

1. Reconcile the complete remote migration history with the repository before preparing any production migration. The known remote/local migration-history mismatch remains a release blocker for schema changes.
2. Add SQL regression tests for V68-01 and agree the return policy for V68-02.
3. Audit movement UPDATE/DELETE permissions and all correction paths for V68-03.
4. Keep production data and schema unchanged until a reviewed migration is safely reconciled and tested.

## Validation boundaries

This report is based on source inspection. It is not a live database exploit test, an authenticated end-to-end test, or confirmation of production table grants. No production SQL was executed.
