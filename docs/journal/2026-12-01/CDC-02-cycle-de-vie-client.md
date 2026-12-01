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

---

# CDC-02 — Parcours frontend Cœur 2A

- **Date :** 2026-12-01
- **Statut :** terminé pour l'implémentation frontend et les validations locales ; recette métier et gates conformité/production non couvertes.
- **Objectif :** intégrer « Mon dossier » au portail client et les dossiers/catalogues au portail staff, sans implémenter le Cœur 2B ni reconstruire l'authentification.

## Changements

- Ajouter les types et schémas Yup de transport customer-service à `@kgpay/contracts/transport`.
- Ajouter une URL `VITE_CUSTOMER_API_URL` configurable par application, les clients Axios customer-service et les routes `/file`, `/file/profile`, `/file/documents`, `/file/review`, `/customers` et `/customer-catalogs`.
- Construire les champs du dossier client depuis le catalogue publié ; distinguer identité, dossier et activation ; couvrir préparation, catalogue absent, brouillon, manques, soumission, historique et nouvelle demande après rejet.
- Ajouter côté personnel la file et la fiche dossiers, l'affectation, les notes internes, les compléments, décisions avec step-up `customer-decision`, actions de cycle de vie, aperçu authentifié de pièces et gestion des versions de catalogue selon permissions.
- Les décisions, actions de cycle de vie et publications de catalogue passent par le dialogue step-up existant, sans popup de confirmation navigateur.
- Refuser l'upload de documents réels dans l'interface de développement/test ; limiter la prévisualisation à un `ObjectURL` temporaire révoqué à la fermeture ou au démontage.
- Documenter l'état livré sans le présenter comme recette métier et ajouter des tests ciblés pour les états de chargement/erreur/vide, permissions, données manquantes, conflits `409` et refus d'upload.
- Reprendre l'organisation du dépôt : un composant par route client, trois modules de route staff distincts et les composants de catalogue/aperçu sous `features/customers/components/`. Le layout client porte uniquement les données d'écran partagées ; les filtres staff ne déclenchent plus d'appels à chaque frappe.

## Chemins concernés

- `README.md`, `docs/README.md`, `docs/journal/2026-12-01/CDC-02-cycle-de-vie-client.md`, `.env.example`
- `packages/contracts/src/customer.ts`, `packages/contracts/src/transport.ts`
- `apps/customer-portal/env.schema.json`, `apps/customer-portal/src/config/env.ts`, `apps/customer-portal/src/config/env.test.ts`, `apps/customer-portal/src/services/http/authApi.ts`, `apps/customer-portal/src/services/customerService.ts`, `apps/customer-portal/src/services/customerFileErrors.ts`, `apps/customer-portal/src/pages/CustomerFileLayout.tsx`, `apps/customer-portal/src/pages/CustomerFilePage.tsx`, `apps/customer-portal/src/pages/CustomerFileProfilePage.tsx`, `apps/customer-portal/src/pages/CustomerFileDocumentsPage.tsx`, `apps/customer-portal/src/pages/CustomerFileReviewPage.tsx`, `apps/customer-portal/src/pages/CustomerFileRoutes.test.tsx`, `apps/customer-portal/src/pages/CustomerFilePage.css`, `apps/customer-portal/src/components/customer-file/`, `apps/customer-portal/src/pages/HomePage.tsx`, `apps/customer-portal/src/routes/appRoutes.tsx`, `apps/customer-portal/src/components/layout/AppLayout.tsx`, `apps/customer-portal/src/i18n/locales/fr.ts`, `apps/customer-portal/src/i18n/locales/en.ts`
- `apps/staff-portal/env.schema.json`, `apps/staff-portal/src/config/env.ts`, `apps/staff-portal/src/services/http.ts`, `apps/staff-portal/src/services/customerService.ts`, `apps/staff-portal/src/services/customerService.test.ts`, `apps/staff-portal/src/features/customers/CustomerFilesPage.tsx`, `apps/staff-portal/src/features/customers/CustomerFileReviewPage.tsx`, `apps/staff-portal/src/features/customers/CustomerCatalogPage.tsx`, `apps/staff-portal/src/features/customers/CustomerFilesPage.test.tsx`, `apps/staff-portal/src/features/customers/customerFileUtils.ts`, `apps/staff-portal/src/features/customers/components/`, `apps/staff-portal/src/features/customers/customerFiles.css`, `apps/staff-portal/src/routes/appRoutes.tsx`, `apps/staff-portal/src/components/layout/StaffLayout.tsx`, `apps/staff-portal/src/i18n/locales/fr.ts`, `apps/staff-portal/src/i18n/locales/en.ts`

## Exigences concernées

- CDC-02 §4, §5, §7, §8.8–9, §10–11 ; exigences `CUS-F-23`, `CUS-F-24`, `CUS-F-27`.
- ADR-002 D3 et D11 ; ADR-004 ; ADR-005 F1 (les choix proposés TanStack Query et `packages/ui` ne sont pas introduits).

## Validation

- `pnpm --filter @kgpay/contracts typecheck` — réussi.
- Avec `VITE_CUSTOMER_API_URL=http://localhost:3001` : `pnpm --filter customer-portal test` — 14 fichiers, 46 tests réussis ; `lint` et `typecheck` — réussis.
- Avec la configuration locale correspondante `VITE_CUSTOMER_API_URL__CUSTOMER_PORTAL=http://localhost:3001` : `pnpm --filter customer-portal build` — réussi. Avertissement Vite conservé : bundle JavaScript supérieur à 500 kB.
- Avec `VITE_CUSTOMER_API_URL=http://localhost:3001` : `pnpm --filter staff-portal test` — 10 fichiers, 18 tests réussis ; `lint` et `typecheck` — réussis.
- Avec la configuration locale correspondante `VITE_CUSTOMER_API_URL__STAFF_PORTAL=http://localhost:3001` : `pnpm --filter staff-portal build` — réussi. Avertissement Vite conservé : bundle JavaScript supérieur à 500 kB.
- Les premiers lancements des tests/builds sans variables configurées ont échoué sur la validation d'environnement ; les relances avec les variables locales documentées ont réussi.
- Vérification Prettier des modules et traductions récemment ajoutés — réussie après formatage.
- Comparaison HTTP à `GET /docs-json` et recette navigateur non exécutées : `customer-service` n'était pas démarré dans l'environnement. Les routes ont été vérifiées dans les controllers backend et la collection Postman, sans fabriquer de contrat.

## Points ouverts et suite

- L'approbation conformité du catalogue métier initial reste une gate de recette ; aucun champ métier obligatoire ni règle d'âge n'a été ajouté au frontend.
- Les documents réels et leur traitement en production restent interdits jusqu'à validation des protections attendues.
- Le backend observé expose le dossier courant et sa timeline ; aucun endpoint n'a été constaté pour récupérer intégralement les dossiers rejetés antérieurs après réapplication. Le frontend ne simule pas cette donnée manquante.
- Exécuter les parcours avec `customer-service` démarré, comparer `/docs-json` avec la collection, puis effectuer la recette métier et la validation responsive/visuelle avant d'approuver la mise en production.

---

# CDC-02 — Appels customer-service sans cookies

- **Date :** 2026-12-01
- **Statut :** correction frontend terminée localement ; prévol distant et déploiement non vérifiés.
- **Objectif :** corriger l'incompatibilité entre les requêtes customer-service en `withCredentials` et son CORS sans credentials.

## Changements

- Les clients customer-service des portails client et staff désactivent l'envoi de cookies. Ils utilisent l'authentification Bearer ; le client auth conserve `withCredentials` pour les cookies de session.
- Le CORS du backend n'a pas été modifié. L'origine exacte du portail doit toujours être présente dans `GLOBAL__CORS_ORIGINS` du service.

## Fichiers concernés

- [createHttpClient.ts](../../../apps/customer-portal/src/services/http/createHttpClient.ts) et son test.
- [customerService.ts](../../../apps/customer-portal/src/services/customerService.ts), [http.ts](../../../apps/staff-portal/src/services/http.ts) et [customerService.ts](../../../apps/staff-portal/src/services/customerService.ts).

## Validation

- `pnpm --filter customer-portal test -- --pool=threads --maxWorkers=1 src/services/http/createHttpClient.test.ts` — 8 tests réussis.
- `pnpm --filter staff-portal test -- --pool=threads --maxWorkers=1 src/services/customerService.test.ts` — 2 tests réussis.
- `pnpm --filter customer-portal exec tsc --noEmit` et `pnpm --filter staff-portal exec tsc --noEmit` — réussis.
- `pnpm --filter customer-portal lint` et `pnpm --filter staff-portal lint` — réussis.
- La requête `OPTIONS` contre le domaine hébergé n'a pas été exécutée.

## Points ouverts et suite

- Vérifier que `https://test.kgpay.alfyns-group.com` est une origine autorisée dans la configuration globale réellement générée pour customer-service.
- Redéployer les bundles frontend et customer-service selon les changements concernés, puis refaire le parcours dans le navigateur. Les cookies restent nécessaires uniquement sur les appels auth qui en dépendent.
