# Gestion Stock Pro V2 — Audit de référence

Date: 2026-12-11  
Branche de travail: `feature/gsp-v2-modernization`  
Base: `main`

## Périmètre inspecté

- Application: React 19, TypeScript, Vite 7, Supabase JS.
- Authentification: Supabase Auth, invitations et sessions anonymes de démonstration.
- Données: PostgreSQL multi-entreprises, isolation par `company_id`, RLS et fonctions RPC transactionnelles.
- Déploiement: Vercel et Cloudflare Pages documentés; `main` reste la branche de production.
- Interface: application principale centralisée dans `src/App.tsx`, styles historiques centralisés dans `src/styles.css`, modules React dédiés pour plusieurs domaines.

## Modules présents dans le dépôt

Dashboard, projets, demandes de pièces, articles, catégories, mouvements, entrepôts, fournisseurs, clients, achats, ventes, transferts, inventaires, emplacements, lots et péremption, pièces de rechange, retours, dépenses, paiements, rapports, utilisateurs, paramètres, organisation et affectations, équipements, cartographie, assistant magasin mobile, centres de contrôle et assistant IA.

## Constatations prioritaires

1. **Concentration du code UI** — `src/App.tsx` contient environ 147 KB de code et orchestre navigation, authentification, données, permissions et plusieurs formulaires. Refactoriser par domaines avec des changements progressifs et des tests de non-régression.
2. **Styles historiques volumineux** — `src/styles.css` contient environ 482 KB. Ne pas remplacer le fichier en bloc; extraire des composants/styles ciblés et vérifier les pages desktop/mobile.
3. **Mode Démo existant** — la connexion anonyme appelle `start_demo_workspace`. La fonction interne vérifie le JWT anonyme et crée une société au slug `demo-<user-id>`, avec un entrepôt, des catégories, fournisseurs, articles et mouvements fictifs. Le badge DEMO existe déjà. Le bouton de remise à zéro explicite et le parcours guidé complet ne sont pas encore établis par cet audit.
4. **Dérive de migrations confirmée** — le dépôt contient 20 fichiers SQL, alors que l'historique Supabase contient 91 migrations au 11 décembre 2026 (71 versions ne sont donc pas représentées comme fichiers dans cette branche). Les ajouts absents incluent notamment Mode Démo, SSO Engineering, supervision plateforme, extensions des affectations et plusieurs correctifs RLS/RPC. Ne pas exécuter `db push`, `apply_migration`, reset ou merge avant reconstruction et vérification de la chaîne historique.
5. **Table d'archive privée** — `private.user_scope_assignments_legacy_archive` a RLS désactivé, mais les rôles `anon` et `authenticated` n'ont pas de privilège SELECT direct selon le contrôle de privilèges exécuté. Ne pas activer RLS sans confirmer les grants, les usages internes et les politiques attendues.
6. **Tables publiques** — les tables publiques inspectées ont RLS activé. Les grants SQL seuls ne démontrent pas une exposition des données: chaque politique et chaque fonction SECURITY DEFINER doivent être évaluées avec leurs conditions tenant et leurs grants.
7. **CI** — le workflow initial ne testait que `main`. Il a été étendu pour vérifier les branches et pull requests; il exécute TypeScript puis le build Vite. Le run `48848353122` du commit `1262ae58adfa6e4e245532b21ab772e2ca8ad443` est terminé avec succès sur les deux étapes. Le dépôt ne contient actuellement aucun script de tests unitaires/intégration dédié.

## Modifications V2 déjà commitées sur cette branche

- `.github/workflows/ci.yml`: vérification de toutes les branches et PR, permissions minimales en lecture, concurrence contrôlée, typecheck et build.
- `src/v2-foundation.css`: couche additive de focus clavier, prise en charge des safe areas mobiles et respect de `prefers-reduced-motion`.
- `src/main.tsx`: chargement de la nouvelle couche CSS sans remplacer les styles historiques.

## Contrôles Supabase complémentaires (lecture seule, 2026-12-11)\n\n- Historique distant: 91 migrations; dépôt: 20 fichiers. Le dernier fichier versionné est `20261122101500_revoke_direct_execution_for_spare_request_notification_trigger.sql`, alors que la base contient des migrations jusqu'au SSO Engineering du 3 décembre.\n- Security Advisor: 10 fonctions `SECURITY DEFINER` exposées au rôle `authenticated` sont signalées (notamment `approve_inventory_count`, `create_company_for_platform_owner`, `create_spare_part_issue_request`, `process_spare_part_request`, `owner_platform_metrics` et `set_spare_part_physical_stock`). Ce signal n'établit pas à lui seul une vulnérabilité: chaque corps, contrôle `auth.uid()`, validation `company_id` et grant EXECUTE doit être vérifié avant toute modification.\n- Security Advisor signale 3 tables RLS sans policy (`private.engineering_sso_identities`, `private.engineering_sso_used_nonces`, `public.engineering_equipment_sync_nonces`). L'absence de policy peut être intentionnelle pour des tables internes; contrôler d'abord les grants et les usages RPC.\n- Security Advisor signale également des policies compatibles avec les sessions anonymes. La lecture des policies `anon`/`public` explicites ne montre que quatre policies sur les tables d'affectation d'entrepôt; elles sont conditionnées par `private.has_company_access(... owner/admin)` ou `user_id = auth.uid()`. Les autres alertes doivent être comprises dans le modèle Supabase où les utilisateurs anonymes utilisent le rôle SQL `authenticated`; vérifier chaque tenant et le parcours DEMO avant restriction. La protection des mots de passe compromis est aussi signalée comme désactivée.\n- Performance Advisor: 37 FK sans index couvrant, 56 index jamais utilisés (à confirmer sur une période représentative avant suppression), 8 cas de policies permissives multiples, 1 policy avec fonction auth réévaluée par ligne et 1 paire d'index dupliqués. Aucun index n'a été supprimé et aucune policy n'a été modifiée.\n- Revue ciblée: les 10 fonctions SECURITY DEFINER ont `search_path` vide, sauf `owner_platform_metrics` qui fixe explicitement `pg_catalog, public, storage, auth`. Les 9 fonctions restantes référencent `auth.uid()`; `save_warehouse_configuration` délègue l'autorisation à `private.has_company_access(company_id, ['owner','admin'])` avant toute mutation et valide les références société/entrepôt/utilisateurs. Cela réduit le signal de risque mais ne remplace pas une revue complète des corps et scénarios d'abus; aucune permission EXECUTE n'a été changée.\n- Ces contrôles ont été exécutés en lecture seule; aucune donnée, policy, fonction, index ou migration n'a été modifié.\n\n## Données et environnement

- Aucun enregistrement métier n'a été modifié.
- Aucune migration n'a été exécutée.
- Aucun déploiement ni promotion Production n'a été lancé.
- Les données fictives restent dans les espaces DEMO séparés, jamais dans les sociétés réelles.

## Plan de suite

1. Réconcilier l'historique des migrations Git avec Supabase, puis auditer les fonctions RPC et politiques tenant par tenant.
2. Ajouter une remise à zéro DEMO sûre, strictement limitée à la société de démonstration du JWT anonyme courant, après migration réversible et tests.
3. Extraire progressivement navigation, paramètres, tableaux de bord et formulaires d'App.tsx.
4. Introduire un système de thèmes persistants (light/dark/system) sans casser la personnalisation de marque.
5. Compléter RTL, dictionnaires et cohérence multilingue.
6. Ajouter des tests métier pour les mouvements, achats, ventes, transferts, inventaires, permissions et isolation DEMO.
7. Valider un Preview avant toute décision de fusion ou de déploiement Production.

## Validation actuelle

Le workflow GitHub Actions `48848353122` du commit `1262ae58adfa6e4e245532b21ab772e2ca8ad443` est terminé avec succès: TypeScript validation et production build.
