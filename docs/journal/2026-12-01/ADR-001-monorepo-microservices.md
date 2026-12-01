# ADR-001 — Prisma Config sur PlanetHoster

- **Date :** 2026-12-01
- **Statut :** documentation corrigée.
- **Objectif :** corriger l'instruction d'exploitation qui lançait Prisma Config depuis le clone source sans les dépendances workspace.
- **Changement :** préciser que les commandes Prisma manuelles s'exécutent depuis le runtime empaqueté, où `@kgpay/runtime` est installé, avec `KG_PAY_ENV_FILE` pointant vers le fichier privé. Le clone source ne sert qu'à vérifier le commit.
- **Fichier :** `docs/architecture/ADR-001-monorepo-microservices.md`.
- **Validation :** inspection du graphe d'import `prisma.config.ts` → `src/config/environment.ts` → `@kgpay/runtime` et du contenu runtime empaqueté. Tests non exécutés — correction documentaire.
- **Suite :** valider `migrate status` sur la base de test avant toute migration.
