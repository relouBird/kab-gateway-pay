# Journal — CDC-02 Cycle de vie client

## Sélection des documents du dossier client

- **Date :** 2026-12-03.
- **Statut :** correction locale ; essai authentifié avec fichier synthétique à effectuer.
- **Objectif :** éviter la perte de sélection au retour du sélecteur de fichiers, selon CDC-02 CUS-F-06 et ADR-004/005.
- **Changements :** le retour de focus ne recharge plus le dossier pendant l'ouverture du sélecteur ; la sélection et l'annulation rétablissent le comportement normal. L'indicateur de focus clavier est visible. Le README précise l'activation locale du téléversement synthétique ; les protections serveur ne sont pas modifiées.
- **Fichiers modifiés :** `apps/customer-portal/src/components/layout/CustomerFileLayout.tsx`, `CustomerFilePage.css`, `apps/customer-portal/src/pages/CustomerFileDocumentsPage.tsx`, `CustomerFileRoutes.test.tsx`, `services/customer-service/README.md` et ce journal.
- **Validation :** `pnpm --filter customer-portal exec vitest run src/pages/CustomerFileRoutes.test.tsx` — 14 tests réussis, dont sélection après focus, annulation et refus 503 ; `pnpm --filter customer-portal typecheck` et `pnpm --filter customer-portal lint` — réussis. Vérification du code backend et du transport multipart ; aucun téléversement HTTP authentifié exécuté.
- **Points ouverts :** le drapeau local est désactivé par défaut ; le stockage de production et les documents réels restent interdits jusqu'à validation des protections.
- **Suite attendue :** tester avec une session cliente, un catalogue publié contenant une exigence documentaire et un fichier synthétique autorisé.

## Diagnostic de la consultation des activations

- **Date :** 2026-12-03.
- **Statut :** migration locale appliquée ; vérification HTTP authentifiée à effectuer.
- **Objectif :** résoudre l'erreur Prisma P2021 sur `GET /customers/me/activations` (CDC-02 CUS-F-26).
- **Diagnostic :** la migration `20261203120000_customer_activation_2b`, qui crée notamment `CustomerActivationRequest`, n'est pas appliquée à la base locale ciblée par la configuration Prisma.
- **Changements :** après confirmation du porteur concernant la cible, la sauvegarde et l'autorisation, application de la migration existante sur la base locale, sans réinitialisation ni changement applicatif.
- **Fichier modifié :** ce journal uniquement ; la base `kgpay_customer`, schéma `public`, a été migrée.
- **Validation :** depuis `services/customer-service`, `pnpm exec prisma migrate status --config=prisma.config.ts` a confirmé la migration en attente, puis son application par `pnpm exec prisma migrate deploy --config=prisma.config.ts` ; un second contrôle de statut indique que la base est à jour. `pnpm exec prisma db execute --stdin --config=prisma.config.ts` a vérifié la lecture des cinq tables 2B. L'endpoint authentifié n'a pas été retesté.
- **Points ouverts :** les tests d'acceptation et la recette 2B restent ouverts ; ce contrôle ne les remplace pas.
- **Suite attendue :** retester l'endpoint avec une session client et examiner toute erreur restante.

## Chemin privé du stockage documentaire

- **Statut :** terminé localement, déploiement non exécuté.
- **Objectif :** configurer un chemin absolu et persistant pour les documents du `customer-service`, séparé de son runtime comme le volume média partenaire, tout en conservant la confidentialité exigée par ADR-004.
- **Changements :** `CUSTOMER_DOCUMENT_STORAGE_DIR` devient obligatoire et doit désigner un chemin absolu non-racine; au démarrage, le service refuse un chemin situé dans l'APP_ROOT, un webroot ou un répertoire généré, y compris après résolution des liens symboliques. Le répertoire est créé en `0700`, les nouveaux fichiers en `0600`. Les documents restent accessibles uniquement via les routes autorisées du service; les documents réels restent bloqués.
- **Fichiers modifiés :** `.env.example`, `.github/workflows/deploy-planet-host.yml`, `services/customer-service/env.schema.json`, `services/customer-service/src/config/customer.config.ts`, `services/customer-service/src/config/customer.config.spec.ts`, `services/customer-service/src/customer/document-store.ts`, `services/customer-service/src/customer/document-store.spec.ts`, `services/customer-service/README.md`, `docs/CONFIGURATION-ENVIRONNEMENT.md`, `docs/deployment/PLANETHOSTER-MIGRATION-TEST.md`.
- **Exigences :** CDC-02 CUS-F-06 à CUS-F-08; ADR-004 S1, S3, S10.
- **Validation :** suite complète `customer-service` — 12 suites, 53 tests passés; `tsc --noEmit --incremental false` — réussi; `node --test scripts/generate-env.test.cjs` — 9 tests passés; Prettier ciblé sur sources, schéma, workflow et documents de déploiement/journal — réussi; `git diff --check` — réussi. Le contrôle Prettier large a signalé qu'il ne sait pas parser `.env.example` et que le README customer / guide d'environnement ne sont pas formatés globalement; ils n'ont pas été reformatés en bloc.
- **Points ouverts :** le dossier serveur doit être créé et son écriture vérifiée; le profil `KG_PAY_APP_ENV` `test` doit recevoir `/home/tfrtbadvag/kgservices-test/customer-files`. La production nécessite un chemin privé distinct. Garde des documents réels et recette de production non levées.
- **Suite attendue :** mettre à jour le profil GitHub `test`, déployer le code, puis vérifier le démarrage et le stockage synthétique autorisé avant toute recette; ne pas activer les documents réels.

- **Date :** 2026-12-03
- **Statut :** backend 2B implémenté et compilé; tests existants passés; tests d'acceptation 2B et recette métier restent à faire.
- **Objectif :** ajouter l'activation client par partenaire/méthode, sans configuration JSON ni logique financière, conformément aux arbitrages du porteur.

## Décisions confirmées

- Le client ne demande ni ne modifie une activation. `OPERATIONS_ADMIN` assigne les méthodes et prend les décisions ; une seule identité intervient par décision. `CONFIGURATION_ADMIN` ne reçoit pas la permission d'activation.
- Le cycle omet `DEMANDEE` : création directe en `EN_COURS`, puis `ACTIVE` ou `REFUSEE`; une activation peut passer `ACTIVE → SUSPENDUE → ACTIVE`. `REFUSEE` est terminale dans ce premier incrément.
- Un step-up `customer-decision` est exigé pour chaque transition d'état, mais pas pour créer une activation en `EN_COURS`.
- La progression est calculée sur les méthodes configurées du client ; le statut global `ACTIF` requiert un dossier `VALIDE` et au moins une méthode `ACTIVE`.
- Le catalogue local utilise un snapshot signé initial puis les événements signés du cœur 3. `CUSTOMER_CONFIGURATION`, champs JSON libres, orchestration, frais, limites de risque et contrôle transactionnel du cœur 5 restent hors périmètre.

## Changements réalisés

- Ajout des modèles Prisma pour les liens client-partenaire, les activations par méthode, leur historique append-only et la projection locale filtrée du catalogue.
- Ajout de l'API staff de liste/démarrage/transitions et de l'API client de consultation/progression. Les créations et transitions sont idempotentes, versionnées et journalisées ; les événements sont ajoutés à l'outbox dans la transaction métier.
- Ajout de la réception HMAC des événements partenaires, de la synchronisation du snapshot signé et du contrôle de séquence pour préserver les suspensions urgentes à numéro de catalogue égal.
- Ajout de `customer.activation.manage`, attribution à `OPERATIONS_ADMIN`, version de permissions `pv=4`, contrats Yup/types et configuration dédiée, facultative pour maintenir le démarrage du 2A.
- Mise à jour du CDC-02, du README de `customer-service`, du guide d'environnement et du présent journal.
- Aucun partenaire réel ni donnée réelle introduits. Aucun média, secret, contact ou détail d'appel n'est copié dans la projection ou les événements d'activation.

## Fichiers concernés

- `.env.example`, `docs/CONFIGURATION-ENVIRONNEMENT.md`
- `docs/cdc/CDC-02-cycle-de-vie-client.md`
- `docs/journal/2026-12-03/CDC-02-cycle-de-vie-client.md`
- `packages/contracts/src/{iam,index,customer,partner}.ts`
- `services/customer-service/README.md`
- `services/customer-service/env.schema.json`
- `services/customer-service/prisma/schema.prisma`
- `services/customer-service/prisma/migrations/20261203120000_customer_activation_2b/migration.sql`
- `services/customer-service/src/config/customer.config.ts`
- `services/customer-service/src/customer/{customer-activation-progress,customer-activation,customer-activation.controller,internal-partner-catalog.controller,partner-catalog-projection.service,customer-lifecycle.service,customer.module}.ts`
- `services/customer-service/src/customer/customer-lifecycle.service.spec.ts`
- `apps/staff-portal/src/features/customers/CustomerFileReviewPage.test.tsx`

## Validations réellement exécutées

- `pnpm exec prettier --write ...` sur les fichiers TypeScript concernés : réussi.
- `pnpm --filter customer-service exec prisma format --schema prisma\schema.prisma` : réussi.
- `pnpm --filter @kgpay/contracts build` : réussi.
- `pnpm --filter customer-service exec prisma generate --config=prisma.config.ts` : réussi.
- `pnpm --filter @kgpay/auth-guard build` et `pnpm --filter @kgpay/runtime build` : réussis.
- `pnpm --filter @kgpay/contracts exec tsc --noEmit -p ..\..\services\customer-service\tsconfig.json` : réussi.
- `pnpm --filter customer-service lint` : réussi avec un avertissement préexistant `unicorn(no-useless-fallback-in-spread)` sur `searchFilter ?? {}` dans la liste des dossiers.
- `pnpm --filter @kgpay/contracts lint` : réussi.
- `pnpm --filter customer-service exec prisma validate --config=prisma.config.ts` : réussi.
- `pnpm --filter customer-service exec nest build` : réussi.
- `pnpm run typecheck` : réussi, 11 tâches Turbo.
- `pnpm run test` : réussi, 10 tâches Turbo; auth-service 33 tests, customer-service 50 tests, partner-service 9 tests.
- `pnpm --filter staff-portal test -- src/features/customers/CustomerFileReviewPage.test.tsx` : réussi, 1 fichier et 4 tests.
- Les tests unitaires existants ne couvrent pas encore les critères spécifiques aux transitions et à la projection 2B; les validations de concurrence, step-up à usage unique et suspension urgente restent ouvertes.
- Migration : générée, mais **non appliquée** à une base.
- Recette G1/RECETTE-03 : **non exécutée et toujours non franchie**.

## Points ouverts et suite attendue

- Configurer et vérifier, dans chaque environnement, `PARTNER_CATALOG_SNAPSHOT_URL__CUSTOMER_SERVICE`, la clé partagée avec `EVENT_HMAC_SECRET__PARTNER_SERVICE` et `PARTNER_EVENT_DELIVERY_URL__PARTNER_SERVICE`.
- Le relais HTTP sortant de `customer-service` n'est pas raccordé : les événements d'activation sont persistés en outbox, mais ne sont pas encore livrés aux cœurs 5/12/13.
- Le cœur 5 doit consommer les événements et appliquer l'éligibilité client/méthode/catalogue dans sa transaction ; ce travail est hors de cette tranche.
- Appliquer la migration uniquement sur une base dédiée après sauvegarde et revue opérateur.
- Ajouter/exécuter les tests d'états, step-up, concurrence, idempotence, projection, historique et outbox, puis la recette 2B. Les tests existants passés ne constituent pas une recette 2B.
- La gate G1/RECETTE-03, la disponibilité/routage public des médias et les gates de production du cœur 3 restent indépendants et non franchis.

## Suivi — documentation centrale et collection Postman

- **Statut :** terminé pour la documentation ; aucun changement backend supplémentaire.
- **Objectif :** rendre visible l'état réel du 2B dans l'index documentaire et fournir les exemples d'appels du parcours backend.
- **Changements :** `docs/README.md` distingue le code 2B ajouté des tests, de la recette et de l'intégration cœur 5 qui restent à faire. La collection Postman `customer-service` documente la consultation client, les routes personnel, le démarrage et les transitions d'activation avec `expectedVersion`/step-up, ainsi que l'initialisation locale de la projection signée. La clé HMAC reste une variable locale vide et aucun partenaire réel n'est ajouté.
- **Exigences :** CDC-02 §2.2 et CUS-F-26 ; endpoints backend 2B documentés au §8.
- **Fichiers modifiés :** `docs/README.md`, `collections/customer-service.postman_collection.json`, présent journal.
- **Validations :** `prettier --write` sur la collection Postman, parsing JSON et vérification des 6 requêtes 2B : réussis ; `git diff --check` : réussi avant cette mise à jour du journal. Prettier signale aussi `docs/README.md`, mais le même contrôle échoue sur sa version `HEAD` ; le fichier n'a pas été reformaté en bloc. Les validations de tests et typecheck sont consignées ci-dessus.
- **Points ouverts :** les validations, migration, relais de l'outbox et recette restent ouverts comme indiqué ci-dessus.
- **Suite attendue :** exécuter les validations 2B et la recette après accord du porteur et configuration d'un environnement dédié.
