# SUPABASE_MIGRATION_VALIDATION

Phase : **SUPABASE MIGRATION RECONCILIATION & CONTROLLED DATABASE ACCESS** — Étape 6  
Date : 2026-12-11  
Projet : `kguywkmfiddztkpotmbo`  
Statut : **aucune migration exécutée — validation limitée à l’audit en lecture seule**

> Ce document est le rapport final de la phase. Il ne constitue **pas** une autorisation de migration.
> L’étape 5 (exécution contrôlée) n’a pas été engagée : aucune autorisation explicite n’a été reçue et
> aucun accès SQL/management n’est disponible sur ce poste.

## 1. Périmètre réellement exécuté

| Étape de la procédure | Exécutée ? | Détail |
|---|---|---|
| 1. Inventaire | Oui | 20 migrations locales, 51 tables attendues par le code, 23 RPC attendues |
| 2. Comparaison | Partielle | Existence des tables/vue vérifiée via REST `limit=0` ; historique, RLS, RPC, index, triggers non vérifiables sans SQL |
| 3. Plan de réconciliation | Oui | `SUPABASE_RECONCILIATION_REPORT.md` |
| 4. Accès contrôlé | Non | Aucun token de management, aucune connexion SQL, aucun accès CLI |
| 5. Exécution contrôlée | **Non** | Aucune autorisation, aucun accès — rien n’a été appliqué |
| 6. Rapport final | Oui | Ce document |

## 2. Migrations examinées

20 fichiers SQL dans `supabase/migrations/`, tous à version unique sur 14 chiffres
(`npm run audit:migrations` : OK).

| # | Fichier | Objet principal | Statut |
|---|---|---|---|
| 1 | `20261117120000_invitation_only_user_management.sql` | invitations / adhésion auto | Examinée, non appliquée ici |
| 2 | `20261117130000_stock_balance_and_negative_stock.sql` | vue `stock_balances`, stock négatif | Examinée, non appliquée ici |
| 3 | `20261117133000_atomic_purchase_sales.sql` | réception achat, vente atomique | Examinée, non appliquée ici |
| 4 | `20261117150000_inventory_operations_modules.sql` | transferts / inventaires / retours | Examinée, non appliquée ici |
| 5 | `20261117151000_inventory_operation_indexes.sql` | index opérations | Examinée, non appliquée ici |
| 6 | `20261117152000_tenant_integrity_policies.sql` | intégrité multi-entreprises | Examinée, non appliquée ici |
| 7 | `20261117160000_payment_transactions.sql` | paiements | Examinée, non appliquée ici |
| 8 | `20261117161000_payment_balance_guard.sql` | garde de solde | Examinée, non appliquée ici |
| 9 | `20261117162000_role_based_access.sql` | politiques par rôle | Examinée, non appliquée ici |
| 10 | `20261117163000_sales_role_stock_permissions.sql` | permissions stock ventes | Examinée, non appliquée ici |
| 11 | `20261117164000_secure_company_user_listing.sql` | listage sécurisé utilisateurs | Examinée, non appliquée ici |
| 12 | `20261117165000_invitation_admin_delete.sql` | suppression invitation admin | Examinée, non appliquée ici |
| 13 | `20261117170000_harden_membership_admin_and_payment_index.sql` | durcissement admin + index | Examinée, non appliquée ici |
| 14 | `20261119170000_project_management_suite.sql` | suite projets | Examinée, non appliquée ici |
| 15 | `20261119171000_project_task_tenant_integrity.sql` | intégrité tâches | Examinée, non appliquée ici |
| 16 | `20261119172000_project_management_scope_policies.sql` | politiques de périmètre | Examinée, non appliquée ici |
| 17 | `20261119173000_project_change_requests.sql` | demandes de changement | Examinée, non appliquée ici |
| 18 | `20261119174000_project_task_assignees.sql` | assignés aux tâches | Examinée, non appliquée ici |
| 19 | `20261122100500_spare_part_approval_roles_and_notifications.sql` | rôles pièces + notifications | Examinée, non appliquée ici |
| 20 | `20261122101500_revoke_direct_execution_for_spare_request_notification_trigger.sql` | révocation trigger | Examinée, non appliquée ici |

## 3. Migrations appliquées

**Aucune.** Aucune migration n’a été appliquée, réparée, marquée ou retirée pendant cette phase.

## 4. Migrations ignorées et raisons

| Catégorie | Nombre | Raison |
|---|---|---|
| Migrations locales non exécutées | 20 / 20 | Pas d’accès SQL/management, pas d’autorisation explicite, pas de staging validé |
| Réparation d’historique (`migration repair`) | 0 | Historique distant non exportable ici (`PGRST106` sur `supabase_migrations`) |
| Baseline des 42 tables non versionnées | 0 | Nécessite un dump de schéma contrôlé, non disponible |
| Edge function `platform-telemetry` | 0 | Source absente du dépôt ; déploiement externe non vérifiable |

## 5. Objets vérifiés (lecture seule)

Méthode : `GET /rest/v1/<objet>?select=*&limit=0` avec la clé publishable déjà présente dans le code.
Aucune ligne retournée, aucune fonction RPC appelée, aucune écriture.

- **62 objets interrogés** (union migrations locales + tables utilisées par le code).
- **55 objets présents** (HTTP 200).
- **7 objets protégés** (HTTP 401 / `42501`, comportement attendu pour des tables sensibles) :
  `platform_app_errors`, `platform_audit_logs`, `platform_deployments`, `platform_security_events`,
  `warehouse_service_assignments`, `warehouse_unit_assignments`, `warehouse_user_access`.
- **0 objet en 404** parmi les objets attendus.
- **19 tables + 1 vue** créées par les migrations locales : toutes présentes.
- **42 tables utilisées par le code** ne sont créées par **aucune** migration locale (dérive
  d’historique, déjà documentée dans `docs/MIGRATION_RECONCILIATION.md`).

Colonnes critiques vérifiées (HTTP 200) : `project_tasks.parent_task_id`,
`stock_balances(product_id, warehouse_id, quantity_on_hand)`,
`companies(custom_domain, custom_domain_status)`,
`notifications(title, message, is_read, created_at)`,
`spare_part_details(part_number, criticality, safety_stock, reorder_point)`,
`user_scope_assignments(scope_type, scope_id, can_view)`,
`user_module_permissions(module_key, can_view, can_create, can_edit, can_delete)`.

## 6. Tests RLS

**Non exécutés.** Les tests d’isolation multi-entreprises exigent des sessions authentifiées réelles
et un accès contrôlé ; ils ne peuvent pas être réalisés avec le rôle anonyme. Aucune politique n’a été
créée, modifiée ou désactivée.

À planifier après accès :

1. Deux entreprises de test, deux utilisateurs par entreprise.
2. Lecture/écriture croisées refusées sur chaque table métier.
3. Vérification des rôles `owner` / `admin` / `manager` / `warehouse` / `sales` / `viewer`.
4. Vérification des périmètres site/service/unité/entrepôt.
5. Vérification des RPC `security definer` et de leur `search_path`.

## 7. Résultats

| Contrôle | Résultat |
|---|---|
| `npm test` | 25/25 |
| `npm run typecheck` | OK |
| `npm run build` | OK |
| `npm run audit:migrations` | OK (20 fichiers, versions uniques) |
| CI GitHub Actions (`b3555f1`) | success |
| Existence tables/vue attendues | OK |
| Historique de migrations | Non vérifiable |
| RLS / RPC / index / triggers / contraintes | Non vérifiés |
| Migration appliquée | Aucune |

## 8. Risques restants

1. **Divergence silencieuse** des fonctions RPC et des politiques RLS entre dépôt et production.
2. **Historique distant non exporté** : impossible d’affirmer quelles versions sont réellement
   enregistrées.
3. **42 tables sans baseline versionnée** : une reconstruction depuis Git ne reproduirait pas la base.
4. **Aucun staging identifié** : les futures migrations ne peuvent pas être validées hors production.
5. **Sauvegarde/PITR non confirmés** depuis ce poste.
6. **RPC `start_demo_workspace`** utilisée par l’application mais non versionnée.
7. **Edge function `platform-telemetry`** référencée par le workflow mais absente du dépôt.

## 9. État de la base de production

- La base répond et expose les tables attendues.
- Aucune modification n’a été effectuée par cette phase : schéma, données, politiques et privilèges
  sont **inchangés**.
- L’application en production continue de fonctionner sur l’état actuel.
- La base **n’est pas certifiée réconciliée** : la réconciliation reste à terminer avec un accès SQL
  contrôlé.

## 10. Conditions à remplir avant toute migration de production

1. Cible de production confirmée (voir `PRODUCTION_TARGET_AUDIT.md`).
2. Domaine et routage validés, URLs Supabase Auth vérifiées.
3. Historique distant exporté et comparé aux 20 migrations locales.
4. Sauvegarde ou point de restauration testé.
5. Staging disponible et migrations additives validées dessus.
6. Tests RLS et isolation multi-entreprises satisfaisants.
7. Build de production valide et procédure de rollback écrite.
8. **Autorisation explicite écrite** avant toute exécution en production.

**Attestation : aucune migration destructive, aucun `db reset`, aucun `db push`, aucun effacement de
données, aucune désactivation RLS, aucune lecture de données métier.**
