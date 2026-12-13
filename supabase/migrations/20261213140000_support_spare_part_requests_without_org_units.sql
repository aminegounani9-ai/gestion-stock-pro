-- Allow non-admin spare-part requests without an organizational unit only when the company disabled that structure.
create or replace function private.company_organizational_units_enabled(p_company_id uuid, p_module_key text)
returns boolean
language sql
stable
security definer
set search_path to ''
as $function$
  select coalesce(
    (select (s.settings #>> '{organizationalUnits,enabled}')::boolean
     from public.company_module_settings s
     where s.company_id = p_company_id and s.module_key = p_module_key),
    (select (g.settings #>> '{organizationalUnits,enabled}')::boolean
     from public.company_module_settings g
     where g.company_id = p_company_id and g.module_key = 'global'),
    true
  );
$function$;

revoke all on function private.company_organizational_units_enabled(uuid,text) from public;
grant execute on function private.company_organizational_units_enabled(uuid,text) to authenticated;

do $migration$
declare
  v_definition text;
  v_original text;
begin
  select pg_get_functiondef(
    'public.create_spare_part_issue_request(uuid,text,jsonb,text,text,text,text,text,date,text,uuid,uuid,uuid,uuid,uuid,uuid)'::regprocedure
  ) into v_definition;
  v_original := v_definition;

  v_definition := replace(
    v_definition,
    'if not private.has_company_access(p_company_id,array[''owner'',''admin'']) and p_unit_id is null then',
    'if not private.has_company_access(p_company_id,array[''owner'',''admin'']) and p_unit_id is null and private.company_organizational_units_enabled(p_company_id,''spareParts'') then'
  );

  v_definition := replace(
    v_definition,
    'if not private.has_company_access(p_company_id,array[''owner'',''admin'']) and not exists(',
    'if not private.has_company_access(p_company_id,array[''owner'',''admin'']) and p_unit_id is not null and not exists('
  );

  if v_definition = v_original then
    raise exception 'Expected unit checks were not found in create_spare_part_issue_request; migration aborted.';
  end if;

  execute v_definition;
end;
$migration$;
