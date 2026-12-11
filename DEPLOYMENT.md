# Gestion Stock Pro — configuration et déploiement

## Cible de production (décision du 2026-12-11)

- **Cible officielle : Cloudflare Pages**, projet `gestion-stock-pro`, branche `main`,
  build `npm run build`, répertoire `dist`, URL `https://gestion-stock-pro.pages.dev`.
- `https://gestion-stock-pro-mu.vercel.app` sert le même build à titre secondaire/preview.
  Son rattachement au dépôt n'a pas été confirmé faute d'accès Vercel.
- `https://gestion-stock-pro.vercel.app` héberge une **autre application Next.js**.
  Ne jamais la remplacer sans autorisation explicite du propriétaire.
- Aucun domaine personnalisé ni DNS n'a été modifié. Voir `PRODUCTION_TARGET_AUDIT.md`.

## Projet Supabase lié
- Project ref: `kguywkmfiddztkpotmbo`
- API URL: `https://kguywkmfiddztkpotmbo.supabase.co`
- Région: vérifier dans le tableau de bord Supabase avant de renseigner une région dans la documentation.
- Devise par défaut: DZD
- Pays par défaut: Algeria

## Variables frontend
Créer les variables dans Cloudflare Pages (Production et Preview) :
- `VITE_SUPABASE_URL` = URL du projet Supabase ci-dessus
- `VITE_SUPABASE_PUBLISHABLE_KEY` = clé `sb_publishable_...` du projet Supabase

Si un déploiement Vercel secondaire est conservé, définir les mêmes variables dans ses
environnements Development, Preview et Production. Ne jamais y placer de clé secrète.

La clé publishable est conçue pour être utilisée dans le navigateur. La sécurité des données dépend des politiques RLS et des contrôles côté base.

## Secrets — règle obligatoire
Ne jamais mettre une clé Supabase `service_role`, une clé `sb_secret_...`, un mot de passe de base de données, un token GitHub ou un secret Vercel dans:
- le code React/Vite;
- un fichier `.env` commité;
- GitHub, même dans un dépôt privé;
- une variable préfixée `VITE_` (Vite l'intègre au bundle public).

Les clés secrètes ne sont nécessaires que pour un service backend de confiance (par exemple une Edge Function). Les ajouter uniquement dans les secrets du service backend, jamais dans le navigateur. Aucune clé secrète n'est requise pour le client Supabase actuel.

## Base de données
Les tables publiques utilisent RLS et les politiques d'accès à l'entreprise. Le modèle de stock est un journal de mouvements:
- les entrées augmentent le stock;
- les sorties diminuent le stock;
- la vue `public.stock_balances` calcule les quantités par article et entrepôt;
- le trigger `stock_movements_prevent_negative` bloque une sortie supérieure au stock disponible.

La migration correspondante est dans `supabase/migrations/20261117130000_stock_balance_and_negative_stock.sql`.

## Déploiement Vercel (secondaire / preview)

> Vercel n'est plus la cible officielle. Cette procédure ne doit pas conduire à remplacer le
> domaine `gestion-stock-pro.vercel.app`, qui héberge une autre application.

1. Importer le dépôt GitHub `aminegounani9-ai/gestion-stock-pro`.
2. Framework preset: Vite.
3. Build command: `npm run build`.
4. Output directory: `dist`.
5. Ajouter les deux variables frontend ci-dessus.
6. Déployer puis vérifier l'URL, l'inscription, la confirmation e-mail et la création d'un espace entreprise.

## Cloudflare Pages (cible officielle)

- Projet : `gestion-stock-pro`
- Branche de production : `main`
- Build : `npm run build`
- Répertoire publié : `dist`
- URL : `https://gestion-stock-pro.pages.dev`
- Previews : utiliser une branche dédiée avant fusion sur `main` ; ne jamais tester une migration
  de production depuis une preview.
- Vérifier la présence des variables `VITE_SUPABASE_*` en Production et en Preview.
- Les routes inconnues sont réécrites vers `index.html` (application SPA).

## État fonctionnel actuel

Déjà présents : authentification, création d'entreprise, sélection d'espace, articles, fournisseurs,
clients, entrepôts, journal des mouvements, vue des quantités de stock, total du stock, interface
FR/EN/AR, modules projets, équipements, pièces détachées, achats/ventes transactionnels, paiements,
retours, inventaires et gestion des rôles.

À finaliser avant toute migration de production : réconciliation Supabase contrôlée (voir
`SUPABASE_RECONCILIATION_REPORT.md`), tests RLS sur données réelles et validation E2E en environnement
de preview.
