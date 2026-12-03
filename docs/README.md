# KG Pay (Kab Gateway Payment)

Plateforme d'agrégation et d'orchestration de paiements : elle centralise plusieurs partenaires financiers (Mobile Money, puis cartes), orchestre les opérations de collecte et de versement, tient une comptabilité interne et assure traçabilité et rapprochement. Premier public visé : des clients **particuliers** accompagnés par l'entreprise. Zone envisagée : CEMAC (couverture exacte à fixer).

> **Ce fichier est le point d'entrée pour toute IA ou tout développeur.** Lis-le en entier avant de produire du code ou de la documentation.

---

## 1. État d'avancement

| Cœur | Intitulé                            | Service                | CDC                                                                                            | Code                                                                                          |
| ---- | ----------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 1    | Identité et accès                   | `auth-service`         | V1 et recette déclarées clôturées/testées par le porteur (`docs/cdc/CDC-01-identite-acces.md`) | Backend livré ; relais HTTP signé et événements contact/langue implémentés                    |
| 2    | Cycle de vie client                 | `customer-service`     | v0.2 cadré pour l'implémentation 2A (`docs/cdc/CDC-02-cycle-de-vie-client.md`)                 | 2A livré en code ; backend 2B ajouté, non testé ; relais sortant, intégration cœur 5, recette et gates restent |
| 3    | Référentiel partenaires et méthodes | `partner-service`      | CDC-03 en cours d'implémentation backend ; G1, volume public en production et RECETTE-03 restent à traiter | Module catalogue backend et bibliothèque d'images ; aucun code du cœur 4 ni frontend |
| 4    | Configuration des intégrations      | `partner-service`      | À faire                                                                                        | —                                                                                             |
| 5    | Orchestration des paiements         | `payment-service`      | À faire                                                                                        | —                                                                                             |
| 6    | Comptes et comptabilité interne     | `ledger-service`       | À faire                                                                                        | —                                                                                             |
| 7    | Versements                          | `payout-service`       | À faire                                                                                        | —                                                                                             |
| 8    | Tarification                        | `ledger-service`       | À faire                                                                                        | —                                                                                             |
| 9    | Risque et conformité                | `risk-service`         | À faire                                                                                        | —                                                                                             |
| 10   | Opérations internes                 | `ops-service`          | À faire                                                                                        | —                                                                                             |
| 11   | Rapprochement                       | `ops-service`          | À faire                                                                                        | —                                                                                             |
| 12   | Notifications et reporting          | `notification-service` | À faire                                                                                        | —                                                                                             |
| 13   | Audit et traçabilité                | `audit-service`        | À faire                                                                                        | —                                                                                             |
| 14   | Litiges et contestations            | `ops-service`          | À faire                                                                                        | —                                                                                             |

Mettre à jour ce tableau à chaque validation de CDC et à chaque livraison de code.

## 2. Sources de vérité et ordre de lecture

Les documents sont dans `docs/`. En cas de conflit, l'ordre de priorité est le suivant :

1. **Le code et les tests**, pour ce qui est effectivement implémenté.
2. **Le CDC du cœur concerné** (`docs/cdc/CDC-XX-*.md`), pour ce qui doit être construit.
3. **Les ADR** (`docs/architecture/`), pour les décisions d'architecture, dont le cadrage frontend et le routage proposés dans ADR-002.
4. **Le référentiel v0.3** (`docs/KG Pay – Core Business Version-0.3.md`), pour la vision, le vocabulaire, les règles RP et les diagrammes.
5. Les versions v0.1 et v0.2 : **historique uniquement**, ne pas les utiliser pour décider.

Le dépôt Git local est initialisé à sa racine sur `main`, avec une branche `dev` pour l'intégration et des branches de
travail dérivées de `dev`. La branche `test` est réservée au déploiement de test et ne remplace pas `dev`. Le workspace pnpm/Turborepo et le remote `origin` sont en place. `auth-service` possède des tests unitaires et des parcours HTTP intégrés CUSTOMER/STAFF sur un schéma PostgreSQL temporaire isolé. Le porteur du projet a déclaré le CDC-01 V1 et sa recette clôturés/testés le 29 novembre 2026 ; les résultats détaillés des contrôles antérieurs ne sont pas un procès-verbal de recette. Les éventuels prérequis SMTP, récupération d'accès et hébergement de production restent des gates de production, pas des blockers à la clôture V1. Les deux portails frontend sont présents. Le backend et le frontend CDC-02 couvrent les parcours 2A en code ; le backend 2B de gestion des activations et de projection catalogue a été ajouté sans exécuter les tests. Le relais sortant de `customer-service`, l'intégration transactionnelle du cœur 5, la recette métier et les protections de production restent ouvertes.

Le template de dossier est mentionné dans des documents existants, mais aucun fichier de template n'est présent dans `docs/` à la date de cette revue. Ne pas supposer qu'il existe ; le créer ou corriger les références avant de l'utiliser.

**Ordre de lecture pour une nouvelle tâche :** ce README → ADR-001 → ADR-002 si la tâche touche au frontend ou au déploiement → référentiel v0.3 (§2 principes, §6.1 objets à ne pas fusionner) → CDC du cœur concerné → code existant.

**Pour une tâche frontend :** lire l'ADR-002 puis le CDC du cœur concerné. Le frontend et le backend d'un même cœur sont décrits dans le même CDC ; ne pas créer un CDC global séparé pour le frontend.

Un document distingue toujours ce qui est **[RÉFÉRENTIEL]**, **[DÉCISION]** (du porteur du projet) et **[PROPOSITION]** (à valider). Ne jamais présenter une proposition comme une décision, ni un point ouvert comme déjà implémenté.

Le guide [Configuration locale et variables d'environnement](./CONFIGURATION-ENVIRONNEMENT.md)
décrit le fichier source unique, toutes les variables, le SMTP et CORS partagés
ainsi que la génération ciblée ou complète. Le registre
[Protections à renforcer par CDC](./SECURITE-RENFORCEMENTS-PAR-CDC.md) reprend
les gates et points ouverts attestés par les documents de référence.

## 3. Architecture en bref

Détails et justifications : `docs/architecture/ADR-001-monorepo-microservices.md`.

- **Monorepo pnpm workspaces + Turborepo** (outillage validé au bootstrap), **microservices NestJS autonomes**, **aucune API Gateway applicative**.
- **Une base par service.** Aucun accès à la base d'un autre service. Un schéma Prisma par service, aucun package Prisma partagé.
- **Communication** : événements asynchrones avec Transactional Outbox ; appels HTTP inter-services seulement s'ils sont justifiés dans un CDC.
- **Authentification** : `auth-service` émet des JWT HS256 ; les services de confiance les vérifient localement avec le secret partagé runtime via `@kgpay/auth-guard`. Ce secret permet aussi de fabriquer des JWT et n'est jamais publié comme JWKS.
- **Packages partagés** (`packages/`) : strictement techniques. `@kgpay/runtime` mutualise le loader d'environnement, les règles CORS et le transport SMTP ; `@kgpay/contracts` partage les schémas Yup/types de transport frontend/backend conformément à ADR-002 D3. Aucun modèle de persistance ni règle métier n'est partagé.
- **Frontend** : interfaces cadrées cœur par cœur dans les CDC correspondants ; voir [ADR-002](./architecture/ADR-002-applications-frontend-et-routage-mutualise.md) pour les propositions d'organisation, de contrats partagés et de routage.
- `apps/customer-portal` couvre le CDC-01 (inscription, OTP e-mail, connexion, récupération/changement de mot de passe, changements de contact avec step-up et sessions) et « Mon dossier » 2A (profil construit depuis le catalogue publié, pièces synthétiques, soumission, compléments, historique et nouvelle demande).
- `apps/staff-portal` couvre les parcours personnels du CDC-01 ainsi que les dossiers et catalogues 2A : examen, notes internes, compléments, décisions avec step-up, cycle de vie et versions de catalogue selon permissions. Les autorisations restent contrôlées par les services backend.
- `customer-service` est consommé via `VITE_CUSTOMER_API_URL`, configurable indépendamment de l'origine de chaque portail ; consulter `.env.example` pour l'exemple local.
- **Un service n'est créé que lorsque le CDC de son cœur est validé, sauf dérogation explicite du porteur.** Une dérogation n'équivaut ni à la validation complète du CDC ni à la recette métier.
- `partner-service` implémente uniquement le catalogue backend du CDC-03 sous dérogation de démarrage ; cela ne lève pas la gate G1 et ne vaut pas recette. Aucun workspace `@kgpay/common` ou `packages/ui` n'est créé pour cette tâche.

```text
kgpay/
├── docs/            # référentiels, ADR, CDC (template à créer)
├── apps/            # applications web (cible proposée dans ADR-002)
├── .env             # source locale unique, ignorée par Git
├── .env.example     # modèle versionné sans secrets
├── .generated/env/  # sorties générées et ignorées, par workspace et usage
├── packages/        # @kgpay/runtime, contracts, auth-guard, etc.
├── services/        # un dossier par microservice
└── scripts/         # generate-env.cjs, etc.
```

## 4. Règles impératives pour l'IA

**À faire**

- Lire le CDC du cœur avant de coder, et citer les identifiants (`IAM-F-05`, `RP-10`…) dans les commits, tests et commentaires pertinents.
- Respecter les frontières : un cœur ne réalise pas ce que le référentiel lui interdit (section « Frontières » de chaque cœur).
- Écrire les tests **en même temps** que le code, en partant des critères d'acceptation du CDC.
- Signaler toute ambiguïté, contradiction ou point manquant au lieu de le résoudre en silence.
- Mettre à jour le CDC et son « delta » quand l'implémentation révèle un écart.
- Écrire les identifiants de code, routes, noms d'événements et de tables en **anglais** ; la documentation en **français**.

**À ne pas faire**

- Ne pas inventer d'endpoint, de règle, de valeur chiffrée ou de décision absents des documents. Les valeurs par défaut des CDC sont des propositions configurables.
- Ne pas créer d'`api-gateway`, de base partagée entre services, ni d'import d'un service vers un autre.
- Ne jamais committer de secret dans `.env.example`, les journaux, les événements ou les messages d'erreur. Le `.env` racine local est ignoré ; ses sorties runtime générées le sont également.
- Ne pas contourner les invariants métier de la section 5, même « temporairement ».
- Ne pas supposer qu'une fonctionnalité décrite est implémentée : vérifier le code.

## 5. Invariants métier à ne jamais violer

Issus du référentiel v0.3 (§2, §6.1, règles RP) :

1. **Opération ≠ tentative.** Une `FINANCIAL_OPERATION` est l'intention métier ; chaque échange technique avec un partenaire est une `PAYMENT_ATTEMPT` historisée.
2. **Un timeout n'est ni un succès ni un échec.** L'état est `INCONNUE` ; toute nouvelle exécution équivalente est bloquée tant que le résultat n'est pas établi (RP-02).
3. **Statut partenaire ≠ statut comptable.** Le succès d'un appel externe et la comptabilisation sont deux faits distincts.
4. **Idempotence partout** : une requête rejouée ou un callback rejoué ne produit aucun nouvel effet financier (RP-01).
5. **Écritures comptables immuables** : on corrige par contre-passation tracée, jamais par modification ou suppression (RP-13) ; chaque journal est équilibré (partie double).
6. **Annuler ≠ rembourser ≠ extourner.** Trois notions distinctes (référentiel §2).
7. **Séparation des responsabilités** : l'approbateur est différent du demandeur et de l'instructeur (RP-10).
8. **Un événement n'est publié qu'après persistance** par le domaine propriétaire (RP-14).
9. **Toute action sensible est auditée** (RP-17).
10. **Le rapprochement constate, il ne réexécute jamais** une opération.
11. **CUSTOMER ≠ PAYER ≠ bénéficiaire** ; la relation est portée par l'opération.
12. **Partenaire ≠ méthode de paiement ≠ endpoint technique.**

## 6. Conventions

- TypeScript en mode strict ; NestJS ; Prisma par service.
- Identifiants UUIDv7. Dates et heures en UTC (ISO 8601).
- **Montants** : entiers dans l'unité mineure de la devise, toujours accompagnés du code devise. Jamais de nombres flottants pour de l'argent.
- Erreurs normalisées (code stable + message), `correlationId` propagé de bout en bout.
- États : utiliser le vocabulaire normalisé du référentiel v0.3, sans en inventer de variantes. La v0.1 et la v0.2 restent historiques.
- Événements : nom au passé (`IdentityRegistered`), versionnés, schémas dans `@kgpay/contracts`.
- Permissions : `domaine.ressource.action`, déclarées dans `@kgpay/contracts`.

## 7. Variables d'environnement

Par défaut, la source locale est `.env` à la racine. Des profils locaux comme `.env.test` et `.env.prod` peuvent aussi être conservés ; ils sont ignorés par Git et sélectionnés explicitement pendant la génération avec `--source-file`. Ne jamais copier un profil par-dessus le `.env` local pour changer d'environnement. Aucun fichier `.env` source n'est chargé directement par un service : les variables sont filtrées et générées par workspace. `.env.example` décrit les noms attendus sans contenir de secrets ; les workflows PlanetHoster reconstruisent le profil depuis le secret GitHub `KG_PAY_APP_ENV` de l'environnement sélectionné (`production` ou `test`), sans le copier dans le clone source sur PlanetHoster.

Les clés communes prennent la forme `GLOBAL__<KEY>` (par exemple `GLOBAL__VITE_AUTH_API_URL` pour les portails) ; les clés propres à un workspace utilisent un suffixe qui identifie leur cible (par exemple `DATABASE_URL__AUTH_SERVICE`). Le générateur retire ce préfixe/suffixe pour écrire le nom que le code cible attend. Un `env.schema.json` conserve `properties`, `requiredKeys` et `sharedKeys`, et déclare aussi `targetPrefix`.

Les sorties sont centralisées et ignorées dans `.generated/env/`, à la racine du dépôt :

- `.generated/env/auth-service.env` contient toutes les variables déclarées et requises par `auth-service`, y compris ses secrets. `@kgpay/runtime` le charge au démarrage, pour les CLI et depuis Prisma Config. Il n'est pas copié dans `dist` et ne doit pas être publié.
- Chaque workspace déclarant un `env.schema.json` reçoit un fichier unique `.generated/env/<workspace>.env`. Les variables sont filtrées par schéma; les portails ne reçoivent que leurs variables `VITE_*` publiques. Les packages partagés n'ont pas d'environnement par défaut ; leur configuration leur est passée par le consommateur.

`pnpm env:generate` génère un fichier par workspace déclaré; `pnpm env:generate --target auth-service` ou `--target customer-service` limite l'opération à un workspace. Les scripts `build`, `dev`, `test`, `typecheck` et les commandes de base de données régénèrent le fichier ciblé avant exécution. Les variables déjà injectées dans le processus gardent la priorité sur les valeurs du `.env`. Un `--source-file` explicite est prioritaire et un `--output-dir` temporaire peut éviter d'écrire les sorties dans le dépôt. SMTP et CORS sont définis une fois sous `GLOBAL__SMTP_*` et `GLOBAL__CORS_ORIGINS`, puis filtrés dans les schémas des services backend.

## 8. Commandes disponibles et cibles

Commandes de validation actuellement disponibles :

```bash
pnpm install
pnpm env:generate
pnpm dev
pnpm run build
pnpm run lint
pnpm run typecheck
pnpm run test
pnpm build:runtime
pnpm lint:runtime
pnpm typecheck:runtime
pnpm test:runtime
pnpm test:e2e:auth-service
pnpm test:e2e:auth-service:isolated
pnpm test:e2e:auth-service:maildev
pnpm build:auth-service
pnpm build:customer-service
pnpm build:partner-service
pnpm lint:partner-service
pnpm typecheck:partner-service
pnpm test:partner-service
pnpm format:partner-service
pnpm dev:customer-portal
pnpm build:customer-portal
pnpm lint:customer-portal
pnpm typecheck:customer-portal
pnpm test:customer-portal
pnpm dev:staff-portal
pnpm build:staff-portal
pnpm lint:staff-portal
pnpm typecheck:staff-portal
pnpm test:staff-portal
pnpm start:auth-service
pnpm start:customer-service
pnpm start:partner-service
pnpm db:auth-service:generate
pnpm db:auth-service:migrate:dev
pnpm db:auth-service:migrate:deploy
pnpm db:customer-service:generate
pnpm db:customer-service:migrate:dev
pnpm db:customer-service:migrate:deploy
pnpm db:partner-service:generate
pnpm db:partner-service:migrate:dev
pnpm db:partner-service:migrate:deploy
pnpm partner:catalog:bootstrap
pnpm outbox:partner-service:dead
pnpm outbox:partner-service:replay -- <eventId>
```

Les commandes racine fournissent les alias ciblés par workspace, par exemple `build:customer-portal`, `build:staff-portal`, `dev:staff-portal`, `lint:staff-portal`, `typecheck:staff-portal` et `test:staff-portal`, ainsi que les commandes d'`auth-service`. Les scripts `build`, `dev`, `lint`, `typecheck` et `test` restent dans le manifest de chaque workspace car Turbo les appelle directement.

Pour `auth-service`, fournir une configuration locale puis démarrer avec `pnpm start:auth-service`. Le générateur ciblé est également exécuté automatiquement par les commandes de démarrage et de base de données. Pour choisir un profil local, générer d'abord le fichier ciblé avec `pnpm env:generate --target auth-service --source-file .env.test`, puis lancer la commande de migration.

Les workflows PlanetHoster et leur configuration sont décrits dans le [README développeur](../README.md#builds-et-déploiements-planethoster). La branche `main` utilise l'environnement GitHub `production`; la branche `test` utilise `test`. Ces environnements ont des secrets de mêmes noms mais des valeurs propres : `KG_PAY_APP_ENV` doit notamment fournir des bases de données distinctes, et les APP_ROOT/racines de portails doivent être séparés. Le workflow ajoute `/test` à la valeur de base de `SERVER_DEPLOY_ROOT` pour isoler clone, releases, dossier temporaire et verrou ; la variable GitHub non secrète `KG_PAY_DEPLOY_TARGET=test` est requise dans l'environnement de test. GitHub reconstruit temporairement `.env` depuis le `KG_PAY_APP_ENV` sélectionné, construit les workspaces et génère un fichier par workspace depuis ce profil; le `.env` source est ensuite supprimé. Les fichiers filtrés d'`auth-service`, `customer-service` et `partner-service` sont transférés séparément vers leurs APP_ROOT privés, jamais dans l'archive GitHub. Les secrets applicatifs sont fournis dans leurs variables propres au service; aucune clé RSA ni fichier de clé distinct n'est créé sur PH. Avant archivage, `argon2` est compilé depuis ses sources et `sharp` est vérifié dans une image AlmaLinux 8.10 AMD64 à GLIBC 2.28 avec Node 22.23.5; aucun compilateur n'est requis sur PH. Les étapes GitHub Actions séparent le transfert vers `incoming/` de l'application de la release sur PH. Les portails sont publiés sous `$SERVER_KGAPPS_ROOT/customer-app/` et `$SERVER_KGAPPS_ROOT/staff-app/` avec des permissions web `755`/`644`; `SERVER_DEPLOY_ROOT/dist/` est supprimé après succès et l'historique demeure dans `local-builds/`. Le clone source reste dans `SERVER_DEPLOY_ROOT/repository/` pour les opérations manuelles et ne reçoit aucun `.env`. À la première initialisation de chaque environnement, le démarrage des services attend les migrations manuelles et le bootstrap du premier super-admin. Les déploiements normaux redémarrent les trois services backend; les migrations restent manuelles et distinctes du déploiement. Suivre la [procédure dédiée](./deployment/planethoster-manual-migrations.md).

En développement/test, `auth-service`, `customer-service` et `partner-service` exposent Swagger UI sur `/docs` et le contrat OpenAPI sur `/docs-json`; ces routes sont désactivées en production. Les collections Postman sont centralisées dans [`collections/`](../collections/) à la racine du dépôt, avec un fichier par service : [auth-service](../collections/auth-service.postman_collection.json), [customer-service](../collections/customer-service.postman_collection.json) et [partner-service](../collections/partner-service.postman_collection.json). Toute nouvelle collection de service suit cette convention.

## 9. Workflow d'un cœur métier

1. **CDC** rédigé à partir du référentiel et du template, avec ses points ouverts.
2. **Validation** par le porteur du projet (les propositions deviennent décisions ou sont amendées).
3. **Découpage** en tâches de développement, chacune rattachée à des identifiants d'exigences.
4. **Code + tests** par incréments, en respectant les invariants de la section 5.
5. **Recette** selon les critères globaux du CDC.
6. **Mise à jour documentaire** : delta du cœur dans le CDC suivant, mise à jour d'ADR-001 (§8), du tableau d'avancement et, si besoin, du référentiel.

## 10. Journal des travaux

Chaque journée de travail est tracée dans `docs/journal/YYYY-MM-DD/`, avec un fichier séparé par CDC ou ADR modifié et `BASE.md` pour les changements transversaux. Chaque entrée précise les fichiers touchés, exigences/sections concernées, validations réellement exécutées, points ouverts et suite attendue. Ne pas créer de journal vide pour les catégories non concernées.

## 11. Définition de « terminé »

Une tâche est terminée lorsque : les critères d'acceptation des exigences visées sont satisfaits et testés ; la CI (build, lint, tests, règles de dépendance) passe ; aucun secret ou donnée sensible n'est exposé ; les contrats (`@kgpay/contracts`) et la documentation sont à jour ; les écarts avec le CDC sont consignés.

## 12. Modèle de prompt pour une tâche de développement

```text
Contexte : projet KG Pay. Lis d'abord README.md, docs/architecture/ADR-001-*.md et
docs/cdc/CDC-<NN>-*.md. Le CDC prévaut sur le référentiel pour ce qui est à construire.

Tâche : implémenter <IDs d'exigences, ex. IAM-F-05 et IAM-F-06> dans <service>.

Contraintes : respecter les invariants (README §5) et les règles de dépendance (ADR-001 §4).
N'invente aucun endpoint, règle ou valeur. Si le CDC est ambigu ou contradictoire,
arrête-toi et pose la question.

Livrables : code, tests couvrant les critères d'acceptation, mise à jour des contrats
partagés si nécessaire, liste des écarts ou questions ouvertes.
```
