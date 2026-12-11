# Audit Supabase en lecture seule

Ce dossier contient l'inventaire SQL nécessaire pour terminer la réconciliation
décrite dans `SUPABASE_RECONCILIATION_REPORT.md`.

## Fichier

- `readonly_schema_inventory.sql` — uniquement des `SELECT` sur les catalogues
  PostgreSQL. Aucun `INSERT`, `UPDATE`, `DELETE`, `TRUNCATE`, `ALTER`, `DROP`,
  `CREATE` ni désactivation de RLS.

## Procédure

1. Ouvrir le projet Supabase `kguywkmfiddztkpotmbo` → **SQL Editor**.
2. Exécuter chaque bloc numéroté séparément (le séparateur `-- N.` marque le début
   d'un bloc).
3. Exporter chaque résultat en CSV (bouton d'export du SQL Editor).
4. Conserver les exports hors du dépôt Git : ils décrivent la production.
5. Comparer :
   - l'historique `supabase_migrations.schema_migrations` avec les 20 fichiers de
     `supabase/migrations/` ;
   - les politiques `pg_policies` avec les 81 créations locales ;
   - les fonctions (`public`, `private`) avec les 12 définitions locales ;
   - les index, triggers, contraintes et ENUM avec les migrations ;
   - les 42 tables utilisées par le code mais sans migration locale.
6. Ne rien appliquer avant la revue et l'autorisation explicite.

## Précautions

- Ne jamais coller de clé `service_role`, `sb_secret_*`, mot de passe ou token
  dans ce fichier ou dans un rapport.
- Les volumes de l'étape 13 sont des **estimations** (`pg_stat_user_tables`),
  pas des lectures de données métier.
- L'étape 8 expose une empreinte `md5` du corps des fonctions, pas leur contenu.
- Toute modification de production reste interdite sans validation écrite.
