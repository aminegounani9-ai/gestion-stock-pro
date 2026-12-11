# Audit Supabase en lecture seule

Ce dossier contient les outils nécessaires pour terminer la réconciliation décrite dans
`SUPABASE_RECONCILIATION_REPORT.md`, sans accès risqué à la production.

## Fichiers

| Fichier | Rôle |
|---|---|
| `readonly_schema_inventory.sql` | Inventaire des catalogues PostgreSQL — **uniquement des `SELECT`** |
| `expected-inventory.json` | Inventaire « attendu » généré depuis les migrations locales et les appels `.from()` / `.rpc()` du code |

Régénérer la base de comparaison :

```bash
npm run audit:expected
```

## Chiffres de référence (générés le 2026-12-11)

| Élément | Attendu |
|---|---|
| Migrations locales | 20 |
| Tables créées localement | 19 |
| Vues créées localement | 1 (`stock_balances`) |
| Fonctions `public` / `private` | 14 |
| Index créés | 40 |
| Instructions `create policy` | 83, soit **77 paires table+nom uniques** |
| Triggers | 5 |
| Tables utilisées par le code | 51 |
| RPC utilisées par le code | 23 |
| Tables utilisées par le code **sans migration locale** | 42 |

> « Attendu » ne signifie pas « appliqué ». La base de production reste la source de vérité.
> Les 77 paires uniques sont un plafond : une politique supprimée sans recréation ne doit pas
> apparaître dans `pg_policies`. Comparer les **noms et définitions**, pas seulement les compteurs.

## Procédure

1. Ouvrir le projet Supabase `kguywkmfiddztkpotmbo` → **SQL Editor**.
2. Exécuter chaque bloc numéroté séparément (les séparateurs `-- N.` marquent le début d’un bloc).
3. Exporter chaque résultat en CSV (bouton d’export du SQL Editor).
4. Conserver les exports **hors du dépôt Git** : ils décrivent la production.
5. Comparer avec `expected-inventory.json` :
   - `supabase_migrations.schema_migrations` ↔ les 20 fichiers de `supabase/migrations/` ;
   - tables et vues ↔ `localMigrations.tables` / `localMigrations.views` ;
   - fonctions ↔ `localMigrations.functions` (14) et `codeUsage.rpc` (23) ;
   - politiques ↔ `localMigrations.policies` (77 paires uniques, 83 instructions) ;
   - index ↔ `localMigrations.indexes` (40) ;
   - triggers ↔ `localMigrations.triggers` (5) ;
   - ENUM, contraintes, extensions ↔ `localMigrations` et `codeUsage` ;
   - écarts de colonnes ↔ `localMigrations.addedColumns`.
6. Reporter chaque écart dans `SUPABASE_RECONCILIATION_REPORT.md` (section plan de réconciliation)
   avec objet, état actuel, état attendu, risque et retour arrière.
7. Ne rien appliquer avant revue, sauvegarde vérifiée, test en staging et autorisation explicite.

## Précautions

- Ne jamais coller de clé `service_role`, `sb_secret_*`, mot de passe ou token dans ce dossier,
  un rapport ou un export.
- Les volumes de l’étape 13 sont des **estimations** (`pg_stat_user_tables`), pas des lectures de
  données métier.
- L’étape 8 expose une empreinte `md5` du corps des fonctions, pas leur contenu.
- Toute modification de production reste interdite sans validation écrite.
