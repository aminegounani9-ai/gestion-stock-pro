alter table public.company_module_settings drop constraint if exists company_module_settings_module_key_check;
alter table public.company_module_settings add constraint company_module_settings_module_key_check check (module_key ~ '^[a-z][A-Za-z0-9_-]{0,63}$');
alter table public.company_custom_fields drop constraint if exists company_custom_fields_module_key_check;
alter table public.company_custom_fields add constraint company_custom_fields_module_key_check check (module_key ~ '^[a-z][A-Za-z0-9_-]{0,63}$');
alter table public.company_custom_field_values drop constraint if exists company_custom_field_values_module_key_check;
alter table public.company_custom_field_values add constraint company_custom_field_values_module_key_check check (module_key ~ '^[a-z][A-Za-z0-9_-]{0,63}$');
