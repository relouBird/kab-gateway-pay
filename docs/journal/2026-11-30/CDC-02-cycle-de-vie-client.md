# CDC-02 — Incrément initial customer-service

- **Date :** 2026-11-30
- **Statut :** terminé pour cette tranche technique ; CDC-02 reste en cours.
- **Objectif :** démarrer le Cœur 2A avec un service client autonome, une réception sécurisée des événements d'identité et un traitement idempotent de `IdentityRegistered`.
- **Référence :** [CDC-02](../../cdc/CDC-02-cycle-de-vie-client.md), [ADR-003](../../architecture/ADR-003-transport-evenements-inter-services.md), [ADR-004](../../architecture/ADR-004-stockage-documents-client.md).

## Changements

- Ajout de [customer-service](../../../services/customer-service/) avec configuration validée, health check, Prisma et migration pour sa base dédiée.
- Ajout des contrats versionnés d'événements d'identité et des champs contact/langue nécessaires à `IdentityRegistered`.
- Ajout de la réception HTTP interne signée HMAC, de la validation de charge utile, de l'inbox transactionnelle idempotente et du contrôle de séquence.
- `IdentityRegistered` crée un client et un dossier `BROUILLON` sans doublon. En l'absence de catalogue publié, le dossier n'a pas de version de catalogue attachée ; aucun catalogue métier n'est inventé.
- Le producteur `auth-service` persiste `preferredLocale` et l'inclut avec le contact dans l'événement d'inscription. Les schémas/migrations associés sont dans [auth-service](../../../services/auth-service/).
- Les tests ciblés couvrent la configuration, les signatures, la protection des coordonnées, l'idempotence/séquencement et le payload du producteur.

## Fichiers et exigences concernés

- [Service et tests](../../../services/customer-service/) : démarrage, health check, config, persistance, événements, sécurité et tests unitaires.
- [Contrats partagés](../../../packages/contracts/src/events.ts) et [types IAM](../../../packages/contracts/src/iam.ts).
- [Producteur d'identité](../../../services/auth-service/src/auth/auth.service.ts), contrôleur et schéma Prisma.
- Exigences CDC-02 liées à la base autonome, la livraison interservices, la synchronisation identité-client et la création idempotente ; ADR-003 et ADR-004.

## Validations exécutées

- `pnpm --filter @kgpay/contracts build` — réussi.
- `pnpm --filter customer-service lint` et `pnpm --filter auth-service lint` — réussis.
- TypeScript `tsc --noEmit` pour `customer-service` et `auth-service` — réussis.
- Jest `customer-service` — 6 suites, 26 tests réussis.
- Jest `services/auth-service/src/auth/identity-event.spec.ts` — 1 suite, 2 tests réussis.
- `node --test scripts/generate-env.test.cjs` — 7 tests réussis.
- `prisma format` puis `prisma validate` sur le schéma `customer-service` — réussis ; validation effectuée avec une URL PostgreSQL fictive et sans connexion à une base.
- `pnpm --filter customer-service exec nest build` — réussi.
- `pnpm --filter customer-service build` — non abouti : le hook `prebuild` requiert `DATABASE_URL__CUSTOMER_SERVICE` dans la configuration locale. Aucune base ni configuration locale réelle n'a été fournie.
- La commande Prettier globale a terminé en erreur sur `.env.example`, les schémas Prisma et le SQL, faute de parseurs associés ; les fichiers TypeScript/JSON/Markdown traités ont été formatés et le schéma Prisma a été formaté par Prisma.

## Points ouverts et suite

- L'outbox d'`auth-service` n'expédie pas encore les événements : livraison HTTP, retries/backoff, états `DEAD` et rejeu opérateur sont à implémenter conformément à ADR-003.
- `auth-service` ne produit pas encore les événements de changements de contact/langue ; le consommateur peut les traiter, mais la synchronisation complète n'est pas livrée.
- Pas de recette avec PostgreSQL réel, d'application de migration, ni de test HTTP de bout en bout ; le filtrage réseau de `/internal/*` reste à établir par l'infrastructure.
- Un dossier sans catalogue publié est créé sans version ; l'approbation conformité du catalogue reste un préalable à la recette métier. Aucun upload de documents réels n'est activé.
- **Prochaine tranche recommandée :** implémenter et tester le relais HTTP sortant d'`auth-service` avec livraison au moins une fois, séquence, retries/backoff, `DEAD` et rejeu opérateur ; traiter ensuite l'émission des événements de changement de contact/langue.

## Complément — Collection de développement

- **Statut :** terminé.
- Ajout de [customer-service.postman_collection.json](../../../collections/customer-service.postman_collection.json) avec health check, signature HMAC de requêtes `IdentityRegistered` synthétiques et rejeu pour observer l'idempotence.
- Ajout dans le [README du service](../../../services/customer-service/README.md) des rôles des variables, de la génération locale des trois clés indépendantes et de la configuration Postman sans secret partagé.
- **Validation :** les deux collections sont parsées comme JSON Postman v2.1 ; le script de pré-requête a été exécuté localement avec une clé fictive pour vérifier que sa signature correspond à HMAC-SHA-256 du timestamp et du corps résolu. Aucune requête HTTP réelle n'a été exécutée, faute de service et base locale configurés.

## Complément — CORS et documentation OpenAPI

- **Statut :** terminé.
- Ajout de `CORS_ORIGINS__CUSTOMER_SERVICE` avec allowlist d'origines exactes ; CORS est désactivé si la liste est vide et les origines HTTP sont refusées en production.
- Les en-têtes navigateur permis sont `Authorization`, `Content-Type` et `X-Correlation-Id`. Les headers de signature HMAC ne sont pas CORS-autorisés : `/internal/events` est strictement serveur-à-serveur et aucun secret n'est destiné au navigateur.
- Ajout de Swagger hors production sur `/docs` et `/docs-json`, avec les routes health et interne, les trois variantes d'événements, les headers HMAC et les réponses 200/400/401.
- Mise à jour du modèle d'environnement et des guides [customer-service](../../../services/customer-service/README.md) et [docs](../../README.md).
- **Validations :** lint réussi, typecheck réussi, build NestJS réussi ; 8 suites et 33 tests `customer-service` réussis, dont tests CORS/OpenAPI ; les 7 tests du générateur d'environnement réussissent. Aucune recette HTTP ou base réelle n'a été exécutée. Le build workspace standard dépend toujours de la configuration locale PostgreSQL générée.

## Complément — Résolution du fichier d'environnement au démarrage

- **Statut :** terminé.
- Reproduit l'échec de `nest start --watch` alors que `.generated/env/customer-service.env` existait. Le chargeur ne retrouvait le fichier qu'avec des chemins calculés depuis `__dirname`, trop dépendants de la forme de compilation/watch.
- La résolution cherche désormais le fichier généré dans les répertoires parents du module et du répertoire courant, tout en conservant la priorité explicite de `KG_PAY_ENV_FILE`.
- **Validations :** tests ciblés du chargeur (3/3), lint et typecheck réussis. Démarrage réel par `nest start --watch` : compilation sans erreur, application démarrée, `GET http://localhost:3001/health` a répondu `{"status":"ok"}`. Le processus de validation a ensuite été arrêté.

## Complément — Cycle client et livraison des événements

- **Statut :** terminé pour les fonctionnalités backend implémentées dans cette tranche ; le CDC-02 reste en cours, soumis aux gates ci-dessous.
- **Changements :** ajout des API de cycle de vie client et personnel, des catalogues versionnés et de leur publication, de la consultation auditée des versions documentaires, de la recherche exacte et de la pagination. Les dossiers créés avant le premier catalogue publié y sont rattachés lors de sa publication. Les notifications SMTP FR/EN sont persistées, réessayées et marquées `DEAD` après épuisement des tentatives. `auth-service` émet les changements de contact/langue et possède une livraison HTTP signée avec suivi/rejeu opérateur de son outbox, en conservant l’identifiant d’événement. Après arbitrage, une soumission initiale `INCOMPLET` autorise la correction des seuls éléments manquants ; après examen, le client reste limité aux éléments d’un complément explicite. Une réapplication ne préremplit plus les champs archivés dans le catalogue actif.
- **Chemins concernés :** `services/customer-service/` (cycle client, catalogues, notifications, chiffrement et migrations), `services/auth-service/` (événements d’identité, outbox et opérations), `packages/contracts/` et les tests associés.
- **Exigences :** CDC-02 — cycle client, administration/catalogues, notifications et événements d’identité ; ADR-003 — transport interservices et rejeu d’outbox.
- **Validations exécutées :** builds et typechecks de `auth-service` et `customer-service` réussis ; lint des deux services réussi (un avertissement `unicorn(no-useless-fallback-in-spread)` subsiste dans `customer-lifecycle.service.ts`) ; tests `customer-service` : 12 suites, 53 tests réussis ; tests `auth-service` : 13 suites, 39 tests réussis. `git diff --check` ne signale pas d’erreur.
- **Gates et points ouverts :** les événements sortants de `customer-service` restent persistés sans relais vers les autres cœurs ; les destinataires doivent être définis avant d’inventer leurs URLs. Le catalogue initial reste à faire approuver par la conformité. Les protections de production des documents réels ne sont pas validées et l’upload réel reste désactivé. Aucune migration n’a été appliquée à une base réelle et aucune recette PostgreSQL de bout en bout n’a été exécutée.
- **Suite attendue :** définir les consommateurs du relais sortant, faire approuver le catalogue initial et valider les protections de production avant toute recette métier ou activation de documents réels. Les chantiers transversaux de mutualisation SMTP/CORS/environnement et de documentation des écarts de protection CDC feront l’objet d’une branche distincte après la PR.

## Complément — Runtime SMTP et environnement partagé

- **Statut :** terminé pour l'intégration technique ; recette d'exploitation en attente.
- **Changements :** le module de notifications de `customer-service` utilise maintenant le transport SMTP fourni par `@kgpay/runtime`. Les origines CORS et paramètres SMTP sont définis via les clés globales, puis filtrés dans le schéma propre au service. Les validations de configuration restent strictes et les erreurs SMTP sont conservées dans le mécanisme de notification/retry existant.
- **Chemins concernés :** `services/customer-service/`, `packages/runtime/`, `.env.example`, [guide de configuration](../../CONFIGURATION-ENVIRONNEMENT.md) et [registre de protections](../../SECURITE-RENFORCEMENTS-PAR-CDC.md).
- **Références :** configuration des notifications du CDC-02 ; ADR-001 D11.
- **Validations :** tests customer — 10 suites/43 tests ; lint, `tsc --noEmit` et build NestJS réussis. Le lint signale encore l'avertissement `unicorn(no-useless-fallback-in-spread)` dans `customer-lifecycle.service.ts`.
- **Points ouverts et suite :** aucune livraison SMTP réelle ni recette sur base PostgreSQL n'a été effectuée. Migrer les variables du profil de déploiement, puis valider le fournisseur SMTP, CORS et les migrations en environnement autorisé.
