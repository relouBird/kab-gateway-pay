# KG Pay — Guide développeur

> **État du workspace :** le porteur du projet a déclaré le CDC-01 V1 et sa recette clôturés/testés. Le code backend CDC-02 couvre les parcours client, les catalogues versionnés, la réception et livraison des événements d'identité ainsi que les notifications. Les parcours frontend 2A sont intégrés aux deux portails ; leur livraison en code ne vaut pas recette métier. Le catalogue initial attend l'approbation conformité ; les documents réels restent bloqués par les protections et validations de production.

## Démarrage d'une nouvelle tâche

1. Avant tout travail de code, lire ensuite `AGENTS.md`.
2. Lire [`docs/README.md`](./docs/README.md) pour les sources de vérité, l'état des cœurs et les invariants.
3. Lire [`docs/architecture/ADR-001-monorepo-microservices.md`](./docs/architecture/ADR-001-monorepo-microservices.md).
4. Pour toute tâche frontend, routage ou déploiement, lire aussi [`docs/architecture/ADR-002-applications-frontend-et-routage-mutualise.md`](./docs/architecture/ADR-002-applications-frontend-et-routage-mutualise.md).
5. Lire le référentiel v0.3 et le CDC du cœur concerné. Le backend et le frontend CDC-02 2A sont livrés en code ; la recette métier et les gates de production restent distinctes : [`docs/cdc/CDC-02-cycle-de-vie-client.md`](./docs/cdc/CDC-02-cycle-de-vie-client.md).
6. Ignorer `master/` (références PDF/Word administratives) sauf demande explicite du porteur du projet. Ne pas lire `node_modules`, les secrets `.env` ni les sorties générées.

Le CDC d'un cœur couvre ses exigences frontend **et** backend. Ne pas créer un cahier des charges global distinct pour le frontend.

## État de la base applicative

- `services/auth-service` implémente les parcours backend du CDC-01 : OTP e-mail obligatoire, rôles, sessions, administration, audit, outbox et persistance PostgreSQL/Prisma. Le CDC-01 V1 et sa recette sont déclarés clôturés/testés par le porteur du projet au 29 novembre 2026 ; cette mise à jour documentaire n'a pas relancé les tests. `preferredLocale` et les changements de contact/langue sont transmis par l'outbox avec un relais HTTP signé, retries et rejeu opérateur.
- `services/customer-service` implémente les API backend CDC-02 : base dédiée, réception HMAC/inbox idempotente, profil et cycle de vie client, catalogues versionnés, documents synthétiques, notifications durables, Swagger et outbox. Les événements sortants n'ont pas encore de relais vers des consommateurs non définis ; le catalogue initial attend la conformité et les documents réels sont désactivés tant que leurs protections de production ne sont pas validées.
- `services/partner-service` implémente le module catalogue backend du CDC-03 : base dédiée, brouillons/versionnement, publication à deux identités avec step-up, suspensions d'urgence, historique append-only, outbox, snapshot HMAC et bibliothèque d'images réutilisables. Le cœur 4, les consommateurs de projection, le frontend, le raccordement du volume public en production et la recette sont hors de cet incrément ; G1 reste à traiter.
- `apps/customer-portal` couvre le CDC-01 (inscription, OTP e-mail, connexion, récupération/changement de mot de passe, changement d'e-mail/téléphone avec step-up, sessions) et le parcours « Mon dossier » 2A (profil catalogue, pièces synthétiques, soumission, compléments, historique et nouvelle demande). Il consomme `auth-service` et `customer-service` via des instances Axios distinctes et les schémas Yup de `@kgpay/contracts/transport`. En développement, renseigner `GLOBAL__VITE_CUSTOMER_API_URL` dans `.env` selon `.env.example`.
- `apps/staff-portal` couvre les parcours d'identité du CDC-01 (connexion OTP, invitation, identités/rôles, récupération d'e-mail staff, audit et sessions) et le cœur 2A (liste et examen des dossiers, notes internes, compléments, décisions avec step-up, cycle de vie, versions de catalogue selon permissions). Les permissions dans l'interface ne remplacent jamais le contrôle backend. Il consomme `customer-service` via `GLOBAL__VITE_CUSTOMER_API_URL` ; le lien du courriel d'invitation reste optionnel via `STAFF_PORTAL_URL__AUTH_SERVICE`.
- `nexus-gate-web` est un exemple séparé de frontend avec des pages d'authentification, Yup, Zustand et Axios. Il sert de référence de conventions, pas de backend, de contrat API ou de modèle d'identité à recopier.
- Le CDC-01 exige un OTP par e-mail après le mot de passe, à chaque nouvelle connexion, pour `CUSTOMER` comme pour `STAFF`. La boîte e-mail devient un facteur de sécurité critique ; cette solution est moins indépendante qu'un authenticator.
- Seul l'e-mail est un identifiant vérifié. Le téléphone est conservé comme moyen de contact non vérifié, sans login, OTP SMS ni récupération de compte.
- Les rôles intégrés V1 sont `GLOBAL_SUPER_ADMIN`, `OPERATIONS_ADMIN`, `CONFIGURATION_ADMIN` et `CUSTOMER`. Le super-admin crée les comptes STAFF et les rôles personnalisés à partir d'un catalogue fermé de permissions ; RP-10 reste obligatoire.
- Le routage par chemin et l'hébergement mutualisé doivent être vérifiés avant le déploiement backend.
- Le backend et le frontend du CDC-02 2A sont livrés en code ; la recette métier et les gates de production restent distinctes de l'implémentation. Le catalogue initial attend l'approbation conformité et les documents réels restent interdits jusqu'à validation des protections de production.

## Architecture cible de travail

L'architecture ci-dessous est cadrée par ADR-001/ADR-002 ; les éléments explicitement marqués « proposition » nécessitent validation avant d'être considérés comme décisions.

- Monorepo pnpm/Turborepo initialisé ; les choix d'architecture encore marqués « proposition » restent à valider.
- Frontends responsive en français et en anglais ; espace client et back-office distincts fonctionnellement.
- Services déployables de manière autonome, avec une base isolée par service. Aucun accès croisé à une base.
- `@kgpay/contracts` partage les schémas Yup et types de transport frontend/backend (ADR-002 D3) ; le serveur reste toujours responsable de valider et d'autoriser.
- `@kgpay/runtime` fournit le chargement des environnements générés, les options CORS communes et le transport SMTP réutilisable ; les secrets métier restent configurés par workspace.
- Une fabrique Axios réutilisable doit créer/configurer une instance par service, avec `baseURL` par service et environnement. Pas de secrets dans les variables `VITE_*`.
- Routage par chemin sous un domaine commun préféré si l'hébergeur peut fournir un reverse proxy compatible. API publique d'intégration sur domaine distinct : piste future, hors premier incrément.
- PWA et cache hors ligne ultérieurs ; aucune donnée privée/financière authentifiée ne doit être mise en cache hors ligne.

## Dépendances et installation

Le workspace racine utilise pnpm 10.28.2 et Turborepo. Chaque service et application déclare ses dépendances et scripts de vérification dans son propre manifest.

Commandes de validation disponibles :

```bash
pnpm install
pnpm env:generate
pnpm dev
pnpm run build
pnpm run lint
pnpm run typecheck
pnpm run test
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
pnpm build:runtime
pnpm lint:runtime
pnpm typecheck:runtime
pnpm test:runtime
pnpm dev:customer-portal
pnpm dev:staff-portal
pnpm build:customer-portal
pnpm build:staff-portal
pnpm lint:customer-portal
pnpm lint:staff-portal
pnpm typecheck:customer-portal
pnpm typecheck:staff-portal
pnpm test:customer-portal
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

La configuration racine déclare Node.js `>=22.20.0` et pnpm `10.28.2` ; les versions résolues sont verrouillées dans `pnpm-lock.yaml`. Les commandes locales, migrations et essais Swagger d'`auth-service` sont documentés dans [son README](./services/auth-service/README.md).

En développement/test, Swagger est accessible sur `/docs` et son contrat OpenAPI JSON sur `/docs-json`. Les collections Postman sont centralisées dans [`collections/`](./collections/) à la racine, avec un fichier `<service>.postman_collection.json` par service : [auth-service](./collections/auth-service.postman_collection.json), [customer-service](./collections/customer-service.postman_collection.json) et [partner-service](./collections/partner-service.postman_collection.json). Toute nouvelle collection de service doit suivre cette convention.

Les scripts racine sont les commandes d'entrée pour les opérations courantes ciblées par workspace (`build:auth-service`, `start:auth-service`, `db:auth-service:*`, `test:*:auth-service`). Les scripts `build`, `dev`, `lint`, `typecheck` et `test` restent déclarés dans chaque workspace pour l'orchestration Turbo.

La configuration locale a une seule source éditable à la racine (`.env`, ignoré par Git). `.env.example` est un modèle sans secrets. Les fichiers par workspace sont générés sous `.generated/env/`. Le détail de chaque variable, les commandes PowerShell et la configuration SMTP/CORS sont décrits dans [Configuration locale et variables d'environnement](./docs/CONFIGURATION-ENVIRONNEMENT.md) ; les gates de sécurité connues sont recensées dans [Protections à renforcer par CDC](./docs/SECURITE-RENFORCEMENTS-PAR-CDC.md).

### Styles frontend

La migration des deux portails et de `@kgpay/ui` vers Tailwind est en cours
([ADR-002](./docs/architecture/ADR-002-applications-frontend-et-routage-mutualise.md)).
Les classes sont définies dans les composants ; les couleurs et les thèmes
réutilisent les variables CSS KG Pay. Les styles existants restent en place
pour les parties non migrées, ainsi que pour les formes et fonds graphiques
d'authentification. Tailwind n'active pas son reset global pendant la migration.

## Git, hooks et validation

- Le dépôt Git local est initialisé à la racine. `main` est la branche principale et `dev` la branche d'intégration ; les branches de travail partent de `dev`. La branche `test` est réservée au déploiement de test et ne remplace pas `dev`.
- `origin` est configuré. Créer une branche de travail depuis `dev` ; pousser et ouvrir une PR suivent la demande du porteur du projet.
- Husky exécute avant chaque commit `lint-staged`, puis les scripts racine de lint, typecheck et tests, et enfin `git diff --cached --check`.
- La CI doit compléter les hooks locaux ; un hook ne remplace pas les suites de tests ou la revue.
- Ne pas ajouter des hooks, scripts ou fichiers de configuration qui prétendent valider sans lancer de vérification effective.

## Versionnement

La version racine de `package.json` est la version commune du monorepo KG Pay ; les versions de workspace ne sont pas modifiées par ce mécanisme. Le workflow `Bump monorepo version` propose une PR de bump après un push sur `dev` (patch) ou `main` (minor). Un lancement manuel depuis `main`, avec confirmation, propose un major bump. Les merges de PR de version seule ne déclenchent pas un nouveau bump.

Le script `node scripts/bump-version.cjs <patch|minor|major>` modifie uniquement le champ `version` du `package.json` racine. Le workflow exécute ses tests ciblés avant de proposer la PR. Le workflow de dépôt effectue un build, mais il n'existe pas encore de CI générale lint/typecheck/tests ; ces validations ciblées ne remplacent pas une CI complète.

## Builds et déploiements PlanetHoster

La production part uniquement de `main`; l'environnement de test part uniquement de la branche `test`. Les entrées GitHub Actions sont :

- [First KG Pay deployment](./.github/workflows/first-deployment.yml), à lancer manuellement une seule fois sur `main`. Elle clone le dépôt sur PH puis installe la première release sans démarrer les services backend; après les migrations manuelles et l'amorçage du premier super-admin, l'opérateur démarre les applications. Elle refuse de remplacer un dépôt, un `dist/` ou un historique déjà présent.
- [Deploy main to PlanetHoster](./.github/workflows/build-artifacts.yml), déclenchée automatiquement sur chaque push à `main`; elle peut aussi être lancée manuellement en choisissant `production` ou `test`. La branche doit correspondre à l'environnement choisi.
- [Deploy test to PlanetHoster](./.github/workflows/deploy-test.yml), déclenchée sur chaque push à `test` ou manuellement. Pour son premier lancement, choisir `initialize`; les suivants utilisent `deploy`.

Ces entrées appellent le workflow réutilisable [Build and deploy KG Pay to PlanetHoster](./.github/workflows/deploy-planet-host.yml), qui sélectionne l'environnement GitHub `production` ou `test` et partage les mêmes étapes de build. La publication est séparée en deux étapes GitHub Actions : **Upload release to PlanetHoster** transfère l'archive et les fichiers runtime vers `incoming/`; **Apply release on PlanetHoster** installe la release, publie les portails et redémarre `auth-service`, `customer-service` et `partner-service`.

GitHub construit avec pnpm sur le runner, puis envoie une archive contenant les builds statiques des portails, les packages compilés, les migrations Prisma et un paquet runtime autonome pour chacun des trois services backend. Chaque paquet, produit par `pnpm deploy --prod --legacy`, contient ses dépendances de production et les packages partagés requis. Prisma 7 génère un client `prisma-client` compilé sous `dist/generated/prisma`; l'adapter PostgreSQL utilise `pg`, sans moteur natif Query Engine Prisma à sélectionner ou empaqueter. Le workflow vérifie les clients et adapters compilés. Avant archivage, le binaire `argon2` est compilé depuis les sources dans une image AlmaLinux 8.10 AMD64 (GLIBC 2.28) avec Node 22.23.5, comme sur PH; `sharp`, requis par les images catalogue de `partner-service`, y est également chargé et exercé par un test. PlanetHoster n'a pas besoin de pnpm ni d'exécuter `npm ci` pour ce déploiement. Seuls les paquets runtime backend contiennent leurs `node_modules`; les portails Vite restent des fichiers statiques.

Sur PH, le workflow garde le clone dans `repository/` et les cinq releases datées les plus récentes dans `local-builds/<YYYYMMDDTHHMMSSZ>/`. Après copie des builds web vers `$SERVER_KGAPPS_ROOT/customer-app` et `$SERVER_KGAPPS_ROOT/staff-app`, puis promotion du runtime, le dossier temporaire `SERVER_DEPLOY_ROOT/dist/` est supprimé après succès. En cas d'échec, il reste disponible pour diagnostiquer la release partiellement préparée. `local-builds/` reste l'historique et conserve les artefacts versionnés. Le workflow règle les permissions des dossiers statiques à `755` et des fichiers à `644` pour qu'Apache puisse les lire. Les portails ne nécessitent pas de redémarrage. `auth-service` est redémarré via `cloudlinux-selector` avec son environnement Node dédié.

### Environnement de test

Créer les environnements GitHub `production` et `test` et y configurer les secrets avec les mêmes noms ; les valeurs sont résolues dans l'environnement choisi par le workflow, sans suffixe `_TEST`. Le secret `KG_PAY_APP_ENV` de `test` doit pointer vers une **base de données distincte**, avec ses propres identifiants, secrets runtime et variables `VITE_*` visant l'API/les URLs de test. Il ne faut ni réutiliser l'URL de production ni modifier le schéma `public` de production pour le test.

Les racines d'application doivent aussi être propres à chaque environnement : les secrets `SERVER_AUTH_SERVICE_APP_ROOT`, `SERVER_AUTH_SERVICE_NODE_ENV_ACTIVATE`, `SERVER_CUSTOMER_SERVICE_APP_ROOT`, `SERVER_CUSTOMER_SERVICE_NODE_ENV_ACTIVATE`, `SERVER_PARTNER_SERVICE_APP_ROOT`, `SERVER_PARTNER_SERVICE_NODE_ENV_ACTIVATE` et `SERVER_KGAPPS_ROOT` pointent vers les cibles de test dans l'environnement `test`. `SERVER_DEPLOY_ROOT` garde sa valeur de base ; le workflow ajoute automatiquement `/test` pour le déploiement de test. Cela isole le clone Git, `incoming/`, les releases, le `dist/` temporaire et le verrou sans changer le nom ni la valeur de base du secret. Les secrets SSH et `SERVER_NODE_ENV_ACTIVATE` peuvent garder la même valeur si l'hébergement le permet.

Dans l'environnement GitHub `test`, ajouter aussi la variable non secrète `KG_PAY_DEPLOY_TARGET=test`. Le workflow échoue si cette confirmation manque, si bien qu'un environnement test non configuré ne peut pas commencer le déploiement.

Le déploiement ne lance toujours pas les migrations : appliquer manuellement celles de la base ciblée selon [la procédure Prisma](./docs/deployment/planethoster-manual-migrations.md), en vérifiant le commit de la release du bon environnement.

### Où vont les fichiers d'environnement ?

**Build sur GitHub Actions :** le secret d'environnement `KG_PAY_APP_ENV` contient le profil applicatif complet de l'environnement sélectionné (par exemple `.env.prod` en production et un profil de test distinct en test). Pour le définir depuis PowerShell, utiliser `Get-Content -Raw .env.prod | gh secret set KG_PAY_APP_ENV --env production`, puis configurer séparément la valeur dans l'environnement GitHub `test`. Le workflow recrée temporairement `.env` à la racine du runner à partir du secret, puis les tâches génèrent `.generated/env/<workspace>.env`, un fichier par workspace. Les clés de services gardent leur suffixe, par exemple `__AUTH_SERVICE` ; les variables frontend communes utilisent `GLOBAL__VITE_*`. Elles ne sont pas mélangées aux paramètres de serveur `SERVER_*`. Migrer les anciennes clés frontend dans chaque profil avant déploiement, selon le guide de configuration. Le workflow retire `.env` et `.generated/env/` à la fin de l'étape.

Chaque fichier généré contient toutes les valeurs déclarées pour son workspace, y compris les secrets nécessaires au service; ces fichiers restent dans `.generated/env/` et ne sont jamais ajoutés à `dist`, aux bundles Vite ni à l'archive de release. Seules les valeurs `VITE_*` sont publiques et intégrées aux bundles web. Le `.env` complet est momentanément présent sur le runner pendant `pnpm run build`; le workflow de production et le secret doivent donc rester protégés. `.env.example` reste le modèle local sans secrets; le build de production n'utilise pas ses valeurs par défaut.

Prisma Config charge le même fichier d'environnement que `auth-service`; `prisma generate` n'établit pas de connexion à la base. L'URL réelle n'est donc pas remplacée par une URL synthétique. Les secrets tels que `DATABASE_URL`, les clés JWT/HMAC et les credentials SMTP ne sont pas intégrés aux binaires ni aux fichiers de build.

**Configuration d'`auth-service` sur PlanetHoster :** le workflow génère sur GitHub les fichiers d'environnement depuis le `KG_PAY_APP_ENV` de l'environnement sélectionné, en validant `DATABASE_URL__AUTH_SERVICE` et `JWT_SIGNING_SECRET__AUTH_SERVICE`. Chaque environnement doit avoir sa propre configuration de base de données et ses propres secrets. Le secret HS256 est une chaîne base64url aléatoire d'au moins 64 caractères générée une fois (par exemple `node -p "require('node:crypto').randomBytes(64).toString('base64url')"`), conservée dans le profil correspondant; aucun fichier de clé RSA, `JWT_KEY_ID` ou provisionnement spécial sur PH n'est nécessaire. Le workflow transfère séparément de l'archive le fichier `.generated/env/auth-service.env` vers `"$SERVER_AUTH_SERVICE_APP_ROOT/.generated/env/auth-service.env"` avec des permissions privées; aucun `.env` source ni secret n'est inclus dans l'archive GitHub. Le service retrouve ce chemin dans le runtime empaqueté. Pour Prisma sur PH, utiliser le `prisma.config.ts` du runtime de la release, qui contient `@kgpay/runtime`; le clone source ne contient pas les dépendances du workspace et ne peut pas charger cette config. `KG_PAY_ENV_FILE` pointe vers le fichier privé depuis le runtime. Les clés `OTP_HASH_KEY` et `IP_HASH_KEY`, lorsqu'elles sont utilisées, restent distinctes du secret JWT.

Avant le prochain déploiement, remplacer dans `.env.prod` les anciennes variables `JWT_PRIVATE_KEY_FILE__AUTH_SERVICE`, `JWT_KEY_ID__AUTH_SERVICE` et `AUTH_SIGNING_PUBLIC_KEYS_JSON__AUTH_SERVICE` par `JWT_SIGNING_SECRET__AUTH_SERVICE`, supprimer aussi l'ancienne variable `RUNTIME_ENV_FILE__AUTH_SERVICE`, puis actualiser le secret GitHub `KG_PAY_APP_ENV` des environnements `production` et `test`. Les JWT RS256 déjà émis ne seront pas acceptés après ce changement; les clients devront renouveler leur access token avec leur refresh token (et refaire un step-up si une preuve RS256 est encore en cours de validité).

Le workflow valide puis transfère séparément le fichier d'environnement généré; il contient les secrets nécessaires au service et reste dans l'APP_ROOT privé, jamais dans l'archive de release. Le clone source sous `SERVER_DEPLOY_ROOT/repository/` sert à vérifier le commit livré. Les migrations Prisma manuelles utilisent le runtime empaqueté dans `local-builds/<release>/services/auth-service` (ou le runtime promu sous l'APP_ROOT), où les dépendances de `@kgpay/runtime` sont installées. `auth-service` et Prisma Config utilisent le même loader. `SERVER_AUTH_SERVICE_NODE_ENV_ACTIVATE` active l'environnement Node pour la commande de redémarrage; ce n'est pas le fichier de configuration applicatif.

Dans chacun des environnements GitHub `production` et `test`, configurer le secret applicatif `KG_PAY_APP_ENV` avec le contenu du profil correspondant. `gh secret set -f .env.prod` crée des secrets séparés par variable et ne fournit pas le fichier que le workflow reconstruit; utiliser la commande avec l'entrée standard pour le secret fichier. Les anciens secrets individuels créés au niveau dépôt ne sont pas utilisés par le workflow et peuvent être supprimés après vérification.

Configurer également, dans chacun des deux environnements, les secrets de déploiement portant ces mêmes noms :

- `SERVER_DEPLOY_ROOT` (chemin absolu privé, hors de toute racine web publique) ;
- `SERVER_NODE_ENV_ACTIVATE` (environnement Node qui exécute l'outil de release sur PH) ;
- `SERVER_AUTH_SERVICE_NODE_ENV_ACTIVATE` (environnement Node propre à `auth-service`, distinct du précédent) ;
- `SERVER_AUTH_SERVICE_APP_ROOT` (racine CloudLinux privée d'`auth-service`, distincte et non imbriquée dans `SERVER_DEPLOY_ROOT`) ;
- `SERVER_KGAPPS_ROOT` (racine destinée aux fichiers web des portails ; le workflow y publie `customer-app/` et `staff-app/`, et exige qu'elle soit distincte des racines privées de release et d'`auth-service`, y compris après résolution des liens symboliques).

- `SERVER_CUSTOMER_SERVICE_NODE_ENV_ACTIVATE` (environnement Node propre à `customer-service`, distinct des environnements Node de release et d'`auth-service`) ;
- `SERVER_CUSTOMER_SERVICE_APP_ROOT` (racine CloudLinux privée de `customer-service`, distincte et non imbriquée dans les autres racines).
- `SERVER_PARTNER_SERVICE_NODE_ENV_ACTIVATE` (environnement Node propre à `partner-service`, distinct des environnements Node de release, d'`auth-service` et de `customer-service`) ;
- `SERVER_PARTNER_SERVICE_APP_ROOT` (racine CloudLinux privée de `partner-service`, distincte et non imbriquée dans les autres racines).

Ces mêmes noms doivent être configurés séparément dans les environnements GitHub `test` et `production`, avec des chemins CloudLinux propres à chaque environnement.

Configurer aussi les secrets SSH `SERVER_HOST`, `SERVER_USER` et `SERVER_SSH_KEY`. `SERVER_SSH_PORT` est facultatif (défaut `5022`). Le workflow n'exige pas `SERVER_SSH_KNOWN_HOSTS` et désactive la vérification de la clé d'hôte (`StrictHostKeyChecking=no`, `UserKnownHostsFile=/dev/null`) ; il se connecte avec la clé privée fournie, mais ne confirme pas l'identité du serveur. Cela expose la connexion à un risque d'interception ou d'usurpation d'hôte. Les paramètres `SERVER_*` sont des secrets de l'environnement choisi, distincts du profil applicatif, et ne sont jamais écrits dans le `.env` applicatif. Les chemins doivent être des chemins Linux absolus littéraux sans espace ni `..` (ne pas saisir `$HOME`); le workflow indique le nom du paramètre invalide sans afficher sa valeur et rapporte le numéro de ligne pour une erreur de commande distante. La racine effective de test est `$SERVER_DEPLOY_ROOT/test`; ne pas la publier directement comme racine web : un `index.html` seul ne protège pas les archives ni les dépendances du service. Supprimer les anciennes copies dépôt des secrets `KG_PAY_APP_ENV` et des racines `SERVER_*` afin qu'elles ne puissent pas servir de repli si un secret d'environnement manque. L'hôte doit pouvoir cloner le dépôt GitHub par HTTPS ou disposer d'une clé de lecture configurée localement.

Les applications Node CloudLinux doivent être créées avant le premier déploiement de chaque environnement, hors d'une racine web, avec `runtime/dist/main.js` comme startup file. Le workflow publie les paquets et fichiers d'environnement privés des trois services dans leurs APP_ROOT respectifs, en `test` comme en `production`. Configurer également un volume média persistant par environnement via `PARTNER_MEDIA_STORAGE_DIR__PARTNER_SERVICE`, hors de la release; les images sont servies par la route `/media/{uuid}` de `partner-service`, et non directement depuis le dossier disque. DNS, TLS, application CloudLinux et routage public de cette API/média restent à configurer et valider sur PH. Les URLs API et relais se règlent dans le `KG_PAY_APP_ENV` propre à chaque environnement, pas dans les chemins `SERVER_*`. Si test et production sont exposés simultanément, ils doivent avoir des origines DNS distinctes. Le clone source reste dans `SERVER_DEPLOY_ROOT/repository/` pour vérifier la révision livrée; il ne contient aucun `.env` ni les dépendances nécessaires pour charger la Prisma Config. Les migrations s'exécutent depuis le runtime d'une release conservée sous `local-builds/` ou depuis le runtime promu dans l'APP_ROOT. Le workflow ne migre pas les bases de données. Les procédures manuelles, avec vérification de la révision retenue dans `local-builds/`, saisie masquée de `DATABASE_URL`, amorçage initial de `GLOBAL_SUPER_ADMIN` et démarrage CloudLinux, sont décrites dans [Migrations Prisma manuelles sur PlanetHoster](./docs/deployment/planethoster-manual-migrations.md) et [Migrations de la base de test](./docs/deployment/PLANETHOSTER-MIGRATION-TEST.md).

Les chemins réels, la compatibilité des dépendances natives avec le Linux de PH, la connexion des applications Node et le routage des portails vers leurs répertoires `dist` restent à valider sur l'hébergement. Le workflow prend en charge les deux environnements ; lancer un déploiement de production seulement après validation de la configuration et de la recette correspondantes.

## Documentation et journal de travail

- Les référentiels métier vivent dans `docs/`, les décisions d'architecture dans `docs/architecture/`, les cahiers des charges par cœur dans `docs/cdc/`.
- Toute évolution doit respecter le statut des éléments : `[RÉFÉRENTIEL]`, `[DÉCISION]`, `[PROPOSITION]`, `[POINT OUVERT]`.
- Tracer chaque journée de travail dans `docs/journal/YYYY-MM-DD/`, avec des fichiers distincts par CDC et ADR modifiés ; utiliser `BASE.md` pour les changements transversaux.
- Chaque entrée indique les changements/fichiers, exigences concernées, vérifications réellement effectuées, questions ouvertes et suite.

## Séquence de création recommandée

1. Le socle Git/workspace et les portails existent ; préserver les validations déjà clôturées du CDC-01.
2. Créer `customer-service`, sa base isolée et ses contrats/permissions, puis réaliser le transport d'événements idempotent et le synchronisme identité/langue.
3. Implémenter les catalogues versionnés, dossiers, documents de développement, workflow, autorisations, notifications et tests ciblés du CDC-02 2A.
4. Approuver le catalogue initial avec la conformité et exécuter la recette RECETTE-02 ; garder les décisions non validées hors du seed actif.
5. Maintenir à la racine les collections Postman des services avec leurs contrats API pour les consommateurs frontend.
6. Étudier PlanetHoster, choisir le stockage documentaire de production et valider antivirus, chiffrement, sauvegardes, rétention et limites d'hébergement avant tout document réel ou déploiement métier.

Les points ouverts bloquent les fonctionnalités qui en dépendent, mais pas le socle extensible. Aucun parcours authentifié ne sera implémenté sans MFA vérifié.
