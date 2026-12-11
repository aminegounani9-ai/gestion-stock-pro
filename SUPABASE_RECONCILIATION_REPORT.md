# SUPABASE_RECONCILIATION_REPORT

Phase : **SUPABASE MIGRATION RECONCILIATION & CONTROLLED DATABASE ACCESS**  
Date : 2026-12-11  
Projet : `kguywkmfiddztkpotmbo` (`https://kguywkmfiddztkpotmbo.supabase.co`)  
Statut : **audit en lecture seule — aucune migration exécutée, aucune donnée modifiée**

## 0. Résumé exécutif

- 20 fichiers de migration SQL existent dans le dépôt.
- Les 19 tables et la vue `stock_balances` créées par ces 20 fichiers **existent toutes dans la base
  distante** (vérifié par requêtes REST `select=*&limit=0`).
- **42 tables utilisées par le code frontend ne sont créées par aucune migration du dépôt.** Elles
  proviennent d’un historique de base non versionné localement. C’est la principale source de dérive.
- 7 tables supplémentaires existent mais renvoient `42501` (permission refusée) au rôle anonyme :
  elles ne sont donc **pas absentes**, elles sont protégées par privilèges/RLS.
- L’historique de migrations distant (`supabase_migrations.schema_migrations`) n’est pas exposé via
  l’API REST publique (`PGRST106`). Le nombre de 91 entrées distantes est repris de l’audit antérieur
  documenté dans `docs/MIGRATION_RECONCILIATION.md` ; il n’a pas pu être revérifié ici.
- Les 23 fonctions RPC attendues par le code n’ont **pas été appelées** (risque d’effet de bord).
  Leur existence et leur signature restent à vérifier avec un accès SQL contrôlé.
- **Aucune migration n’a été appliquée, réparée, annulée ou supprimée.** Aucune politique RLS n’a été
  désactivée. Aucune donnée n’a été lue au-delà de `limit=0` (aucune ligne retournée).

## 1. Étape 1 — Inventaire

### 1.1 Accès utilisé

- URL publique du projet et clé publishable déjà présente dans `src/lib/supabase.ts`.
- Requêtes HTTP **GET** uniquement, avec `select=*&limit=0` (aucune ligne retournée).
- Aucune clé secrète, aucun mot de passe, aucun token de management.
- Aucune fonction RPC appelée.
- Aucune écriture, aucun DDL, aucun `DELETE`, `INSERT`, `UPDATE`, `TRUNCATE` ou `DROP`.

### 1.2 Migrations locales

20 fichiers, versions uniques sur 14 chiffres, validés par `npm run audit:migrations`.

| # | Fichier | Objet principal |
|---|---|---|
| 1 | `20261117120000_invitation_only_user_management.sql` | invitations, adhésion automatique, garde d’inscription |
| 2 | `20261117130000_stock_balance_and_negative_stock.sql` | vue `stock_balances`, blocage stock négatif |
| 3 | `20261117133000_atomic_purchase_sales.sql` | réception achat, vente atomique |
| 4 | `20261117150000_inventory_operations_modules.sql` | transferts, inventaires, retours |
| 5 | `20261117151000_inventory_operation_indexes.sql` | index opérations |
| 6 | `20261117152000_tenant_integrity_policies.sql` | politiques d’intégrité multi-entreprises |
| 7 | `20261117160000_payment_transactions.sql` | paiements |
| 8 | `20261117161000_payment_balance_guard.sql` | garde de solde de paiement |
| 9 | `20261117162000_role_based_access.sql` | politiques par rôle |
| 10 | `20261117163000_sales_role_stock_permissions.sql` | permissions stock du rôle ventes |
| 11 | `20261117164000_secure_company_user_listing.sql` | listage sécurisé des utilisateurs |
| 12 | `20261117165000_invitation_admin_delete.sql` | suppression d’invitation par admin |
| 13 | `20261117170000_harden_membership_admin_and_payment_index.sql` | durcissement admin + index paiement |
| 14 | `20261119170000_project_management_suite.sql` | suite projets (tâches, jalons, risques, etc.) |
| 15 | `20261119171000_project_task_tenant_integrity.sql` | intégrité multi-entreprises des tâches |
| 16 | `20261119172000_project_management_scope_policies.sql` | politiques de périmètre projets |
| 17 | `20261119173000_project_change_requests.sql` | demandes de changement |
| 18 | `20261119174000_project_task_assignees.sql` | assignés aux tâches |
| 19 | `20261122100500_spare_part_approval_roles_and_notifications.sql` | rôles d’approbation pièces + notifications |
| 20 | `20261122101500_revoke_direct_execution_for_spare_request_notification_trigger.sql` | révocation d’exécution directe |

Objets locaux déclarés :

- **19 tables** : `expenses`, `inventory_count_items`, `inventory_counts`, `payment_transactions`,
  `project_change_requests`, `project_documents`, `project_issues`, `project_meetings`,
  `project_milestones`, `project_raci`, `project_risks`, `project_task_assignees`,
  `project_task_comments`, `project_task_dependencies`, `stock_return_items`, `stock_returns`,
  `stock_transfer_items`, `stock_transfers`, `user_invitations`.
- **1 vue** : `stock_balances`.
- **14 fonctions** (privées et publiques), dont `prevent_negative_stock`, `create_stock_sale`,
  `receive_purchase_order`, `create_stock_transfer`, `post_inventory_count`, `create_stock_return`,
  `validate_payment_transaction`, `list_company_users`, `notify_spare_part_request_roles`,
  `can_access_spare_request`, `process_spare_part_request`.
- **40 créations d’index**, **83 instructions de politiques** (77 paires table+nom uniques, certaines
  recréées après `drop policy if exists`), **5 triggers**, **1 ajout de colonne**
  (`project_tasks.parent_task_id`).
- Aucun `drop table`, `drop column`, `truncate`, `delete` ou `drop schema` destructif.
- 21 `insert` présents uniquement dans des corps de fonctions ou des seeds internes, aucun seed de
  production exécuté ici.

### 1.3 Objets attendus par le code

- **51 tables** référencées via `.from("…")`.
- **23 fonctions RPC** référencées via `.rpc("…")`, dont :
  `approve_inventory_count`, `approve_stock_transfer`, `create_inventory_count_draft`,
  `create_spare_part_issue_request`, `create_stock_return`, `create_stock_sale`,
  `create_stock_transfer`, `dispatch_stock_transfer`, `issue_spare_part`,
  `list_company_users_with_names`, `list_spare_part_requesters`, `owner_platform_metrics`,
  `process_spare_part_request`, `receive_purchase_order`, `receive_stock_transfer`,
  `register_opening_stock`, `register_stock_lot`, `reserve_spare_part`,
  `save_warehouse_configuration`, `set_spare_part_physical_stock`, `start_demo_workspace`,
  `update_spare_part_reservation`.
- Fonction Edge attendue par le monitoring mais absente du dépôt :
  `platform-telemetry` (le workflow poste vers `/functions/v1/platform-telemetry`).

### 1.4 Inventaire distant (lecture seule)

62 objets nommés ont été interrogés (union des objets créés localement et des tables utilisées par
le code) :

- **55 objets répondent HTTP 200** (existent et sont interrogeables par le rôle public).
- **7 objets répondent HTTP 401 / code `42501`** : ils existent mais l’accès anonyme est refusé
  (`platform_app_errors`, `platform_audit_logs`, `platform_deployments`,
  `platform_security_events`, `warehouse_service_assignments`, `warehouse_unit_assignments`,
  `warehouse_user_access`). C’est le comportement attendu pour des tables sensibles.
- **0 objet en 404** : aucune table attendue ne semble absente du schéma exposé.

Colonnes critiques vérifiées en lecture (`select=…&limit=0`, HTTP 200) :
`project_tasks.parent_task_id`, `stock_balances(product_id, warehouse_id, quantity_on_hand)`,
`notifications(title, message, is_read, created_at)`,
`companies(custom_domain, custom_domain_status)`,
`spare_part_details(part_number, criticality, safety_stock, reorder_point)`,
`user_scope_assignments(scope_type, scope_id, can_view)`,
`user_module_permissions(module_key, can_view, can_create, can_edit, can_delete)`.

## 2. Étape 2 — Comparaison

| Élément | Base distante | Migrations Git | Attendu par le code | Verdict |
|---|---|---|---|---|
| Tables créées par les fichiers locaux | Présentes (19/19) | 19 fichiers | Oui | **Cohérent au niveau existence** |
| Vue `stock_balances` | Présente | 1 fichier | Oui | **Cohérent** |
| Tables de base (`companies`, `products`, `warehouses`, `stock_movements`, etc.) | Présentes (dont 7 protégées) | **Aucune création locale** | Oui | **Dérive : historique de base non versionné** |
| Tables plateforme | Présentes mais protégées | **Aucune** | Oui | **Dérive de versionnement** |
| Historique `schema_migrations` | Non exposé (`PGRST106`) | 20 versions locales | — | **Non vérifiable ici** |
| Fonctions RPC | Non vérifiées (non appelées) | 14 fonctions locales | 23 RPC | **À vérifier avec accès SQL** |
| Politiques RLS | Non vérifiées | 83 instructions, 77 paires uniques | Oui | **À vérifier avec accès SQL** |
| Index / triggers / contraintes / ENUM | Non vérifiés | 40 index, 5 triggers, 1 colonne | Oui | **À vérifier avec accès SQL** |
| Edge function `platform-telemetry` | Référencée par le workflow | Absente | Oui | **Dérive de versionnement** |
| RPC `start_demo_workspace` | Utilisée par l’application | Absente | Oui | **Dérive de versionnement** |

### Interprétation

1. La présence de toutes les tables locales dans la base distante suggère que les migrations 2 à 20
   ont été appliquées **au moins partiellement**. Cela ne prouve pas que les politiques, index,
   triggers et fonctions associés sont dans l’état attendu.
2. L’absence locale des 42 tables de base confirme que le dépôt ne contient pas l’historique complet
   (cohérent avec les 91 entrées distantes déjà documentées).
3. `supabase db push` exécuté maintenant serait **dangereux** : il pourrait tenter de rejouer des
   migrations déjà appliquées, échouer sur des objets existants, ou appliquer des différences non
   revues.
4. Aucune migration ne doit être marquée « appliquée » sans comparaison réelle du schéma et de
   l’historique.

## 3. Étape 3 — Plan de réconciliation

> Aucune ligne de ce plan n’est exécutée. Chaque action nécessite une autorisation explicite et un
> accès contrôlé.

| # | Objet | État actuel | État attendu | Modification proposée | Risque | Compatibilité | Retour arrière | Validation |
|---|---|---|---|---|---|---|---|---|
| 1 | Historique distant (91 entrées) | Connu partiellement, non exporté | Inventaire complet version + nom | Exporter via CLI/Management API en lecture | Faible | Lecture seule | Aucun changement | Export archivé et comparé |
| 2 | 20 migrations locales | Tables présentes, métadonnées inconnues | Historique aligné | Comparer checksum/objets ; `migration repair --status applied` **uniquement** si identique | Moyen | Métadonnées seulement | Réexporter l’historique avant réparation | Revue objet par objet |
| 3 | 42 tables de base non versionnées | Présentes en production | Baseline versionnée | Capturer un dump de schéma, l’ajouter comme baseline revue (pas d’invention de SQL) | Moyen | Additif documentaire | Conserver dump + historique Git | Revue DBA |
| 4 | Fonctions RPC (23 attendues) | Non vérifiées | Signatures et corps attendus | Comparer `pg_proc` / dump ; corriger par `create or replace` revu | Élevé si divergence silencieuse | Forward-only | Snapshot avant changement | Tests RPC en staging |
| 5 | Politiques RLS (77 paires uniques) | Non vérifiées | Politiques attendues par rôle | Diff `pg_policies` ; recréer uniquement les politiques divergentes après revue | Élevé (sécurité) | Additif/remplacement contrôlé | Snapshot + script inverse explicite | Tests d’isolation multi-entreprises |
| 6 | Index / triggers / contraintes | Non vérifiés | Conformes aux migrations | Diff structurel ; ajouter les manquants | Moyen | Additif | Snapshot | Tests de performance et d’intégrité |
| 7 | RPC `start_demo_workspace` | Utilisée, non versionnée | Définition versionnée | Récupérer la définition, l’ajouter dans une migration additive revue | Moyen | Additif | Fichier de migration conservé | Test démo isolé en staging |
| 8 | Edge function `platform-telemetry` | Référencée par le workflow | Source versionnée | Ajouter la source au dépôt ou documenter son déploiement externe | Faible | Aucun impact base | Git revert | Revue du workflow |
| 9 | ENUM / extensions | Non vérifiés | Conformes | Inventaire `pg_type` / `pg_extension` | Faible | Lecture seule | Aucun | Rapport |

### Séquence recommandée (après autorisation)

1. Sauvegarde / point de restauration vérifié (PITR ou dump complet).
2. Export de l’historique `schema_migrations` et du schéma `public`.
3. Comparaison automatique objets/colonnes/politiques/fonctions/index/triggers.
4. Réparation **des métadonnées uniquement** pour les versions strictement identiques.
5. Baseline versionnée pour l’historique non récupérable.
6. Tests sur projet Supabase de staging.
7. Fenêtre de production avec validation explicite, migration additive uniquement.
8. Contrôle post-migration : RLS, isolation entre entreprises, RPC, application.

## 4. Étape 4 — Accès contrôlé requis

Pour terminer la réconciliation, les accès suivants sont nécessaires, avec le moindre privilège :

1. **Lecture** : connexion SQL en lecture seule ou token de management Supabase.
2. **Métadonnées** : accès à `supabase_migrations.schema_migrations`, `pg_policies`, `pg_proc`,
   `pg_indexes`, `pg_trigger`, `pg_constraint`, `pg_type`, `pg_extension`.
3. **Sauvegarde** : confirmation d’un backup/PITR récent et test de restauration.
4. **Écriture** : uniquement après revue, sur un projet de staging d’abord.
5. **Production** : autorisation explicite écrite avant toute migration.

Règles de sécurité appliquées :

- Ne jamais afficher ou enregistrer de clé secrète, mot de passe ou token.
- Ne jamais exécuter `db reset`, `db push` ou `apply_migration` sans inventaire et autorisation.
- Ne jamais supprimer une table, une colonne ou une donnée.
- Ne jamais désactiver RLS.
- Ne jamais remplacer des données réelles par des données de démonstration.
- Arrêter immédiatement en cas de divergence critique.

## 5. Risques restants

- Divergence silencieuse des fonctions RPC et politiques RLS (non vérifiables sans SQL).
- Historique distant non exporté et non comparé.
- Absence de baseline versionnée pour 42 tables de base.
- Aucun environnement de staging identifié dans le dépôt.
- Aucune confirmation de sauvegarde/PITR disponible depuis ce poste.
- Le workflow de monitoring dépend d’une Edge Function non versionnée.

## 6. Conclusion

La base distante **répond et semble contenir tous les objets attendus au niveau tables/vue**, mais la
réconciliation n’est **pas terminée** : l’historique, les politiques, les fonctions, les index, les
triggers et les contraintes doivent être comparés avec un accès SQL contrôlé. Aucune migration de
production ne doit être lancée avant :

1. export complet de l’historique distant ;
2. comparaison revue ;
3. sauvegarde/restauration vérifiée ;
4. validation en staging ;
5. autorisation explicite.

**Attestation : ce rapport a été produit sans exécuter de migration, sans modifier le schéma, sans
désactiver RLS et sans lire de données métier (requêtes `limit=0` uniquement).**
