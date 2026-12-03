create or replace function public.admin_list_sophal_sso_users()
returns table(stock_auth_user_id uuid,email text,display_name text,member_role text,is_active boolean)
language sql
security definer
set search_path = pg_catalog
as $$
  select cm.user_id,u.email,
    coalesce(nullif(btrim(u.raw_user_meta_data->>'full_name'),''),nullif(btrim(u.raw_user_meta_data->>'name'),''),u.email),
    cm.role,cm.is_active
  from public.company_members cm
  join auth.users u on u.id=cm.user_id
  where cm.company_id='496c6d2b-df22-4859-af96-48196b0a39c3'::uuid
  order by lower(coalesce(u.email,'')),cm.user_id
$$;

create or replace function public.admin_list_engineering_sso_identities()
returns table(engineering_user_id text,engineering_username text,stock_auth_user_id uuid,stock_email text,stock_display_name text,is_active boolean)
language sql
security definer
set search_path = pg_catalog
as $$
  select i.engineering_user_id,i.engineering_username,i.stock_auth_user_id,u.email,
    coalesce(nullif(btrim(u.raw_user_meta_data->>'full_name'),''),nullif(btrim(u.raw_user_meta_data->>'name'),''),u.email),
    i.is_active
  from private.engineering_sso_identities i
  left join auth.users u on u.id=i.stock_auth_user_id
  where i.company_id='496c6d2b-df22-4859-af96-48196b0a39c3'::uuid
  order by lower(i.engineering_username),i.engineering_user_id
$$;

revoke all on function public.admin_list_sophal_sso_users() from public,anon,authenticated;
revoke all on function public.admin_list_engineering_sso_identities() from public,anon,authenticated;
grant execute on function public.admin_list_sophal_sso_users() to service_role;
grant execute on function public.admin_list_engineering_sso_identities() to service_role;
revoke all on function public.admin_set_engineering_sso_identity(text,text,uuid,boolean) from public,anon,authenticated;
grant execute on function public.admin_set_engineering_sso_identity(text,text,uuid,boolean) to service_role;
