-- Engineering owns its equipment master data. Stock Pro users may read and
-- attach compatible spare parts, but cannot insert, edit or delete source rows.
alter policy org_equipment_admin_insert on public.org_equipment
  with check (
    source_system is distinct from 'engineering'
    and private.has_module_permission(company_id, array['equipment'::text], 'create'::text)
    and private.can_access_spare_part_scope(company_id, site_id, unit_id, service_id, department_id, null::uuid, 'create'::text)
  );

alter policy org_equipment_admin_update on public.org_equipment
  using (
    source_system is distinct from 'engineering'
    and private.has_module_permission(company_id, array['equipment'::text], 'edit'::text)
    and private.can_manage_equipment_tag(company_id, equipment_tag, 'edit'::text)
  )
  with check (
    source_system is distinct from 'engineering'
    and private.has_module_permission(company_id, array['equipment'::text], 'edit'::text)
    and private.can_manage_equipment_tag(company_id, equipment_tag, 'edit'::text)
  );

alter policy org_equipment_admin_delete on public.org_equipment
  using (
    source_system is distinct from 'engineering'
    and private.has_module_permission(company_id, array['equipment'::text], 'delete'::text)
    and private.can_manage_equipment_tag(company_id, equipment_tag, 'delete'::text)
  );
