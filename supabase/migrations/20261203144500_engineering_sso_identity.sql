-- Secure, one-to-one Engineering → SOPHAL Stock Pro identity mapping.
create schema if not exists private;

create table if not exists private.engineering_sso_identities (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null default '496c6d2b-df22-4859-af96-48196b0a39c3'::uuid,
  engineering_user_id text not null,
  engineering_username text not null,
  stock_auth_user_id uuid not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid null references auth.users(id) on delete set null,
  constraint engineering_sso_identity_sophal_only
    check (company_id = '496c6d2b-df22-4859-af96-48196b0a39c3'::uuid),
  constraint engineering_sso_identity_engineering_user_unique unique (engineering_user_id),
  constraint engineering_sso_identity_stock_user_unique unique (stock_auth_user_id),
  constraint engineering_sso_identities_stock_auth_user_id_fkey
    foreign key (stock_auth_user_id) references auth.users(id) on delete restrict
);

create table if not exists private.engineering_sso_used_nonces (
  nonce_hash text primary key,
  expires_at timestamptz not null,
  consumed_at timestamptz not null default now()
);

create index if not exists engineering_sso_identity_active_idx
  on private.engineering_sso_identities (is_active)
  where is_active = true;

alter table private.engineering_sso_identities enable row level security;
alter table private.engineering_sso_used_nonces enable row level security;

revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;
revoke all on table private.engineering_sso_identities, private.engineering_sso_used_nonces from public, anon, authenticated;
grant select, insert, update, delete on table private.engineering_sso_identities, private.engineering_sso_used_nonces to service_role;

create or replace function public.admin_set_engineering_sso_identity(
  p_engineering_user_id text,
  p_engineering_username text,
  p_stock_auth_user_id uuid,
  p_is_active boolean
) returns boolean
language plpgsql
security definer
set search_path to 'pg_catalog', 'private'
as $function$
begin
  if p_engineering_user_id is null or length(trim(p_engineering_user_id)) = 0 or length(p_engineering_user_id) > 128 then
    raise exception 'invalid_engineering_user_id';
  end if;
  if p_is_active and p_stock_auth_user_id is null then
    raise exception 'stock_auth_user_required';
  end if;
  if p_stock_auth_user_id is null then
    update private.engineering_sso_identities
      set is_active = false, updated_at = now()
      where engineering_user_id = p_engineering_user_id;
    return true;
  end if;
  insert into private.engineering_sso_identities(
    company_id, engineering_user_id, engineering_username, stock_auth_user_id, is_active, updated_at
  ) values (
    '496c6d2b-df22-4859-af96-48196b0a39c3'::uuid,
    p_engineering_user_id, coalesce(p_engineering_username,''), p_stock_auth_user_id, p_is_active, now()
  )
  on conflict (engineering_user_id) do update
    set engineering_username = excluded.engineering_username,
        stock_auth_user_id = excluded.stock_auth_user_id,
        is_active = excluded.is_active,
        updated_at = now()
    where private.engineering_sso_identities.company_id = '496c6d2b-df22-4859-af96-48196b0a39c3'::uuid;
  return true;
end;
$function$;

create or replace function public.consume_engineering_sso_nonce(
  p_nonce_hash text,
  p_expires_at timestamptz
) returns boolean
language plpgsql
security definer
set search_path to 'pg_catalog', 'private'
as $function$
begin
  if p_nonce_hash is null or length(p_nonce_hash) <> 64 or p_expires_at <= now() or p_expires_at > now() + interval '90 seconds' then
    return false;
  end if;
  insert into private.engineering_sso_used_nonces(nonce_hash, expires_at)
  values (p_nonce_hash, p_expires_at)
  on conflict (nonce_hash) do nothing;
  return found;
end;
$function$;

create or replace function public.resolve_engineering_sso_identity(p_engineering_user_id text)
returns table(stock_auth_user_id uuid, company_id uuid)
language sql
security definer
set search_path to 'pg_catalog', 'private'
as $function$
  select i.stock_auth_user_id, i.company_id
  from private.engineering_sso_identities i
  where i.engineering_user_id = p_engineering_user_id
    and i.is_active = true
    and i.company_id = '496c6d2b-df22-4859-af96-48196b0a39c3'::uuid
  limit 1
$function$;

-- SECURITY DEFINER RPCs are callable only by the server-side service role.
revoke all on function public.admin_set_engineering_sso_identity(text,text,uuid,boolean) from public, anon, authenticated;
revoke all on function public.consume_engineering_sso_nonce(text,timestamptz) from public, anon, authenticated;
revoke all on function public.resolve_engineering_sso_identity(text) from public, anon, authenticated;
grant execute on function public.admin_set_engineering_sso_identity(text,text,uuid,boolean) to service_role;
grant execute on function public.consume_engineering_sso_nonce(text,timestamptz) to service_role;
grant execute on function public.resolve_engineering_sso_identity(text) to service_role;
