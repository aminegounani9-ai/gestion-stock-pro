# Audit de la cible de production

Date : 2026-12-11  
Mode : **lecture seule**. Aucun domaine, DNS, routage, variable d’environnement ou réglage de plateforme n’a été modifié.

## 1. Méthode

- Inspection des fichiers du dépôt : `vercel.json`, `vite.config.ts`, `.env.example`, `package.json`,
  `.github/workflows/*`, `README.md`, `DEPLOYMENT.md`, `docs/*`.
- Inspection HTTP des domaines publics (codes, en-têtes, assets, rewrites SPA).
- Résolution DNS via DNS-over-HTTPS (lecture seule).
- API GitHub publique : dépôt, déploiements, environnements, exécutions Actions.
- Aucun CLI Vercel, Cloudflare, Supabase ou GitHub n’est installé.
- Aucun token `VERCEL_TOKEN`, `CLOUDFLARE_API_TOKEN`, `SUPABASE_ACCESS_TOKEN` n’est présent
  dans l’environnement local.

## 2. Constats factuels

### 2.1 Dépôt GitHub

| Élément | Valeur |
|---|---|
| Dépôt | `aminegounani9-ai/gestion-stock-pro` (public) |
| Branche par défaut | `main` |
| Homepage GitHub | `https://gestion-stock-pro-mu.vercel.app` |
| GitHub Pages | absent (`has_pages: false`) |
| Environnements GitHub | 0 |
| Déploiements GitHub | 0 |
| `vercel.json` | rewrite SPA `/(.*) → /index.html` |
| Build Vite | `npm run build`, sortie `dist` |
| Variables `.env.example` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` |
| `.env.local` | absent |

### 2.2 Vercel

Deux domaines Vercel distincts répondent, mais **ce ne sont pas les mêmes applications** :

| Domaine | Application servie | Preuves |
|---|---|---|
| `https://gestion-stock-pro-mu.vercel.app` | **Application Vite de ce dépôt** | assets `index-CPneDJr8.css` / `index-D6t_vRuH.js` (build actuel), `manifest.webmanifest` 200, route inconnue 200 (rewrite SPA), en-tête `server: Vercel` |
| `https://gestion-stock-pro.vercel.app` | **Ancienne application Next.js distincte** | `/_next/...`, titre « Gestion de Stock », `manifest.webmanifest` 404, route inconnue 404 |

Conséquence : le projet Vercel relié à ce dépôt est très probablement le projet correspondant à
`gestion-stock-pro-mu.vercel.app`, puisque ce domaine a servi automatiquement le dernier build après
le push sur `main`. Le domaine `gestion-stock-pro.vercel.app` ne doit pas être écrasé : il semble
héberger une autre application.

Non vérifiable sans token Vercel :
- nom exact du projet et de son team ;
- liste des déploiements et de leurs commits ;
- domaines personnalisés attachés ;
- variables d’environnement de Production/Preview/Development ;
- protection des branches et statut du domaine.

### 2.3 Cloudflare Pages

| Élément | Valeur |
|---|---|
| Projet | `gestion-stock-pro` |
| Compte (déjà présent dans le workflow) | `142e18197e02f41dbdf9b1014d4ef126` |
| URL | `https://gestion-stock-pro.pages.dev` |
| Application | **Application Vite de ce dépôt** |
| Preuves | assets `index-CPneDJr8.css` / `index-D6t_vRuH.js`, `manifest.webmanifest` 200, route inconnue 200 (rewrite SPA), `server: cloudflare` |
| Build documenté | `npm run build`, dossier `dist`, branche `main` |

Non vérifiable sans token Cloudflare : liste des déploiements, variables d’environnement,
domaines personnalisés, règles de preview.

### 2.4 DNS

- `gestion-stock-pro.pages.dev` → adresses Cloudflare (`172.66.47.99`, `172.66.44.157`).
- `gestion-stock-pro-mu.vercel.app` et `gestion-stock-pro.vercel.app` → adresses Vercel.
- Aucun enregistrement CNAME personnalisé n’a été trouvé pour ces noms.
- Aucun domaine personnalisé exploitable n’est documenté dans le dépôt.
- **Aucune modification DNS n’a été effectuée.**

### 2.5 Workflows GitHub Actions

| Workflow | Rôle | État |
|---|---|---|
| `ci.yml` | tests, audit migrations, typecheck, build sur toutes branches/PR | vert sur `b3555f1` |
| `gsp-deployment-monitor.yml` | enregistre le build et interroge Cloudflare Pages via `CLOUDFLARE_API_TOKEN` | vert sur `b3555f1` |
| `supabase-keepalive.yml` | requête REST en lecture seule sur `public.companies` | lecture seule |

Secrets référencés par les workflows (noms uniquement, jamais les valeurs) :
`GSP_MONITOR_WEBHOOK_SECRET`, `CLOUDFLARE_API_TOKEN`, éventuellement
`SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY`.

### 2.6 Variables d’environnement

- Aucune variable `VITE_SUPABASE_*` n’est définie dans l’environnement local.
- `.env.local` est absent ; l’application utilise les valeurs publiques de secours de
  `src/lib/supabase.ts`.
- Les variables des plateformes Vercel/Cloudflare ne peuvent pas être listées sans token.
- Aucune clé secrète n’a été affichée ni enregistrée dans ce rapport.

## 3. Risques identifiés

1. **Deux applications différentes sur des domaines Vercel proches** : toute bascule de domaine sans
   identification du bon projet peut remplacer l’ancienne application Next.js.
2. **Deux plateformes servent déjà le même build Vite** (Cloudflare Pages et Vercel `-mu`) : sans
   décision explicite, les déploiements continuent en double.
3. **URLs d’authentification Supabase** : un changement de domaine de production impose de vérifier
   les Redirect URLs et les origines autorisées côté Supabase.
4. **Branding / e-mails** : les liens d’invitation (`/?invite=1`) doivent pointer vers le domaine
   officiel retenu.
5. **Retour arrière** : sans token, l’état des déploiements précédents et la possibilité de rollback
   ne sont pas vérifiables depuis ce poste.

## 4. Scénario A — Vercel devient la cible de production

### Étapes nécessaires

1. Identifier le projet Vercel exact (`gestion-stock-pro-mu` vs `gestion-stock-pro`) avec le
   propriétaire du compte.
2. Vérifier le framework preset (Vite), la commande `npm run build`, le dossier `dist` et le rewrite
   SPA.
3. Vérifier les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` en Production et
   Preview.
4. Vérifier les URLs autorisées dans Supabase Auth (domaine Vercel + domaine de retour arrière).
5. Tester une Preview sur une branche dédiée avant toute bascule.
6. Planifier la migration du domaine **uniquement après autorisation écrite**.
7. Conserver Cloudflare Pages actif comme cible de retour arrière pendant la période de validation.

### Conséquences techniques

- Un seul déploiement de production à maintenir.
- Nécessite de trancher le sort de `gestion-stock-pro.vercel.app` (application Next.js distincte).
- Risque de doublon tant que Cloudflare Pages reste connecté à `main`.
- Les workflows et le monitoring Cloudflare devront être adaptés ou conservés en secondaire.

### Retour arrière

- Ne pas détacher Cloudflare Pages avant validation complète.
- Conserver le domaine Cloudflare actif et vérifié jusqu’à la décision finale.
- DNS : aucune modification avant autorisation ; conserver les valeurs actuelles documentées.

## 5. Scénario B — Cloudflare Pages reste la cible officielle

### Étapes nécessaires

1. Confirmer Cloudflare Pages comme plateforme officielle de production.
2. Vérifier le build (`npm run build`, `dist`), les rewrites SPA et le manifest.
3. Vérifier les variables d’environnement Cloudflare et les règles de preview.
4. Décider du statut de Vercel `-mu` : préviews uniquement, secondaire, ou déconnexion du dépôt.
5. Ne pas toucher au domaine `gestion-stock-pro.vercel.app` (ancienne application Next.js).
6. Utiliser les previews Cloudflare pour les validations avant fusion sur `main`.

### Conséquences techniques

- Plateforme de production déjà active et vérifiée avec le build actuel.
- Aucune migration DNS nécessaire.
- Évite tout risque d’écrasement de l’application Next.js hébergée sur Vercel.
- Le monitoring Cloudflare existant reste pertinent.
- Vercel `-mu` peut rester un environnement de preview ou être retiré du flux principal, selon la
  décision du propriétaire.

### Retour arrière

- Aucun changement de domaine : le retour arrière se limite à redéployer un commit antérieur sur
  Cloudflare Pages.
- Conserver les artefacts de build et l’historique Git.

## 6. Recommandation technique (non décisionnelle)

À ce stade, **le scénario B est le moins risqué** : Cloudflare Pages sert déjà l’application Vite,
le monitoring est en place et aucun DNS ne doit bouger. Le domaine Vercel `-mu` peut rester une cible
secondaire de preview. Cette recommandation ne remplace pas la décision du propriétaire.

## 7. Décision

### 7.1 Décision enregistrée — 2026-12-11

- [ ] **Scénario A** — Vercel devient la cible principale (indiquer le projet exact).
- [x] **Scénario B** — Cloudflare Pages reste la seule cible de production.
- [ ] Autre décision (préciser).

Décision du propriétaire : **Scénario B**. Cloudflare Pages (`gestion-stock-pro`,
`https://gestion-stock-pro.pages.dev`, branche `main`) est la cible officielle.

Conséquences actées :

- Aucun domaine, DNS, routage ni variable d’environnement n’est migré.
- `https://gestion-stock-pro-mu.vercel.app` reste un déploiement secondaire, sans changement de
  réglage. Son éventuelle déconnexion du dépôt nécessitera une instruction explicite.
- `https://gestion-stock-pro.vercel.app` (application Next.js distincte) n’est pas touché.
- Le monitoring Cloudflare existant reste la référence.
- Les futures validations passent par une branche de preview Cloudflare avant fusion sur `main`.

### 7.2 Conditions toujours bloquantes avant production

La décision de cible ne lève pas les conditions C : la réconciliation Supabase doit être terminée et
les migrations contrôlées avant toute modification de la base. Voir
`SUPABASE_RECONCILIATION_REPORT.md` et `SUPABASE_MIGRATION_VALIDATION.md`.

## 8. Historique de la demande initiale

Merci de confirmer explicitement le scénario retenu. Tant qu’aucune confirmation n’est reçue :

- aucun domaine ne sera remplacé ;
- aucun DNS ne sera modifié ;
- aucun déploiement de production ne sera déclenché ;
- aucun réglage de plateforme ne sera changé.
