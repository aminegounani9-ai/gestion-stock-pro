-- Until module-level scope-aware value reads are wired into every feature form,
-- keep polymorphic custom values visible only to company configuration managers.
drop policy if exists company_custom_field_values_read on public.company_custom_field_values;
create policy company_custom_field_values_read on public.company_custom_field_values
for select to authenticated
using (
  private.has_company_access(company_id, array['owner','admin'])
  or exists (
    select 1 from public.user_module_permissions p
    where p.company_id = company_custom_field_values.company_id
      and p.user_id = (select auth.uid())
      and p.module_key = 'settings'
      and p.can_edit = true
  )
);
