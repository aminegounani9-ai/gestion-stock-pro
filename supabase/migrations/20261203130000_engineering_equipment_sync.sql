-- Engineering -> Gestion Stock Pro equipment synchronization
-- Keeps Engineering's original UUID and tag so every equipment record is traceable.
alter table public.org_equipment
  add column if not exists source_system text,
  add column if not exists source_equipment_uuid text,
  add column if not exists source_site text,
  add column if not exists source_unit text,
  add column if not exists source_group text,
  add column if not exists source_zone text,
  add column if not exists commissioned_at text,
  add column if not exists source_updated_at timestamptz;

create unique index if not exists org_equipment_engineering_source_uidx
  on public.org_equipment(company_id, source_system, source_equipment_uuid)
  where source_system is not null and source_equipment_uuid is not null;

create table if not exists public.engineering_equipment_sync_nonces (
  id bigint generated always as identity primary key,
  company_id uuid not null,
  nonce text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  unique(company_id, nonce)
);
alter table public.engineering_equipment_sync_nonces enable row level security;
-- This replay-protection table is server-only; never expose nonce values through the Data API.
revoke all on table public.engineering_equipment_sync_nonces from public, anon, authenticated;
grant all on table public.engineering_equipment_sync_nonces to service_role;
revoke all on sequence public.engineering_equipment_sync_nonces_id_seq from public, anon, authenticated;
grant usage, select on sequence public.engineering_equipment_sync_nonces_id_seq to service_role;

-- Generic Engineering site buckets preserve QC / Microbiology classifications
-- that do not yet exist in the Stock Pro organization tree.
insert into public.org_sites(company_id, code, name, is_active)
values
 ('496c6d2b-df22-4859-af96-48196b0a39c3','ENG-S1','Engineering — Site 01',true),
 ('496c6d2b-df22-4859-af96-48196b0a39c3','ENG-S2','Engineering — Site 02',true)
on conflict(company_id, code) do nothing;

insert into public.org_units(company_id, site_id, code, name, is_active)
select '496c6d2b-df22-4859-af96-48196b0a39c3', s.id, u.code, u.name, true
from (values
 ('ENG-S1','QC__S01','QC — Site 01'),
 ('ENG-S1','MICROBIOLOGIE__S01','Microbiologie — Site 01'),
 ('ENG-S2','MICROBIOLOGIE__S02','Microbiologie — Site 02')
) as u(site_code,code,name)
join public.org_sites s
  on s.company_id='496c6d2b-df22-4859-af96-48196b0a39c3' and s.code=u.site_code
on conflict(company_id, site_id, code) do nothing;
