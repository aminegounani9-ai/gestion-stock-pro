-- Module-authorized users may read/write only custom values for modules they can access.
drop policy if exists company_custom_field_values_manage on public.company_custom_field_values;
drop policy if exists company_custom_field_values_read on public.company_custom_field_values;

create policy company_custom_field_values_module_read
on public.company_custom_field_values
for select
to authenticated
using (
  private.has_company_access(company_id)
  and (
    private.has_company_access(company_id, array['owner','admin'])
    or exists (
      select 1
      from public.user_module_permissions p
      where p.company_id = company_custom_field_values.company_id
        and p.user_id = (select auth.uid())
        and p.module_key = case
          when company_custom_field_values.module_key = 'sparePartRequests' then 'requests'
          else company_custom_field_values.module_key
        end
        and (p.can_view = true or p.can_edit = true or p.can_create = true)
    )
    or exists (
      select 1
      from public.user_module_permissions p
      where p.company_id = company_custom_field_values.company_id
        and p.user_id = (select auth.uid())
        and p.module_key = 'settings'
        and p.can_edit = true
    )
  )
);

create policy company_custom_field_values_module_write
on public.company_custom_field_values
for all
to authenticated
using (
  private.has_company_access(company_id)
  and (
    private.has_company_access(company_id, array['owner','admin'])
    or exists (
      select 1
      from public.user_module_permissions p
      where p.company_id = company_custom_field_values.company_id
        and p.user_id = (select auth.uid())
        and p.module_key = case
          when company_custom_field_values.module_key = 'sparePartRequests' then 'requests'
          else company_custom_field_values.module_key
        end
        and p.can_edit = true
    )
    or exists (
      select 1
      from public.user_module_permissions p
      where p.company_id = company_custom_field_values.company_id
        and p.user_id = (select auth.uid())
        and p.module_key = 'settings'
        and p.can_edit = true
    )
  )
)
with check (
  private.has_company_access(company_id)
  and (
    private.has_company_access(company_id, array['owner','admin'])
    or exists (
      select 1
      from public.user_module_permissions p
      where p.company_id = company_custom_field_values.company_id
        and p.user_id = (select auth.uid())
        and p.module_key = case
          when company_custom_field_values.module_key = 'sparePartRequests' then 'requests'
          else company_custom_field_values.module_key
        end
        and p.can_edit = true
    )
    or exists (
      select 1
      from public.user_module_permissions p
      where p.company_id = company_custom_field_values.company_id
        and p.user_id = (select auth.uid())
        and p.module_key = 'settings'
        and p.can_edit = true
    )
  )
);
