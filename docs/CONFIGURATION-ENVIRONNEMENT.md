# Configuration locale et variables d'environnement

## Principe

Il n'y a qu'une source locale à modifier : le fichier `.env` à la racine du
dépôt, ignoré par Git. `.env.example` est un modèle sans secrets. Les fichiers
`.generated/env/<workspace>.env` sont des sorties filtrées par schéma : ne les
éditez pas, ils sont recréés par les commandes du workspace.

Les services backend utilisent `@kgpay/runtime` pour charger leur fichier
généré, configurer CORS et envoyer les e-mails via le même adaptateur SMTP. Il
n'y a pas un serveur SMTP KG Pay par service : chaque processus de service
instancie le transport partagé du package et utilise le même fournisseur SMTP.

Dans `.env`, les variables partagées ont le préfixe `GLOBAL__` et les variables
propres à un workspace le suffixe `__<WORKSPACE>`. Le générateur retire ces
marqueurs dans le fichier cible. Les noms d'anciennes configurations comme
`AUTH_CORS_ORIGINS__AUTH_SERVICE`, `CORS_ORIGINS__CUSTOMER_SERVICE` ou
`SMTP_HOST__AUTH_SERVICE` ne sont plus valides : supprimez-les du `.env`.

## Mise en place sous Windows / PowerShell

Depuis la racine du dépôt :

```powershell
Copy-Item .env.example .env
```

Renseignez les URLs des deux bases distinctes, les clés obligatoires et les
paramètres globaux ci-dessous. Les mots de passe contenant des caractères
spéciaux doivent être encodés pour une URL PostgreSQL.

Générez chaque secret directement dans votre terminal local, et copiez chaque
résultat dans une variable dédiée. Ces commandes n'écrivent aucun fichier :

```powershell
# Secret HS256 de 64 octets : même valeur pour auth-service et customer-service.
node -p "require('node:crypto').randomBytes(64).toString('base64url')"

# Clés indépendantes de 32 octets : HMAC auth→customer, PII et HMAC catalogue partenaire.
node -p "require('node:crypto').randomBytes(32).toString('base64url')"

# Clé de hachage OTP et clé de hachage IP d'auth-service, distinctes entre elles.
node -p "require('node:crypto').randomBytes(32).toString('hex')"
```

Une valeur aléatoire nouvelle est nécessaire pour chaque clé, sauf les deux
variables `JWT_SIGNING_SECRET` qui doivent volontairement partager le secret
HS256 entre le producteur et le vérificateur de jetons. Ne copiez aucune valeur
réelle dans `.env.example`, une collection Postman, un commit ou un message.

Générez toute la configuration après avoir renseigné les champs obligatoires :

```powershell
pnpm env:generate
```

Cette commande valide les schémas et produit un fichier par workspace. Pour ne
préparer qu'un service pendant sa configuration :

```powershell
pnpm env:generate --target auth-service
pnpm env:generate --target customer-service
```

Un échec de génération signifie que le `.env` source contient une valeur requise
manquante ou invalide ; corrigez la variable indiquée dans `.env`, puis
relancez la commande. `pnpm start:auth-service` et
`pnpm start:customer-service` régénèrent automatiquement le fichier ciblé. Le
chargeur du package partagé retrouve aussi le fichier à partir des répertoires
parents du service. `KG_PAY_ENV_FILE` permet de sélectionner explicitement un
fichier privé préexistant.

Pour les déploiements, mettez aussi à jour les profils stockés dans le secret
GitHub `KG_PAY_APP_ENV` des environnements `production` et `test` : remplacez les
anciennes clés CORS/SMTP suffixées par `GLOBAL__CORS_ORIGINS` et
`GLOBAL__SMTP_*`. Le générateur n'effectue pas de migration silencieuse et
refusera les anciennes clés inconnues ou les nouvelles valeurs globales
requises manquantes.

## Variables communes

Les clés ci-dessous sont définies une seule fois dans `.env` et propagées aux
services qui les déclarent dans leur schéma.

| Variable source | Rôle et valeur locale |
| --- | --- |
| `GLOBAL__NODE_ENV` | Mode `development`, `test` ou `production`. |
| `GLOBAL__LOG_LEVEL` | Niveau de journalisation `debug`, `info`, `warn` ou `error`. |
| `GLOBAL__AUTH_ISSUER` | Émetteur commun des JWT, normalement l'URL d'`auth-service`. |
| `GLOBAL__AUTH_AUDIENCE` | Audience commune attendue par les services qui vérifient les JWT. |
| `GLOBAL__CORS_ORIGINS` | Liste exacte d'origines navigateur, séparées par des virgules, sans chemin. Pour les deux portails locaux : `http://localhost:5173,http://localhost:5174`. En production, seules les origines HTTPS sont acceptées. Vide signifie CORS désactivé. |
| `GLOBAL__SMTP_HOST` | Hôte du relais SMTP. En local avec Maildev : `127.0.0.1`. |
| `GLOBAL__SMTP_PORT` | Port du relais : Maildev local écoute par défaut sur `1025`. |
| `GLOBAL__SMTP_FROM` | Adresse expéditrice, par exemple `no-reply@kgpay.local` en local. |
| `GLOBAL__SMTP_SECURE` | `true` pour TLS implicite, généralement port `465`. |
| `GLOBAL__SMTP_REQUIRE_TLS` | `true` pour exiger STARTTLS, généralement port `587`. En production, au moins une des deux protections TLS doit être activée. |
| `GLOBAL__SMTP_USER` / `GLOBAL__SMTP_PASSWORD` | Identifiants facultatifs du fournisseur ; à renseigner ensemble si requis. |

CORS est appliqué uniformément par le package, avec les en-têtes nécessaires aux
portails KG Pay. L'authentification conserve `credentials: true` pour ses
cookies ; `customer-service` n'utilise pas de cookies et garde
`credentials: false`. CORS est une règle de navigateur, pas une autorisation :
chaque API vérifie toujours les jetons, permissions et règles métier. Les
en-têtes HMAC ainsi que les en-têtes d'identification/secret des appels internes
ne sont pas autorisés par CORS.

## Variables d'`auth-service`

| Variable source | Rôle |
| --- | --- |
| `DATABASE_URL__AUTH_SERVICE` | Connexion PostgreSQL à la base dédiée `kgpay_auth`. |
| `PORT__AUTH_SERVICE` | Port HTTP local, `3000` dans le modèle. |
| `AUTH_COOKIE_SECURE__AUTH_SERVICE` | Active l'attribut navigateur `Secure` des cookies ; doit être `true` en production. |
| `AUTH_COOKIE_SAME_SITE__AUTH_SERVICE` | Politique cookie `strict`, `lax` ou `none`. `none` exige des cookies sécurisés. |
| `STAFF_PORTAL_URL__AUTH_SERVICE` | Facultative ; URL du portail STAFF utilisée pour construire le lien d'invitation. |
| `EMAIL_LOGO_URL__AUTH_SERVICE` | Facultative ; URL publique de l'image PNG chargée par le client e-mail. En production, utiliser HTTPS. Elle n'est pas jointe au message ; valeur locale : `http://localhost:5173/brand/kgpay-logotype-clair.png`. |
| `JWT_SIGNING_SECRET__AUTH_SERVICE` | Clé HS256 de 64 octets encodée en base64url. Doit être identique à la clé de vérification de `customer-service`. |
| `JWT_SIGNING_PREVIOUS_SECRETS_JSON__AUTH_SERVICE` | Tableau JSON des anciennes clés pendant une rotation ; normalement vide. |
| `OTP_HASH_KEY__AUTH_SERVICE` | Clé indépendante utilisée pour hacher les OTP ; au moins 32 octets. |
| `IP_HASH_KEY__AUTH_SERVICE` | Clé distincte pour les empreintes d'adresses IP ; requise en production. |
| `AUTH_SERVICE_CLIENTS_JSON__AUTH_SERVICE` | Configuration des clients de service autorisés. Laissez vide tant qu'aucun client n'est déclaré par la configuration prévue. |
| `CUSTOMER_SERVICE_EVENTS_URL__AUTH_SERVICE` | URL `/internal/events` du consommateur ; optionnelle tant que le relais n'est pas activé. |
| `CUSTOMER_SERVICE_EVENT_HMAC_SECRET__AUTH_SERVICE` | Clé HMAC de 32 octets associée à l'URL ; doit correspondre à `EVENT_HMAC_SECRET__CUSTOMER_SERVICE`. |

Les paramètres numériques `OTP_*`, `AUTH_ACCESS_TTL_SECONDS`,
`*_REFRESH_*`, `*_SESSION_LIMIT`, `LOGIN_*`, `PASSWORD_MIN_LENGTH`,
`INVITATION_TTL_SECONDS`, `STEP_UP_TTL_SECONDS` et `STAFF_INACTIVITY_DAYS`
définissent respectivement les limites OTP, la durée de vie des sessions et
jetons, les seuils de tentative, la longueur minimale du mot de passe et les
durées d'invitation/step-up/inactivité. Les valeurs de `.env.example` sont des
valeurs de configuration proposées ; elles ne doivent pas être présentées comme
une validation métier ou sécurité finale du CDC-01.

## Variables de `customer-service`

| Variable source | Rôle |
| --- | --- |
| `DATABASE_URL__CUSTOMER_SERVICE` | Connexion à une base PostgreSQL distincte `kgpay_customer` ; ne réutilisez pas celle d'`auth-service`. |
| `PORT__CUSTOMER_SERVICE` | Port HTTP local, `3001` dans le modèle. |
| `JWT_SIGNING_SECRET__CUSTOMER_SERVICE` | Même clé HS256 que celle d'`auth-service`, pour vérifier ses jetons. |
| `JWT_SIGNING_PREVIOUS_SECRETS_JSON__CUSTOMER_SERVICE` | Anciennes clés de vérification lors d'une rotation, sous forme de tableau JSON. |
| `EVENT_HMAC_SECRET__CUSTOMER_SERVICE` | Clé de réception HMAC d'événements ; doit correspondre à la clé du producteur dans `CUSTOMER_SERVICE_EVENT_HMAC_SECRET__AUTH_SERVICE`. |
| `EVENT_SIGNATURE_TOLERANCE_SECONDS__CUSTOMER_SERVICE` | Écart maximal de l'horodatage signé ; `300` secondes correspondent à cinq minutes. |
| `PARTNER_CATALOG_HMAC_SECRET__CUSTOMER_SERVICE` | Facultative pour 2A ; pour le 2B, clé HMAC de 32 octets identique à `EVENT_HMAC_SECRET__PARTNER_SERVICE`, distincte des clés auth/PII. |
| `PARTNER_CATALOG_SNAPSHOT_URL__CUSTOMER_SERVICE` | Facultative pour 2A ; URL interne finissant par `/internal/catalog/snapshot`, HTTPS en production. À configurer en même temps que la clé du catalogue. |
| `CUSTOMER_PII_ENCRYPTION_KEY__CUSTOMER_SERVICE` | Clé AES-256-GCM de 32 octets pour chiffrer les coordonnées sensibles. |
| `CUSTOMER_PII_HASH_KEY__CUSTOMER_SERVICE` | Clé HMAC indépendante de 32 octets pour les recherches exactes. Elle doit différer de la clé de chiffrement et de celle des événements. |
| `CUSTOMER_MAX_REAPPLICATIONS__CUSTOMER_SERVICE` | Limite de réapplications configurée par le service ; valeur du modèle à confirmer selon les règles CDC applicables. |
| `CUSTOMER_DOCUMENT_STORAGE_DIR__CUSTOMER_SERVICE` | Chemin absolu vers le répertoire privé persistant des documents, hors APP_ROOT/webroot. Il doit être propre à chaque environnement; les documents réels restent bloqués tant que leurs protections de production ne sont pas validées. |
| `CUSTOMER_SYNTHETIC_DOCUMENT_UPLOADS_ENABLED__CUSTOMER_SERVICE` | Laisser `false` dans les profils PlanetHoster `test` et `production`. Les documents réels restent bloqués indépendamment de ce réglage tant que leurs protections ne sont pas validées. |

`CUSTOMER_DOCUMENT_STORAGE_DIR__CUSTOMER_SERVICE` est un chemin disque local,
pas une URL. En local, `.env.example` propose
`C:\KGPay\data\customer-documents`. Sur PlanetHoster, créer un dossier privé
persistant distinct pour chaque environnement, hors de l'APP_ROOT et des
releases. Pour le serveur de test documenté, le chemin recommandé est
`/home/tfrtbadvag/kgservices-test/customer-files`; le créer et vérifier les
permissions avec le compte CloudLinux avant de renseigner la même valeur dans
`KG_PAY_APP_ENV` de l'environnement GitHub `test`. Utiliser un chemin analogue
mais distinct pour la production. Le service refuse les chemins relatifs,
racines système, chemins sous son APP_ROOT et emplacements web; il crée le
dossier avec le mode `0700` et les nouveaux fichiers avec le mode `0600`.
L'API sert les documents uniquement après autorisation, jamais par URL publique.
Cette configuration de stockage ne lève pas les gates de production : les
documents réels restent désactivés et les téléversements synthétiques doivent
rester à `false` sur PlanetHoster.

## Variables de `partner-service`

`PARTNER_MEDIA_STORAGE_DIR__PARTNER_SERVICE` doit être un chemin absolu vers un
volume persistant accessible en écriture par le service, et situé hors du
répertoire de release. Exemples de syntaxe (à remplacer par un chemin réellement
créé et autorisé sur l'hôte) :

```text
Windows : C:\KGPay\data\partner-media
Linux   : /home/kgpay/data/partner-media
```

Le service crée le répertoire si nécessaire et refuse un chemin situé dans sa
release. Ce chemin disque n'est pas l'URL publique : les fichiers sont servis
par `GET /media/{uuid}` à l'origine HTTP de `partner-service`. Le DNS, le
reverse proxy éventuel, la persistance du volume et les permissions sur
l'hébergement de production restent à configurer et à vérifier séparément.

## Variables des portails

Les valeurs frontend sont définies une seule fois dans chaque profil :

| Variable source | Usage |
| --- | --- |
| `GLOBAL__VITE_AUTH_API_URL` | URL navigateur d'`auth-service` pour les deux portails. |
| `GLOBAL__VITE_CUSTOMER_API_URL` | URL navigateur de `customer-service` pour les deux portails. |
| `GLOBAL__VITE_PARTNER_API_URL` | URL navigateur de `partner-service`, déclarée uniquement par le portail personnel. |
| `GLOBAL__VITE_PASSWORD_MIN_LENGTH` | Longueur minimale affichée dans les formulaires. |
| `GLOBAL__VITE_OTP_RESEND_COOLDOWN_SECONDS` | Délai de renvoi affiché dans les formulaires. |

Le générateur ne transmet à chaque portail que les variables déclarées dans son
schéma. Les deux paramètres de formulaire doivent être alignés sur
`PASSWORD_MIN_LENGTH__AUTH_SERVICE` et `OTP_RESEND_COOLDOWN_SECONDS__AUTH_SERVICE` ;
le backend reste l'autorité. Toute variable `VITE_*` est publique après
compilation : aucun secret ni jeton ne doit y être placé. Les origines des deux
portails doivent aussi être présentes dans `GLOBAL__CORS_ORIGINS`.

**Migration obligatoire :** dans chaque profil local et dans `KG_PAY_APP_ENV`
des environnements GitHub `test` et `production`, remplacer les anciennes
clés `VITE_*__CUSTOMER_PORTAL` et `VITE_*__STAFF_PORTAL` par les clés
`GLOBAL__VITE_*` correspondantes, une seule fois chacune. Si les anciennes
valeurs diffèrent entre portails, choisir explicitement une valeur commune
adaptée à l'environnement avant de migrer. Supprimer les anciennes clés : le
générateur les rejette comme inconnues, même pour une génération ciblée. Ne
pas écraser les autres secrets ou paramètres des profils.

## Déploiement PlanetHoster de `customer-service`

Le workflow déploie `customer-service` comme `auth-service` dans les
environnements GitHub `test` et `production`. Chacun reçoit son propre
`KG_PAY_APP_ENV`, ses deux chemins CloudLinux et sa base dédiée. Le service
reste en mode serveur `production` et les uploads synthétiques doivent rester
explicitement à `false` dans les deux profils.

Pour l'hôte fourni `kgcustomers.alfyns-group.com`, associer DNS, TLS et
l'application Node CloudLinux au `APP_ROOT` correspondant. Dans le profil
`KG_PAY_APP_ENV` de chaque environnement, configurer les URL de l'API
customer pour les deux portails ainsi que `CUSTOMER_SERVICE_EVENTS_URL` vers
`/internal/events` sur l'hôte qui dessert cet environnement. Si test et
production doivent être accessibles simultanément, l'environnement test doit
avoir une origine distincte pointant vers son application ; un même domaine
DNS ne peut pas router les deux `APP_ROOT` en même temps.

Les autres invariants de configuration restent ceux documentés dans les
tableaux précédents : les clés HMAC événement doivent correspondre entre
producteur et consommateur, les clés JWT doivent correspondre entre
`auth-service` et `customer-service`, et `GLOBAL__CORS_ORIGINS` contient les
origines des portails web. Le domaine API n'est pas une valeur `SERVER_*`.

Pour le 2B, `PARTNER_EVENT_DELIVERY_URL__PARTNER_SERVICE` pointe vers
`/internal/partner-catalog/events` de `customer-service`. La valeur de
`EVENT_HMAC_SECRET__PARTNER_SERVICE` doit être identique à
`PARTNER_CATALOG_HMAC_SECRET__CUSTOMER_SERVICE`; elle signe les événements
entrants et les requêtes/réponses snapshot. Ne réutilisez pas la clé auth→customer
et ne placez jamais cette clé dans un portail. L'endpoint `/internal/partner-catalog/sync`
attend une requête HMAC signée sur un corps vide et sert à l'amorçage/rattrapage
opérateur.

Dans chacun des environnements GitHub `test` et `production`,
`SERVER_CUSTOMER_SERVICE_APP_ROOT` et
`SERVER_CUSTOMER_SERVICE_NODE_ENV_ACTIVATE` désignent respectivement la racine
CloudLinux privée et son environnement Node ; ils ne vont pas dans
`KG_PAY_APP_ENV`. Le workflow installe le fichier filtré en mode privé sous
`.generated/env/customer-service.env`, hors de l'archive et du webroot. Les
migrations de chaque base restent manuelles ; la procédure d'initialisation et
de mise à jour est décrite dans
[`planethoster-manual-migrations.md`](./deployment/planethoster-manual-migrations.md).

## Déploiement PlanetHoster de `partner-service`

Le workflow construit et déploie `partner-service` avec les autres services
dans les environnements GitHub `test` et `production`. Chaque profil
`KG_PAY_APP_ENV` doit inclure la configuration `__PARTNER_SERVICE` requise par
`services/partner-service/env.schema.json`, notamment sa base PostgreSQL
dédiée, les clés JWT/HMAC/chiffrement, son port et
`PARTNER_MEDIA_STORAGE_DIR__PARTNER_SERVICE`. La clé JWT doit correspondre à
celle d'`auth-service`. Si le relais catalogue vers `customer-service` est
activé, `PARTNER_EVENT_DELIVERY_URL__PARTNER_SERVICE` vise son endpoint interne
`/internal/partner-catalog/events`; les clés HMAC partenaire/client doivent
correspondre et `PARTNER_CATALOG_SNAPSHOT_URL__CUSTOMER_SERVICE` doit viser
`/internal/catalog/snapshot` sur le `partner-service` de cet environnement.

Le répertoire média est un chemin Linux absolu, persistant, inscriptible par
l'utilisateur de l'application et hors des releases. Utiliser un chemin
distinct pour `test` et `production`; les images restent accessibles via la
route `/media/{uuid}` de l'API, pas par exposition directe du répertoire disque.
Le DNS, TLS et le routage de l'application CloudLinux restent à configurer et
à valider séparément sur l'hébergeur.

Dans chacun des environnements GitHub `test` et `production`, ajouter également
les secrets de déploiement :

- `SERVER_PARTNER_SERVICE_NODE_ENV_ACTIVATE` : chemin absolu de l'environnement
  Node 22 CloudLinux dédié à `partner-service` ;
- `SERVER_PARTNER_SERVICE_APP_ROOT` : racine CloudLinux privée de cette
  application, hors webroot et distincte des racines des autres services et
  des releases.

Le fichier `.generated/env/partner-service.env` est transféré séparément et
stocké avec des permissions privées sous cet APP_ROOT. Le démarrage de
l'application utilise `runtime/dist/main.js`. Le premier déploiement installe
le runtime sans le redémarrer : appliquer d'abord les migrations manuelles sur
la base dédiée de l'environnement concerné. Le workflow normal redémarre
ensuite les trois services backend.

## Emplacements des fichiers

- `.env` : source locale éditable, ignorée par Git.
- `.env.example` : modèle versionné sans secrets.
- `.generated/env/<service>.env` : fichiers filtrés chargés par chaque service
  et ses commandes Prisma; sur PH, ils restent sous l'APP_ROOT privé.
- Les fichiers générés sont ignorés par Git et ne doivent pas être copiés dans
  les bundles frontend ou les archives publiques.
