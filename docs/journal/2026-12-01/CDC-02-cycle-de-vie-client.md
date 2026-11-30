# CDC-02 — Collection Postman pour les parcours frontend

- **Date :** 2026-12-01
- **Statut :** terminé pour la documentation des appels backend ; aucun parcours frontend n'est exécuté par cette collection.
- **Objectif :** rendre les routes et prérequis de `customer-service` utilisables par le modèle frontend au moyen d'exemples Postman cohérents avec les API présentes.

## Changements

- Étendre la collection avec l'OpenAPI, les appels du portail client, les opérations de revue du personnel, les décisions de cycle de vie et l'administration des catalogues.
- Ajouter des placeholders pour les tokens CUSTOMER, STAFF, CONFIGURATION_ADMIN, la preuve step-up et les identifiants de dossier/document/catalogue. Aucun secret ni token n'est fourni dans la collection.
- Documenter les prérequis des appels : identité réellement créée pour le portail, permissions par rôle, step-up, codes dépendant du catalogue actif et fichiers synthétiques seulement.
- Mettre à jour le README de `customer-service` pour expliquer l'usage des variables locales et le périmètre des exemples.

## Chemins concernés

- [Collection Postman](../../../collections/customer-service.postman_collection.json)
- [README de customer-service](../../../services/customer-service/README.md)
- Test du notifier SMTP partagé dans `services/customer-service/src/notifications/notifier.spec.ts`.

## Exigences concernées

- CDC-02 §3 (permissions), §4 (parcours), §7 (catalogue versionné), §8 (API), §11 (recette).
- Les exemples de catalogue sont locaux et non approuvés ; ils ne changent aucune décision métier.

## Validation

- Tests customer-service : `pnpm --filter customer-service exec node --experimental-vm-modules ./node_modules/jest/bin/jest.js --runInBand` — 10 suites et 43 tests passés.
- Collection Postman : 31 requêtes vérifiées ; JSON des corps bruts et scripts Postman syntaxiquement valides ; placeholders sensibles vides.
- `git diff --check` — réussi.
- Builds NestJS auth-service et customer-service — réussis pendant cette tâche.
- Tests auth-service — 11 suites et 33 tests passés pendant cette tâche.
- Validation HTTP réelle non exécutée : la collection exige des tokens locaux, un service démarré, une base configurée et un catalogue de test.

## Points ouverts et suite

- Le frontend doit utiliser le contrat OpenAPI de `/docs-json` et adapter les codes de champs/documents au catalogue approuvé.
- Exécuter les requêtes de parcours dans un environnement local de test avant de considérer ces exemples comme recette métier.
