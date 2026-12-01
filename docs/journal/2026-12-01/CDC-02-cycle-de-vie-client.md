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

# Audit — absence de formulaire client par défaut

- **Date :** 2026-12-01
- **Statut :** diagnostic terminé ; initialisation et amélioration du builder à traiter après validation du catalogue métier.
- **Objectif :** expliquer pourquoi aucun formulaire n'apparaît dans « Mon dossier » et vérifier si l'absence vient du frontend ou des données catalogue.

## Constat

- **[IMPLÉMENTÉ]** Le client n'invente pas de formulaire : il affiche les champs de la version de catalogue attachée à son dossier. Sans version publiée, il affiche « Formulaire en préparation » ; un test couvre explicitement cet état.
- **[IMPLÉMENTÉ]** `IdentityRegistered` rattache la dernière version `PUBLISHED` si elle existe, sinon crée un dossier dont `catalogVersionId` reste nul. La publication du premier catalogue rattache les brouillons existants non versionnés.
- **[IMPLÉMENTÉ]** L'écran staff crée un brouillon depuis la dernière version. Quand aucune version n'existe, le backend fournit des tableaux vides pour les champs et documents ; seuls les motifs de rejet ont un jeu initial. Le frontend demande de modifier ces listes via des zones de texte JSON et n'expose ni éditeur visuel de champs ni aperçu.
- **[ÉCART AU CDC]** Aucun seed idempotent de catalogue n'a été trouvé dans le service, ses migrations ou ses scripts de workspace. Le modèle permet donc de démarrer sans version publiée et sans formulaire exploitable.
- **[ÉCART AU CDC]** CDC-02 §8.8 exige un form builder bilingue avec aperçu. L'écran actuel est un éditeur JSON, insuffisant pour un parcours d'administration utilisable.

## Références et validations

- Exigences concernées : CUS-F-04, CUS-F-27, CDC-02 §7.3, §7.4, §8.8, §10 et critère de recette 13.
- Code vérifié : `CustomerFileLayout`, `CustomerCatalogPage`, `CustomerCatalogJsonEditor`, `CustomerCatalogService`, la consommation `IdentityRegistered`, les scripts et migrations customer-service.
- `pnpm --filter customer-portal test -- --pool=threads --maxWorkers=1 src/pages/CustomerFileRoutes.test.tsx` — 8 tests réussis, dont l'état sans catalogue.
- `pnpm --filter customer-service exec node --experimental-vm-modules ./node_modules/jest/bin/jest.js --runInBand src/customer/customer-catalog.service.spec.ts src/customer/identity-events.service.spec.ts` — 2 suites, 6 tests réussis.
- Aucune base locale, configuration secrète ou instance distante n'a été inspectée ; aucune donnée de catalogue réellement déployée n'est donc confirmée.

## Point bloquant et suite recommandée

- **[POINT OUVERT]** Le catalogue initial reste à approuver par la conformité : les champs et pièces du CDC sont des propositions ; aucun champ obligatoire ni âge minimal n'est autorisé par défaut.
- Après approbation, ajouter un seed idempotent pour la première version (sans publication automatique avant la gate décidée), puis remplacer les zones JSON par un builder visuel bilingue avec aperçu et tests. Ne pas présenter un formulaire comme prêt aux vrais clients tant que la version approuvée n'est pas publiée.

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

---

# CDC-02 — Initialisation du catalogue client

- **Date :** 2026-12-01
- **Statut :** implémentation backend terminée localement ; approbation conformité et publication du catalogue non réalisées.
- **Objectif :** permettre d'initialiser de manière sûre un premier brouillon de formulaire client après le bootstrap de l'identité administratrice.

## Changements

- Ajouter une commande console interactive qui demande l'UUID de l'identité administratrice puis une confirmation explicite `CREER`.
- Créer de manière idempotente le brouillon de catalogue initial, uniquement si aucune version n'existe. Une version existante n'est jamais modifiée ; une création concurrente est traitée sans doublon.
- Inclure les champs `FULL_NAME` (texte), `DATE_OF_BIRTH` (date) et `ID_NUMBER` (texte), tous requis, sans champ `FILE` ni exigence documentaire. Aucun âge minimal n'est configuré.
- Ne pas publier automatiquement : la publication conserve le step-up prévu pour `CONFIGURATION_ADMIN` / `GLOBAL_SUPER_ADMIN` et reste soumise à l'approbation conformité avant ouverture aux vrais clients.
- Exposer la commande via les scripts racine et customer-service et documenter son usage dans le README du service.

## Chemins concernés

- `package.json`, `services/customer-service/package.json`, `services/customer-service/README.md`
- `services/customer-service/src/customer/customer-catalog.defaults.ts`
- `services/customer-service/src/customer/initial-customer-catalog.ts`
- `services/customer-service/src/customer/initial-customer-catalog.spec.ts`
- `services/customer-service/src/customer/customer-catalog.service.ts`
- `services/customer-service/src/cli/seed-initial-customer-catalog.ts`

## Exigences concernées

- CDC-02 §7.3–7.4 et §8.8 ; initialisation du catalogue de référence et publication contrôlée.
- La sélection de champs obligatoires est explicitement celle demandée pour ce premier catalogue ; elle ne vaut pas validation conformité du parcours de production.

## Validation

- Prettier — fichiers TypeScript et manifests vérifiés ; la table préexistante du README a été conservée dans son format original au lieu d'être reformatée globalement.
- Tests catalogue ciblés — 2 suites, 4 tests réussis après formatage.
- `pnpm --filter auth-service exec tsc --project ..\customer-service\tsconfig.json --noEmit` — réussi.
- Build NestJS du service et Oxlint ciblé — réussis pendant cette tranche.
- `git diff --check` et vérification de présence des scripts — réussis.
- La commande de bootstrap n'a pas été exécutée contre une base : elle écrit dans la base dédiée configurée et demande une décision opérateur.

## Points ouverts et suite

- Le brouillon doit être relu, adapté si nécessaire, puis publié depuis le back-office avec step-up ; l'interface doit refléter l'état non publié.
- L'approbation conformité du catalogue et les gates de protection des données de production restent requises.
- Prochaine tranche frontend : intégrer le brouillon dans un builder bilingue visuel avec aperçu, sans inventer de contrat et sans contourner le step-up à la publication.

---

# CDC-02 — Lecture du catalogue associé au dossier client

- **Date :** 2026-12-01
- **Statut :** correction implémentée et validée localement ; déploiement non exécuté.
- **Objectif :** supprimer le `403` du portail client lorsqu'il récupère le catalogue d'un dossier.

## Constat et changements

- Le portail appelait `GET /customer-catalogs/versions/:id` après avoir lu `GET /customers/me/file`. Cette route requiert `customer.catalog.read`, réservée à l'administration du catalogue, contrairement à `customer.self.read` du parcours client.
- Étendre de manière additive le catalogue inclus dans `GET /customers/me/file` avec les motifs de rejet de la version déjà épinglée au dossier.
- Le portail utilise désormais cette réponse de dossier et ne demande plus la route administrative. Aucune permission n'est élargie et aucune route backend n'est ajoutée.

## Chemins concernés

- `packages/contracts/src/customer.ts`
- `services/customer-service/src/customer/customer-lifecycle.service.ts`
- `services/customer-service/src/customer/customer-lifecycle.service.spec.ts`
- `apps/customer-portal/src/services/customerService.ts`
- `apps/customer-portal/src/components/layout/CustomerFileLayout.tsx`
- `apps/customer-portal/src/pages/CustomerFileRoutes.test.tsx`

## Exigences et validations

- CDC-02 §3.2, §4.7 et §7.5 ; le client consulte son propre dossier et son motif de rejet traduit, tandis que `customer.catalog.read` demeure réservé au catalogue staff.
- `pnpm --filter customer-service exec node --experimental-vm-modules ./node_modules/jest/bin/jest.js --runInBand src/customer/customer-lifecycle.service.spec.ts` — 1 suite, 6 tests réussis.
- `pnpm --filter customer-portal exec vitest run src/pages/CustomerFileRoutes.test.tsx` — 1 fichier, 9 tests réussis.
- Typecheck customer-service, customer-portal et `@kgpay/contracts` — réussis ; lint customer-portal — réussi.
- Oxlint ciblé customer-service — réussi avec un avertissement préexistant `no-useless-fallback-in-spread` dans une autre portion du fichier.
- Prettier `--check` sur les sept fichiers modifiés et `git diff --check` — réussis.
- Builds de production et appels HTTP contre un service démarré — non exécutés ; les validations de types et tests ciblés couvrent le changement de contrat.

## Points ouverts et suite

- Le correctif doit être déployé à la fois sur `customer-service` et le bundle customer-portal avant de refaire le parcours dans le navigateur.
