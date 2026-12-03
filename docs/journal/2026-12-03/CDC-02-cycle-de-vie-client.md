# Journal — CDC-02 Cycle de vie client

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
