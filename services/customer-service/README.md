# customer-service

Service autonome du Cœur 2A. Sa base PostgreSQL doit être dédiée à ce service ;
aucun accès à la base d'`auth-service` n'est prévu.

## Configuration et démarrage

Toutes les variables et leur rôle sont détaillés dans le guide
[Configuration locale et variables d'environnement](../../docs/CONFIGURATION-ENVIRONNEMENT.md).
La source est le `.env` racine ; les variables `GLOBAL__CORS_ORIGINS` et
`GLOBAL__SMTP_*` sont communes aux services backend. Ne créez pas de paramètres
SMTP ou CORS spécifiques à ce service.

Les principales variables propres à ce service sont :

| Variable source | Rôle |
| --- | --- |
| `DATABASE_URL__CUSTOMER_SERVICE` | URL PostgreSQL de la base dédiée `kgpay_customer`. Ne réutilisez pas la base d'`auth-service`. |
| `PORT__CUSTOMER_SERVICE` | Port HTTP, `3001` dans le modèle local. |
| `EVENT_HMAC_SECRET__CUSTOMER_SERVICE` | Clé HMAC des événements entrants ; elle doit correspondre à la clé configurée chez le producteur autorisé. |
| `EVENT_SIGNATURE_TOLERANCE_SECONDS__CUSTOMER_SERVICE` | Tolérance d'horloge en secondes ; `300` signifie cinq minutes. |
| `PARTNER_CATALOG_HMAC_SECRET__CUSTOMER_SERVICE` | Clé distincte des autres HMAC, identique à `EVENT_HMAC_SECRET__PARTNER_SERVICE`, pour les événements et snapshots signés du catalogue partenaire. |
| `PARTNER_CATALOG_SNAPSHOT_URL__CUSTOMER_SERVICE` | URL serveur-à-serveur finissant par `/internal/catalog/snapshot` ; HTTPS est obligatoire en production. À configurer avec la clé ci-dessus. |
| `CUSTOMER_PII_ENCRYPTION_KEY__CUSTOMER_SERVICE` | Clé AES-256-GCM de 32 octets pour les coordonnées sensibles. |
| `CUSTOMER_PII_HASH_KEY__CUSTOMER_SERVICE` | Clé HMAC distincte de 32 octets pour la recherche exacte. |
| `CUSTOMER_DOCUMENT_STORAGE_DIR__CUSTOMER_SERVICE` | Chemin absolu vers un répertoire privé persistant, hors APP_ROOT/webroot de `customer-service`; seules les pièces synthétiques sont autorisées en développement/test. |
| `CUSTOMER_SYNTHETIC_DOCUMENT_UPLOADS_ENABLED__CUSTOMER_SERVICE` | Drapeau des tests avec des documents synthétiques ; ne l'utilisez pas pour autoriser des documents réels. |

Les téléversements de documents sont désactivés par défaut. Pour les tester
localement avec des fichiers synthétiques uniquement, définir
`CUSTOMER_SYNTHETIC_DOCUMENT_UPLOADS_ENABLED__CUSTOMER_SERVICE=true` dans le
profil local, puis régénérer l'environnement et redémarrer le service. En
production, ils restent bloqués même si ce drapeau est activé.

`JWT_SIGNING_SECRET__CUSTOMER_SERVICE` doit être identique à la clé HS256
d'`auth-service`. Les clés de chiffrement, de recherche et d'événements doivent
être indépendantes.

Le répertoire des documents doit exister ou pouvoir être créé par le compte
CloudLinux du service. Il ne doit pas être dans le runtime, l'APP_ROOT ou un
webroot; `customer-service` refuse ces emplacements au démarrage. Le répertoire
est créé avec des permissions privées (`0700`) et les nouveaux fichiers avec
des permissions `0600`. Les documents ne sont jamais servis par URL publique.
Les documents réels restent interdits tant que les protections de production
ne sont pas validées; ne pas activer les téléversements synthétiques sur
PlanetHoster.

Les clés d'événements, de chiffrement et de recherche doivent être distinctes,
chacune en base64url et représenter 32 octets. Si la projection du catalogue est
activée, sa clé est également indépendante et partagée uniquement avec
`partner-service`. Pour obtenir des valeurs aléatoires localement, exécuter la
commande quatre fois et coller chaque résultat dans une
variable différente du `.env` racine :

```powershell
node -p "require('node:crypto').randomBytes(32).toString('base64url')"
```

Ne pas mettre ces valeurs dans `.env.example`, dans la collection Postman ou dans
Git. Dans Postman, renseigner la clé HMAC uniquement dans un environnement local
non partagé, sous `eventHmacSecret`, avec exactement la même valeur que celle du
`.env` local.

Générer le fichier ciblé puis appliquer la migration :

```powershell
pnpm env:generate --target customer-service
pnpm db:customer-service:generate
pnpm db:customer-service:migrate:dev
pnpm start:customer-service
```

## Premier catalogue client

Après les migrations et le bootstrap du premier super-administrateur, la
commande suivante crée de manière idempotente le brouillon initial dans la base
dédiée de `customer-service` :

```powershell
pnpm customer:catalog:bootstrap
```

Le terminal demande l'UUID de l'identité administratrice (l'ID affiché par
`pnpm auth:bootstrap`), puis une confirmation `CREER`. Le brouillon contient
trois champs obligatoires : nom complet (`FULL_NAME`), date de naissance
(`DATE_OF_BIRTH`) et numéro d'identification (`ID_NUMBER`). Le numéro est du
texte afin de conserver les zéros initiaux et les caractères alphanumériques.
Aucun champ `FILE` ni document n'est créé ; les motifs de rejet par défaut sont
conservés.

La commande ne remplace jamais une version de catalogue existante et ne publie
pas le brouillon. Après validation du contenu métier, un
`CONFIGURATION_ADMIN` ou `GLOBAL_SUPER_ADMIN` le publie depuis le back-office
avec le step-up habituel. La publication de la première version rattache les
dossiers brouillons existants qui n'avaient pas encore de version de catalogue.
Ne pas ouvrir le parcours aux vrais clients avant les validations conformité et
production prévues par le CDC-02.

`GET /health` est une sonde de liveness. `POST /internal/events` vérifie
`X-KGPay-Timestamp` (secondes Unix) et `X-KGPay-Signature` au format
`sha256=<hex>`. La signature est HMAC-SHA-256 de
`<timestamp>.<octets bruts du corps>` ; seuls les événements `auth-service`
conformes aux contrats versionnés sont acceptés.

Le portail client peut appeler `PUT /customers/me/file` pour obtenir le dossier
courant et assurer sa création si l'identité existe mais qu'aucun dossier ni
historique de dossier n'est présent. L'appel est idempotent et retourne le
dossier complet, avec le catalogue épinglé, ou `EN_PREPARATION` si
`IdentityRegistered` n'a pas encore créé le client, ou `REPAIR_REQUIRED` si un
historique existe sans dossier courant. Il ne crée jamais de client et ne
contourne ni la nouvelle demande après rejet ni la clôture.

La configuration CORS est partagée via `GLOBAL__CORS_ORIGINS` et le package
`@kgpay/runtime`. Les en-têtes HMAC de `/internal/events` ne sont volontairement
pas autorisés à CORS : cette route est serveur-à-serveur et sa clé ne doit jamais
être exposée au frontend. Postman et les appels serveur-à-serveur ne sont pas
soumis à CORS.

Le 2B reçoit les événements signés sur
`POST /internal/partner-catalog/events` et tire le snapshot courant signé auprès
de `PARTNER_CATALOG_SNAPSHOT_URL__CUSTOMER_SERVICE`. L'amorçage ou le rattrapage
manuel utilise `POST /internal/partner-catalog/sync`, avec signature HMAC d'un
corps vide. Côté `partner-service`, configurer
`PARTNER_EVENT_DELIVERY_URL__PARTNER_SERVICE` vers l'URL interne
`/internal/partner-catalog/events`. Ces routes ne doivent pas être exposées au
portail ou au public. Sans les deux variables 2B, le service 2A démarre, mais
la projection catalogue retourne une indisponibilité explicite.

Les transitions d'activation démarrent en `EN_COURS` par le personnel. Les
changements vers `ACTIVE`, `REFUSEE` ou `SUSPENDUE`, ainsi que la réactivation,
requièrent `customer.activation.manage` et un step-up `customer-decision`.
`ActivationReviewStarted`, `ActivationGranted`, `ActivationRejected` et
`ActivationSuspended` sont ajoutés à l'outbox transactionnelle avec l'historique ; le relais HTTP sortant de
`customer-service` reste à raccorder avant une livraison de bout en bout aux
cœurs consommateurs.

Les e-mails de complément, validation et rejet sont bilingues selon la
préférence enregistrée sur le client. Le transport SMTP est fourni par
`@kgpay/runtime`, avec la même configuration globale qu'`auth-service`. En
développement, configurer Maildev sur `127.0.0.1:1025` pour les recevoir ;
l'absence de Maildev ne bloque pas le
démarrage, les notifications sont conservées et réessayées. Les messages ne
contiennent ni coordonnées, ni profil, ni pièces, ni détails de décision.

En développement/test, Swagger est disponible sur `/docs` et OpenAPI JSON sur
`/docs-json`. Ces routes sont désactivées en production. La documentation décrit
les headers de signature, les trois variantes d'événements acceptées, ainsi que
les réponses `200`, `400` et `401`.

## Collection Postman

Importer [customer-service.postman_collection.json](../../collections/customer-service.postman_collection.json)
dans Postman et sélectionner un environnement local non partagé avec
`baseUrl=http://localhost:3001`. La collection couvre le contrat OpenAPI, les
parcours client, l'examen du personnel, les catalogues, le health check et la
réception d'événements signés. Les variables de token sont des placeholders :
copier les tokens appropriés depuis la collection auth-service dans un
environnement local Postman non partagé sous `customerAccessToken`,
`staffAccessToken` et `configurationAdminAccessToken`. `stepUpProof` doit
correspondre à l'action demandée. La clé `eventHmacSecret` est uniquement une
variable privée de l'environnement local ; elle ne figure pas dans la
collection.

Les appels du profil et des documents dépendent des codes du catalogue publié.
Remplacer les exemples de la collection par les codes actifs. Les exemples de
catalogue sont synthétiques et ne valent pas approbation conformité. La
collection n'embarque ni token, ni clé, ni donnée client réelle.

Le catalogue initial doit être approuvé par la conformité. Les brouillons créés
avant sa première publication lui sont rattachés transactionnellement ; les
dossiers ultérieurs conservent la version active à leur création. Les
téléversements restent réservés aux documents synthétiques en développement/test.
La livraison des événements sortants de `customer-service` attend la définition
des endpoints des cœurs consommateurs ; les événements sont persistés dans
l'outbox transactionnelle.
