# customer-service

Service autonome du Cœur 2A. Sa base PostgreSQL doit être dédiée à ce service ;
aucun accès à la base d'`auth-service` n'est prévu.

## Configuration et démarrage

Déclarer les variables ci-dessous dans le `.env` local à la racine. Les valeurs
communes `GLOBAL__NODE_ENV` et `GLOBAL__LOG_LEVEL` sont partagées avec le reste
du workspace ; le dépôt ne fournit aucune valeur secrète.

| Variable                                                               | Valeur et rôle                                                                                                                                                                                                                                                                   |
| ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL__CUSTOMER_SERVICE`                                       | URL PostgreSQL vers la base dédiée `kgpay_customer`. Pour une installation locale, utiliser les identifiants réellement créés dans PostgreSQL et `?schema=public` (ou omettre `schema`, qui vaut `public`). Encoder les caractères spéciaux du mot de passe selon le format URL. |
| `PORT__CUSTOMER_SERVICE`                                               | Port HTTP du service ; `3001` par défaut.                                                                                                                                                                                                                                        |
| `CORS_ORIGINS__CUSTOMER_SERVICE`                                       | Liste facultative d'origines exactes, séparées par des virgules sans espaces (par exemple `http://localhost:5173`). Vide par défaut : CORS désactivé. En production, seules les origines HTTPS sont acceptées.                                                                   |
| `EVENT_HMAC_SECRET__CUSTOMER_SERVICE`                                  | Clé HMAC qui authentifie les événements reçus. Elle doit être partagée avec le producteur autorisé quand son relais sera raccordé.                                                                                                                                               |
| `EVENT_SIGNATURE_TOLERANCE_SECONDS__CUSTOMER_SERVICE`                  | Écart maximal accepté entre l'horodatage signé et l'heure locale, en secondes ; `300` signifie cinq minutes.                                                                                                                                                                     |
| `CUSTOMER_PII_ENCRYPTION_KEY__CUSTOMER_SERVICE`                        | Clé dédiée au chiffrement AES-256-GCM des coordonnées sensibles stockées.                                                                                                                                                                                                        |
| `CUSTOMER_PII_HASH_KEY__CUSTOMER_SERVICE`                              | Clé HMAC indépendante utilisée pour rechercher un e-mail sans conserver son empreinte en clair.                                                                                                                                                                                  |
| `SMTP_HOST__CUSTOMER_SERVICE`                                          | Hôte SMTP des e-mails de statut ; Maildev local `127.0.0.1` par défaut en développement.                                                                                                                                                                                         |
| `SMTP_PORT__CUSTOMER_SERVICE`                                          | Port SMTP ; `1025` avec Maildev en développement.                                                                                                                                                                                                                                |
| `SMTP_FROM__CUSTOMER_SERVICE`                                          | Adresse expéditrice des e-mails.                                                                                                                                                                                                                                                 |
| `SMTP_SECURE__CUSTOMER_SERVICE` / `SMTP_REQUIRE_TLS__CUSTOMER_SERVICE` | TLS implicite ou STARTTLS ; en production, au moins l'un des deux est obligatoire.                                                                                                                                                                                               |
| `SMTP_USER__CUSTOMER_SERVICE` / `SMTP_PASSWORD__CUSTOMER_SERVICE`      | Identifiants facultatifs, à renseigner ensemble lorsque le relais SMTP les exige.                                                                                                                                                                                                |

Les trois clés doivent être distinctes, chacune base64url et représenter 32 octets.
Pour obtenir une valeur aléatoire localement, exécuter la commande suivante trois
fois et coller chaque résultat dans une variable différente du `.env` racine :

```powershell
node -p "require('node:crypto').randomBytes(32).toString('base64url')"
```

Ne pas mettre ces valeurs dans `.env.example`, dans la collection Postman ou dans
Git. Dans Postman, renseigner la clé HMAC uniquement dans un environnement local
non partagé, sous `eventHmacSecret`, avec exactement la même valeur que celle du
`.env` local.

Générer les configurations puis appliquer la migration :

```powershell
pnpm env:generate --target customer-service
pnpm db:customer-service:generate
pnpm db:customer-service:migrate:dev
pnpm start:customer-service
```

`GET /health` est une sonde de liveness. `POST /internal/events` vérifie
`X-KGPay-Timestamp` (secondes Unix) et `X-KGPay-Signature` au format
`sha256=<hex>`. La signature est HMAC-SHA-256 de
`<timestamp>.<octets bruts du corps>` ; seuls les événements `auth-service`
conformes aux contrats versionnés sont acceptés.

La CORS n'autorise que les origines explicitement configurées. Les en-têtes
autorisés pour un appel navigateur sont `Authorization`, `Content-Type` et
`X-Correlation-Id`. Les en-têtes HMAC de `/internal/events` ne sont volontairement
pas autorisés à CORS : cette route est serveur-à-serveur et sa clé ne doit jamais
être exposée au frontend. Postman et les appels serveur-à-serveur ne sont pas
soumis à CORS.

Les e-mails de complément, validation et rejet sont bilingues selon la
préférence enregistrée sur le client. En développement, configurer Maildev sur
`127.0.0.1:1025` pour les recevoir ; l'absence de Maildev ne bloque pas le
démarrage, les notifications sont conservées et réessayées. Les messages ne
contiennent ni coordonnées, ni profil, ni pièces, ni détails de décision.

En développement/test, Swagger est disponible sur `/docs` et OpenAPI JSON sur
`/docs-json`. Ces routes sont désactivées en production. La documentation décrit
les headers de signature, les trois variantes d'événements acceptées, ainsi que
les réponses `200`, `400` et `401`.

## Collection Postman

Importer [customer-service.postman_collection.json](../../collections/customer-service.postman_collection.json)
dans Postman et sélectionner un environnement local non partagé avec
`baseUrl=http://localhost:3001` et `eventHmacSecret` configuré localement.
La collection contient le health check et des requêtes d'exemple signées pour
`IdentityRegistered`, dont le rejeu permet d'observer la réponse idempotente.
L'événement synthétique ne crée pas de données réelles ; changer ses identifiants
UUID pour tester une nouvelle identité.

Le catalogue initial doit être approuvé par la conformité. Les brouillons créés
avant sa première publication lui sont rattachés transactionnellement ; les
dossiers ultérieurs conservent la version active à leur création. Les
téléversements restent réservés aux documents synthétiques en développement/test.
La livraison des événements sortants de `customer-service` attend la définition
des endpoints des cœurs consommateurs ; les événements sont persistés dans
l'outbox transactionnelle.
