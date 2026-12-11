-- ============================================================================
-- Gestion Stock Pro — inventaire de schéma EN LECTURE SEULE
-- Projet cible : kguywkmfiddztkpotmbo
--
-- Objectif : produire l'inventaire complet décrit dans la phase
-- "SUPABASE MIGRATION RECONCILIATION & CONTROLLED DATABASE ACCESS".
--
-- GARANTIES :
--   * uniquement des SELECT sur les catalogues système ;
--   * aucun DDL, aucun DML, aucun DELETE, aucun TRUNCATE, aucun DROP ;
--   * aucune désactivation de RLS ;
--   * aucun contenu métier (au mieux des estimations de volume).
--
-- UTILISATION : Supabase Dashboard > SQL Editor, en tant que propriétaire du
-- projet (accès en lecture). Exécuter chaque bloc séparément et exporter les
-- résultats en CSV. Ne jamais coller de clé secrète dans ce fichier.
-- ============================================================================

-- 1. Historique des migrations réellement enregistré par Supabase.
--    À comparer aux 20 fichiers de supabase/migrations/.
select version, name, inserted_at
from supabase_migrations.schema_migrations
order by version;

-- 2. Tables, RLS activée/forcée, commentaires.
select n.nspname                               as schema,
       c.relname                               as table_name,
       c.relkind                               as kind,          -- r = table, p = partitionnée
       c.relrowsecurity                        as rls_enabled,
       c.relforcerowsecurity                   as rls_forced,
       pg_catalog.obj_description(c.oid, 'pg_class') as comment
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r', 'p')
  and n.nspname not in ('pg_catalog', 'information_schema')
  and n.nspname not like 'pg_toast%'
order by 1, 2;

-- 3. Colonnes, types, nullabilité, valeurs par défaut.
select table_schema, table_name, ordinal_position, column_name,
       data_type, udt_name, is_nullable, column_default
from information_schema.columns
where table_schema not in ('pg_catalog', 'information_schema')
order by table_schema, table_name, ordinal_position;

-- 4. Types ENUM.
select n.nspname      as schema,
       t.typname      as enum_name,
       e.enumlabel    as enum_value,
       e.enumsortorder
from pg_type t
join pg_enum e on e.enumtypid = t.oid
join pg_namespace n on n.oid = t.typnamespace
order by 1, 2, 4;

-- 5. Contraintes : clés primaires, étrangères, uniques, CHECK.
select n.nspname                 as schema,
       c.relname                 as table_name,
       con.conname               as constraint_name,
       con.contype               as constraint_type,  -- p, f, u, c, x
       pg_get_constraintdef(con.oid) as definition
from pg_constraint con
join pg_class c on c.oid = con.conrelid
join pg_namespace n on n.oid = c.relnamespace
where n.nspname not in ('pg_catalog', 'information_schema')
order by 1, 2, 3;

-- 6. Index.
select schemaname, tablename, indexname, indexdef
from pg_indexes
where schemaname not in ('pg_catalog', 'information_schema')
order by 1, 2, 3;

-- 7. Vues (dont stock_balances).
select table_schema, table_name, view_definition
from information_schema.views
where table_schema not in ('pg_catalog', 'information_schema')
order by 1, 2;

-- 8. Fonctions publiques et privées.
--    Le corps n'est pas extrait : seule une empreinte md5 permet de comparer
--    sans exposer inutilement du SQL sensible.
select n.nspname                                  as schema,
       p.proname                                  as function_name,
       pg_get_function_identity_arguments(p.oid)  as arguments,
       pg_get_function_result(p.oid)              as returns,
       p.prosecdef                                as security_definer,
       p.proconfig                                as config,
       l.lanname                                  as language,
       md5(pg_get_functiondef(p.oid))             as definition_hash
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
join pg_language l on l.oid = p.prolang
where n.nspname in ('public', 'private')
  and p.prokind = 'f'
order by 1, 2, 3;

-- 9. Triggers non internes.
select n.nspname                    as schema,
       c.relname                    as table_name,
       t.tgname                     as trigger_name,
       t.tgenabled                  as enabled,   -- O = actif, D = désactivé
       pg_get_triggerdef(t.oid)     as definition
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where not t.tgisinternal
  and n.nspname not in ('pg_catalog', 'information_schema')
order by 1, 2, 3;

-- 10. Politiques RLS.
select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname not in ('pg_catalog', 'information_schema')
order by 1, 2, 3;

-- 11. Privilèges des rôles exposés à l'API.
select table_schema, table_name, grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee in ('anon', 'authenticated', 'service_role')
order by 1, 2, 3, 4;

-- 12. Extensions installées.
select e.extname, e.extversion, n.nspname as schema
from pg_extension e
join pg_namespace n on n.oid = e.extnamespace
order by 1;

-- 13. Volumes estimés (aucun contenu métier) et fraîcheur des statistiques.
select schemaname, relname, n_live_tup as estimated_rows, n_dead_tup,
       last_vacuum, last_autovacuum, last_analyze, last_autoanalyze
from pg_stat_user_tables
where schemaname = 'public'
order by relname;

-- 14. Taille des tables et index (utile pour le plan de performance).
select n.nspname                                as schema,
       c.relname                                as table_name,
       pg_size_pretty(pg_relation_size(c.oid))  as table_size,
       pg_size_pretty(pg_indexes_size(c.oid))   as indexes_size,
       pg_size_pretty(pg_total_relation_size(c.oid)) as total_size
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where c.relkind = 'r'
  and n.nspname = 'public'
order by pg_total_relation_size(c.oid) desc;

-- ============================================================================
-- FIN. Aucun ordre d'écriture ne doit être ajouté à ce fichier.
-- ============================================================================
