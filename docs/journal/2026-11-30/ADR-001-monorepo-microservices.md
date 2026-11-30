# ADR-001 — Runtime partagé

- **Date :** 2026-11-30
- **Statut :** implémentation terminée ; validation d'exploitation en attente.
- **Objectif :** préciser l'application de la décision D11 et de la source d'environnement unique aux services backend.

## Changements

- Ajout de `@kgpay/runtime`, package technique mutualisant le chargement des fichiers d'environnement filtrés, les options CORS et le transport SMTP.
- Les services conservent leurs schémas de variables et leurs règles d'authentification/autorisation. Le package fournit du code embarqué dans chaque processus, pas un nouveau service réseau SMTP.
- Les paramètres CORS et SMTP partagés proviennent des variables racine `GLOBAL__CORS_ORIGINS` et `GLOBAL__SMTP_*`.
- Les scripts de base de données et le runner e2e auth préparent le build du runtime avant l'évaluation de `prisma.config.ts`.

## Chemins concernés

- [ADR-001](../../architecture/ADR-001-monorepo-microservices.md), [package runtime](../../../packages/runtime/), les deux services backend, `scripts/run-auth-service-e2e.cjs`, les manifests workspace, `.env.example`, les scripts et guides de configuration.

## Validation

- Builds, lint/typecheck et tests du package runtime réussis ; tests, lint, typecheck et build NestJS des deux services réussis.
- Voir le journal [BASE](./BASE.md) pour les commandes, nombres de tests et validations non exécutées.

## Points ouverts et suite

- Migrer les profils de déploiement vers les variables globales et vérifier l'exploitation réelle sans exposer de secrets.
- Valider en intégration les migrations de base de données et les envois SMTP ; aucun secret ou environnement de production n'a été consulté.
