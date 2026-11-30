# CDC-01 — Configuration runtime partagée

- **Date :** 2026-11-30
- **Statut :** implémentation terminée ; recette de production en attente.
- **Objectif :** mutualiser l'accès SMTP et la configuration CORS d'`auth-service` sans déplacer les responsabilités d'identité ou d'autorisation.

## Changements

- `auth-service` utilise `@kgpay/runtime` pour charger son environnement généré, construire les options CORS et envoyer les OTP/invitations via le transport SMTP mutualisé.
- Les variables SMTP et la liste d'origines sont désormais configurées une fois sous `GLOBAL__SMTP_*` et `GLOBAL__CORS_ORIGINS`, puis filtrées par le schéma du service.
- Les comportements propres à l'authentification (cookies, credentials CORS, OTP et contrôle d'accès) restent dans `auth-service`.

## Chemins concernés

- [CDC-01](../../cdc/CDC-01-identite-acces.md), `services/auth-service/`, [runtime](../../../packages/runtime/), `.env.example`, [guide d'environnement](../../CONFIGURATION-ENVIRONNEMENT.md), [registre des protections](../../SECURITE-RENFORCEMENTS-PAR-CDC.md).

## Validations

- Tests auth — 11 suites/33 tests ; lint, `tsc --noEmit` et build NestJS réussis.
- Package runtime et génération d'environnement validés ; détails dans le journal [BASE](./BASE.md).

## Points ouverts et suite

- Confirmer le fournisseur SMTP, la livraison et les paramètres CORS/cookies dans les environnements de recette et de production.
- Le risque de perte d'accès à la boîte e-mail et le parcours support restent des points ouverts du CDC-01 ; cette mutualisation ne les résout pas.
