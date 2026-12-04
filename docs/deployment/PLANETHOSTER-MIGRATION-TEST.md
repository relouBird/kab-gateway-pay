# Appliquer les migrations de la base de test sur PlanetHoster

## Pourquoi cette opération est nécessaire

Le journal Passenger montre que `auth-service` atteint PostgreSQL, puis échoue avec `P2021` : la table `test.Role` n'existe pas. Le moteur Prisma est maintenant chargé ; l'environnement de test doit recevoir ses migrations. Cette procédure ne concerne que la base de test et ne doit jamais utiliser les chemins ou l'URL de production.

Le changement antérieur du moteur Prisma ne modifie pas le schéma SQL et ne demandait donc pas, à lui seul, de migration. C'est l'erreur `test.Role does not exist` qui confirme que la base test doit recevoir ses migrations. Prisma 7 utilise maintenant l'adapter PostgreSQL et ne nécessite plus de cible native Query Engine pour ce client.

## Version courte

### Lancer le SETUP du AUTH-SERVICE

Après avoir confirmé la sauvegarde de la base test et le dernier déploiement, ouvrir une session SSH et remplacer les deux chemins par ceux de test. Le runtime privé contient déjà le `DATABASE_URL` test; il est chargé par Node sans être affiché dans le terminal.

```bash
source /home/tfrtbadvag/nodevenv/kgpay_deploy/22/bin/activate

DEPLOY_ROOT="/home/tfrtbadvag/kgpay_deploy/test"
AUTH_APP_ROOT="/home/tfrtbadvag/kgservices-test/auth"
AUTH_RUNTIME="$AUTH_APP_ROOT/runtime"
SCHEMA="$AUTH_RUNTIME/prisma/schema.prisma"
SERVICE_ENV="$AUTH_APP_ROOT/.generated/env/auth-service.env"
PRISMA_CONFIG="$AUTH_RUNTIME/prisma.config.ts"

test -f "$SCHEMA" &&
  test -f "$PRISMA_CONFIG" &&
  test -f "$AUTH_RUNTIME/node_modules/@kgpay/runtime/package.json" &&
  test -s "$SERVICE_ENV"

cd "$AUTH_RUNTIME"
export KG_PAY_ENV_FILE="$SERVICE_ENV"
npx --yes prisma@7.8.0 migrate status --config="$PRISMA_CONFIG"
```

Vérifier que le statut désigne bien la base et les migrations de test. Seulement après confirmation de la sauvegarde et de la cible, appliquer les migrations en attente :

```bash
npx --yes prisma@7.8.0 migrate deploy --config="$PRISMA_CONFIG"
npx --yes prisma@7.8.0 migrate status --config="$PRISMA_CONFIG"
unset KG_PAY_ENV_FILE
```

### Lancer le SETUP du CUSTOMER-SERVICE

Le runtime privé contient déjà le `DATABASE_URL` test, il est chargé par Node sans être affiché dans le terminal.

```bash
source /home/tfrtbadvag/nodevenv/kgpay_deploy/22/bin/activate

DEPLOY_ROOT="/home/tfrtbadvag/kgpay_deploy/test"
CUSTOMER_APP_ROOT="/home/tfrtbadvag/kgservices-test/customer"
CUSTOMER_RUNTIME="$CUSTOMER_APP_ROOT/runtime"
SCHEMA="$CUSTOMER_RUNTIME/prisma/schema.prisma"
SERVICE_ENV="$CUSTOMER_APP_ROOT/.generated/env/customer-service.env"
PRISMA_CONFIG="$CUSTOMER_RUNTIME/prisma.config.ts"

test -f "$SCHEMA" &&
  test -f "$PRISMA_CONFIG" &&
  test -f "$CUSTOMER_RUNTIME/node_modules/@kgpay/runtime/package.json" &&
  test -s "$SERVICE_ENV"

cd "$CUSTOMER_RUNTIME"
export KG_PAY_ENV_FILE="$SERVICE_ENV"
npx --yes prisma@7.8.0 migrate status --config="$PRISMA_CONFIG"
```

Vérifier que le statut désigne bien la base et les migrations de test. Seulement après confirmation de la sauvegarde et de la cible, appliquer les migrations en attente :

```bash
npx --yes prisma@7.8.0 migrate deploy --config="$PRISMA_CONFIG"
npx --yes prisma@7.8.0 migrate status --config="$PRISMA_CONFIG"
unset KG_PAY_ENV_FILE
```

### Lancer le SETUP du PARTNER-SERVICE

Après avoir confirmé la sauvegarde de la base test et le dernier déploiement, ouvrir une session SSH et remplacer les deux chemins par ceux de test. Le runtime privé contient déjà le `DATABASE_URL` test; il est chargé par Node sans être affiché dans le terminal.

```bash
source /home/tfrtbadvag/nodevenv/kgpay_deploy/22/bin/activate

DEPLOY_ROOT="/home/tfrtbadvag/kgpay_deploy/test"
PARTNER_APP_ROOT="/home/tfrtbadvag/kgservices-test/partner"
PARTNER_RUNTIME="$PARTNER_APP_ROOT/runtime"
SCHEMA="$PARTNER_RUNTIME/prisma/schema.prisma"
SERVICE_ENV="$PARTNER_APP_ROOT/.generated/env/partner-service.env"
PRISMA_CONFIG="$PARTNER_RUNTIME/prisma.config.ts"

test -f "$SCHEMA" &&
  test -f "$PRISMA_CONFIG" &&
  test -f "$PARTNER_RUNTIME/node_modules/@kgpay/runtime/package.json" &&
  test -s "$SERVICE_ENV"

cd "$PARTNER_RUNTIME"
export KG_PAY_ENV_FILE="$SERVICE_ENV"
npx --yes prisma@7.8.0 migrate status --config="$PRISMA_CONFIG"
```

Vérifier que le statut désigne bien la base et les migrations de test. Seulement après confirmation de la sauvegarde et de la cible, appliquer les migrations en attente :

```bash
npx --yes prisma@7.8.0 migrate deploy --config="$PRISMA_CONFIG"
npx --yes prisma@7.8.0 migrate status --config="$PRISMA_CONFIG"
unset KG_PAY_ENV_FILE
```

# Lancer la creation du super-admin et du premier brouillon customer

```bash
cd "$AUTH_RUNTIME"
node dist/cli/bootstrap-super-admin.js
cd "$CUSTOMER_RUNTIME"
node dist/cli/seed-initial-customer-catalog.js
cd "$PARTNER_RUNTIME"
node dist/cli/seed-initial-partner-catalog.js
```

Cette commande applique seulement les migrations versionnées en attente, sans créer de nouvelle migration ni réinitialiser la base. `npx` télécharge Prisma s'il n'est pas déjà dans le cache du compte PH; le serveur doit donc pouvoir accéder au registre npm. Si la commande échoue, arrêter et transmettre l'erreur non sensible au lieu de la relancer à l'aveugle. Après réussite, redémarrer Passenger pour l'application test.

## Précautions

1. Confirmer que le dernier déploiement de test est complet et contient le client Prisma compilé ainsi que l'adapter PostgreSQL; le client Prisma 7 ne dépend pas d'un moteur Query Engine natif à sélectionner pour PH.
2. Créer une sauvegarde restaurable de la base **de test** avant toute écriture.
3. Utiliser uniquement `SERVER_DEPLOY_ROOT/test`, le runtime de test et l'URL `DATABASE_URL` du secret `KG_PAY_APP_ENV` de l'environnement GitHub `test`.
4. Ne jamais afficher, coller dans une commande, envoyer dans un message ou journaliser `DATABASE_URL`.
5. Si un contrôle indique une autre base, un autre schéma ou une release incohérente, arrêter sans lancer `migrate deploy`.

Les migrations sont exécutées manuellement : le workflow de déploiement ne modifie pas la base de données.

## 1. Choisir et vérifier la release de test

Ouvrir une session SSH privée. Remplacer les chemins entre chevrons par les valeurs de test de PlanetHoster. `DEPLOY_ROOT` doit déjà désigner la racine **test** (avec son sous-dossier `/test`, ajouté par le workflow).

```bash
set -e
source /home/tfrtbadvag/nodevenv/kgpay_deploy/22/bin/activate
node --version

DEPLOY_ROOT="/home/tfrtbadvag/kgpay_deploy/test"
REPOSITORY="$DEPLOY_ROOT/repository"
RELEASE_ID="20261126T124054Z" # Verifier l'id de la derniere release

if [[ ! "$RELEASE_ID" =~ ^[0-9]{8}T[0-9]{6}Z$ ]]; then
  echo "Identifiant de release invalide."
  exit 1
fi

RELEASE_DIR="$DEPLOY_ROOT/local-builds/$RELEASE_ID"
AUTH_RUNTIME="$RELEASE_DIR/services/auth-service"
SCHEMA="$AUTH_RUNTIME/prisma/schema.prisma"
PRISMA_CONFIG="$AUTH_RUNTIME/prisma.config.ts"

test -f "$RELEASE_DIR/manifest.json"
test -f "$SCHEMA"
test -f "$PRISMA_CONFIG"
test -f "$AUTH_RUNTIME/prisma/migrations/migration_lock.toml"
test -f "$AUTH_RUNTIME/node_modules/@kgpay/runtime/package.json"

DEPLOYED_COMMIT="$(node -e 'process.stdout.write(JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).commit)' "$RELEASE_DIR/manifest.json")"
SOURCE_COMMIT="$(git -C "$REPOSITORY" rev-parse HEAD)"
if [ "$SOURCE_COMMIT" != "$DEPLOYED_COMMIT" ]; then
  echo "Le clone source et la release ne correspondent pas. Arrêt."
  exit 1
fi

echo "Release test vérifiée : $RELEASE_ID"
```

Prendre `RELEASE_ID` dans le chemin de la release du journal, au format UTC `YYYYMMDDTHHMMSSZ`. Ne pas choisir une release de production.

## 2. Vérifier la cible de migration

Après avoir vérifié la sauvegarde, utiliser le runtime privé de l'application **test**, qui contient la valeur issue de `DATABASE_URL__AUTH_SERVICE` du `KG_PAY_APP_ENV test`. Ne pas utiliser le runtime de production.

```bash
KG_PAY_ENV_FILE="/home/tfrtbadvag/kgservices-test/auth/.generated/env/auth-service.env"
test -s "$KG_PAY_ENV_FILE"
export KG_PAY_ENV_FILE
cd "$AUTH_RUNTIME"

npx --yes prisma@7.8.0 migrate status --config="$PRISMA_CONFIG"
```

Examiner le résultat. Il doit correspondre à la base de test et aux migrations présentes dans la release vérifiée. Le journal précédent mentionne le schéma PostgreSQL `test` (`test.Role`) ; si la commande indique un autre schéma, ou aucune migration alors que la table reste absente, arrêter et vérifier l'URL et le paramètre `schema` avant toute écriture.

## 3. Appliquer les migrations en attente

Seulement après confirmation de la cible test et de la sauvegarde :

```bash
npx --yes prisma@7.8.0 migrate deploy --config="$PRISMA_CONFIG"

npx --yes prisma@7.8.0 migrate status --config="$PRISMA_CONFIG"

unset KG_PAY_ENV_FILE
```

`migrate deploy` applique les migrations versionnées encore en attente. Ne pas utiliser `migrate dev`, `migrate reset` ou `db push`. En cas d'erreur, arrêter et conserver le message non sensible pour diagnostic ; ne pas relancer à l'aveugle.

## 4. Amorcer et redémarrer l'application test

Si c'est le premier démarrage de cette base et que le premier `GLOBAL_SUPER_ADMIN` n'a pas encore été créé, exécuter la CLI de bootstrap après les migrations, dans une session SSH interactive. Elle chargera le runtime privé de l'application test et demandera le mot de passe sans l'afficher. Suivre la procédure détaillée dans [`docs/deployment/planethoster-manual-migrations.md`](./docs/deployment/planethoster-manual-migrations.md).

Ensuite, redémarrer l'application Node.js CloudLinux **test** avec son APP_ROOT test :

```bash
AUTH_APP_ROOT="/home/tfrtbadvag/kgservices-test/auth"
/usr/sbin/cloudlinux-selector restart \
  --json \
  --interpreter=nodejs \
  --app-root="$AUTH_APP_ROOT"
```

Vérifier ensuite les journaux Passenger. La table `Role` doit maintenant exister et le seeding des rôles intégrés ne doit plus échouer. Si une nouvelle erreur apparaît, la traiter séparément ; ne pas appliquer de migration supplémentaire sans vérifier son statut.

## 5. Migrer `customer-service` en test

Le workflow PlanetHoster déploie `customer-service` en `test` comme en
`production`. Ce document reste consacré à la base **de test** : utiliser
`SERVER_DEPLOY_ROOT/test`, `SERVER_CUSTOMER_SERVICE_APP_ROOT` du GitHub
Environment `test` et le fichier privé
`customer-service/.generated/env/customer-service.env`. La procédure Prisma
commune aux deux environnements, les précautions de sauvegarde et les commandes
de `migrate status`/`migrate deploy` sont dans
[`planethoster-manual-migrations.md`](./planethoster-manual-migrations.md).

L'URL customer du profil test doit viser l'application associée à l'APP_ROOT
de test. Le domaine `kgcustomers.alfyns-group.com` doit être associé à
l'application visée dans DNS/TLS/CloudLinux ; si test et production sont
accessibles simultanément, configurer des origines distinctes. Garder
`CUSTOMER_SYNTHETIC_DOCUMENT_UPLOADS_ENABLED__CUSTOMER_SERVICE=false` dans les
deux profils. Le mode `initialize` diffère le démarrage comme pour
`auth-service`; le déploiement normal redémarre les trois services. Migrer
également la base de test dédiée à `partner-service` avant son premier
démarrage, selon la section « Migrer `partner-service` » de la
[procédure commune](./planethoster-manual-migrations.md). Les migrations
restent manuelles.

Avant le déploiement customer, créer le répertoire documentaire privé de test
hors de l'APP_ROOT customer et des releases. Avec le compte CloudLinux
`tfrtbadvag`, le chemin configuré est
`/home/tfrtbadvag/kgservices-test/customer-files` :

```bash
mkdir -p /home/tfrtbadvag/kgservices-test/customer-files
chmod 700 /home/tfrtbadvag/kgservices-test/customer-files
```

Renseigner exactement ce chemin dans
`CUSTOMER_DOCUMENT_STORAGE_DIR__CUSTOMER_SERVICE` du `KG_PAY_APP_ENV` GitHub
Environment `test`. Le compte de l'application doit pouvoir écrire dans ce
dossier. Ne pas publier ce chemin dans le webroot; le service sert les fichiers
uniquement après contrôle d'accès, sans URL directe. Ce stockage ne vaut pas
autorisation de téléverser des documents réels.
