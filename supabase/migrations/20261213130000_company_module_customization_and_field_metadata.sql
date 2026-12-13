-- Company-scoped metadata for configurable forms, units, and custom fields.
-- Existing operational tables and records are intentionally untouched.

create table if not exists public.company_module_settings (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  module_key text not null check (module_key ~ '^[a-z][A-Za-z0-9_-]{0,63}$'),
  settings jsonb not null default '{}'::jsonb check (jsonb_typeof(settings) = 'object'),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, module_key)
);

create table if not exists public.company_custom_fields (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  module_key text not null check (module_key ~ '^[a-z][A-Za-z0-9_-]{0,63}$'),
  field_key text not null check (field_key ~ '^[a-z][a-z0-9_]{0,63}$'),
  label jsonb not null default '{}'::jsonb check (jsonb_typeof(label) = 'object'),
  field_type text not null check (field_type in ('text','number','date','select','multi','boolean','formula')),
  options jsonb not null default '[]'::jsonb check (jsonb_typeof(options) = 'array'),
  formula text,
  required boolean not null default false,
  visible_in_form boolean not null default true,
  visible_in_table boolean not null default true,
  included_in_import boolean not null default true,
  included_in_export boolean not null default true,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, module_key, field_key),
  check ((field_type = 'formula' and formula is not null and length(trim(formula)) > 0) or field_type <> 'formula')
);

create table if not exists public.company_custom_field_values (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies(id) on delete cascade,
  module_key text not null check (module_key ~ '^[a-z][A-Za-z0-9_-]{0,63}$'),
  record_key text not null check (length(trim(record_key)) between 1 and 200),
  values jsonb not null default '{}'::jsonb check (jsonb_typeof(values) = 'object'),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (company_id, module_key, record_key)
);

create index if not exists company_module_settings_company_idx on public.company_module_settings(company_id);
create index if not exists company_custom_fields_module_idx on public.company_custom_fields(company_id, module_key, is_active, sort_order);
create index if not exists company_custom_field_values_record_idx on public.company_custom_field_values(company_id, module_key, record_key);

alter table public.company_module_settings enable row level security;
alter table public.company_custom_fields enable row level security;
alter table public.company_custom_field_values enable row level security;

drop policy if exists company_module_settings_read on public.company_module_settings;
create policy company_module_settings_read on public.company_module_settings
for select to authenticated
using (private.has_company_access(company_id));

drop policy if exists company_module_settings_manage on public.company_module_settings;
create policy company_module_settings_manage on public.company_module_settings
for all to authenticated
using (
  private.has_company_access(company_id, array['owner','admin'])
  or exists (
    select 1 from public.user_module_permissions p
    where p.company_id = company_module_settings.company_id
      and p.user_id = (select auth.uid())
      and p.module_key = 'settings'
      and p.can_edit = true
  )
)
with check (
  private.has_company_access(company_id, array['owner','admin'])
  or exists (
    select 1 from public.user_module_permissions p
    where p.company_id = company_module_settings.company_id
      and p.user_id = (select auth.uid())
      and p.module_key = 'settings'
      and p.can_edit = true
  )
);

drop policy if exists company_custom_fields_read on public.company_custom_fields;
create policy company_custom_fields_read on public.company_custom_fields
for select to authenticated
using (private.has_company_access(company_id));

drop policy if exists company_custom_fields_manage on public.company_custom_fields;
create policy company_custom_fields_manage on public.company_custom_fields
for all to authenticated
using (
  private.has_company_access(company_id, array['owner','admin'])
  or exists (
    select 1 from public.user_module_permissions p
    where p.company_id = company_custom_fields.company_id
      and p.user_id = (select auth.uid())
      and p.module_key = 'settings'
      and p.can_edit = true
  )
)
with check (
  private.has_company_access(company_id, array['owner','admin'])
  or exists (
    select 1 from public.user_module_permissions p
    where p.company_id = company_custom_fields.company_id
      and p.user_id = (select auth.uid())
      and p.module_key = 'settings'
      and p.can_edit = true
  )
);

drop policy if exists company_custom_field_values_read on public.company_custom_field_values;
create policy company_custom_field_values_read on public.company_custom_field_values
for select to authenticated
using (private.has_company_access(company_id));

drop policy if exists company_custom_field_values_manage on public.company_custom_field_values;
create policy company_custom_field_values_manage on public.company_custom_field_values
for all to authenticated
using (
  private.has_company_access(company_id, array['owner','admin'])
  or exists (
    select 1 from public.user_module_permissions p
    where p.company_id = company_custom_field_values.company_id
      and p.user_id = (select auth.uid())
      and p.module_key = 'settings'
      and p.can_edit = true
  )
)
with check (
  private.has_company_access(company_id, array['owner','admin'])
  or exists (
    select 1 from public.user_module_permissions p
    where p.company_id = company_custom_field_values.company_id
      and p.user_id = (select auth.uid())
      and p.module_key = 'settings'
      and p.can_edit = true
  )
);

-- New public tables are explicitly exposed only to authenticated users; RLS still scopes every row.
grant select, insert, update, delete on public.company_module_settings to authenticated;
grant select, insert, update, delete on public.company_custom_fields to authenticated;
grant select, insert, update, delete on public.company_custom_field_values to authenticated;
