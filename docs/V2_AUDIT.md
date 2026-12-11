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
4. **Dérive de migrations** — le dépôt contient un ensemble de migrations différent et plus court que l'historique réellement appliqué sur Supabase. Les migrations appliquées comprennent des ajouts ultérieurs, notamment autour du Mode Démo, des emplacements/lots et des demandes de pièces. Aucune nouvelle migration ne doit être appliquée avant réconciliation entre le dépôt et l'historique de la base.
5. **Table d'archive privée** — `private.user_scope_assignments_legacy_archive` a RLS désactivé, mais les rôles `anon` et `authenticated` n'ont pas de privilège SELECT direct selon le contrôle de privilèges exécuté. Ne pas activer RLS sans confirmer les grants, les usages internes et les politiques attendues.
6. **Tables publiques** — les tables publiques inspectées ont RLS activé. Les grants SQL seuls ne démontrent pas une exposition des données: chaque politique et chaque fonction SECURITY DEFINER doivent être évaluées avec leurs conditions tenant et leurs grants.
7. **CI** — le workflow initial ne testait que `main`. Il a été étendu pour vérifier les branches et pull requests; il exécute TypeScript puis le build Vite.

## Modifications V2 déjà commitées sur cette branche

- `.github/workflows/ci.yml`: vérification de toutes les branches et PR, permissions minimales en lecture, concurrence contrôlée, typecheck et build.
- `src/v2-foundation.css`: couche additive de focus clavier, prise en charge des safe areas mobiles et respect de `prefers-reduced-motion`.
- `src/main.tsx`: chargement de la nouvelle couche CSS sans remplacer les styles historiques.

## Données et environnement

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

Le workflow GitHub Actions du commit `8801b51a883b9da53030fa75d74666803fd36d02` est en cours au moment de la dernière vérification. Le job TypeScript est terminé avec succès; le build Vite est encore en cours.
