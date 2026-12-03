# partner-service

Service autonome du catalogue backend du Cœur 3. Sa base PostgreSQL est
dédiée ; aucun accès aux bases des autres services n'est prévu. Cette
implémentation couvre le catalogue du CDC-03 uniquement, sous autorisation
explicite du porteur malgré la gate G1 : cela ne déclare pas G1 franchie et ne
vaut pas recette. Le cœur 4, les consommateurs de projection et le frontend
restent hors périmètre.

## Configuration et démarrage

Les variables sont détaillées dans le guide
[Configuration locale et variables d'environnement](../../docs/CONFIGURATION-ENVIRONNEMENT.md).
Les variables propres au service sont :

| Variable source                                      | Rôle                                                                               |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `DATABASE_URL__PARTNER_SERVICE`                      | URL PostgreSQL de la base dédiée au catalogue.                                     |
| `PORT__PARTNER_SERVICE`                              | Port HTTP (`3002` dans le modèle local).                                           |
| `JWT_SIGNING_SECRET__PARTNER_SERVICE`                | Secret HS256 partagé avec `auth-service`.                                          |
| `JWT_SIGNING_PREVIOUS_SECRETS_JSON__PARTNER_SERVICE` | Secrets précédents acceptés pendant une rotation.                                  |
| `EVENT_HMAC_SECRET__PARTNER_SERVICE`                 | Clé HMAC des événements sortants et du snapshot interne.                           |
| `EVENT_SIGNATURE_TOLERANCE_SECONDS__PARTNER_SERVICE` | Tolérance d'horloge des signatures entrantes.                                      |
| `PARTNER_CONTACT_ENCRYPTION_KEY__PARTNER_SERVICE`    | Clé AES-256-GCM des contacts opérationnels conservés en base.                      |
| `PARTNER_MEDIA_STORAGE_DIR__PARTNER_SERVICE`         | Chemin absolu du volume public persistant, obligatoirement extérieur aux releases. |
| `PARTNER_EVENT_DELIVERY_URL__PARTNER_SERVICE`        | URL facultative du relais sortant. Sans URL, les événements restent dans l'outbox. |
| `PUBLICATION_REQUEST_TTL_SECONDS__PARTNER_SERVICE`   | Durée de validité d'une demande de publication (modèle local : sept jours).        |

Les clés JWT, HMAC et chiffrement doivent rester privées et distinctes. Ne les
ajoutez jamais à `.env.example`, à la collection Postman ou au dépôt. Le format
et la politique de rotation des clés HMAC par consommateur restent à confirmer.
Le catalogue des permissions est passé en version 3 pour le CDC-03 : les access
tokens portant encore `pv=2` sont refusés par les gardes et doivent être
renouvelés après le déploiement coordonné d'`auth-service` et de
`partner-service`.

Générer le fichier ciblé, appliquer la migration, puis démarrer le service :

```powershell
pnpm env:generate --target partner-service
pnpm db:partner-service:generate
pnpm db:partner-service:migrate:dev
pnpm start:partner-service
```

Après la migration, `pnpm partner:catalog:bootstrap` (ou
`pnpm --filter partner-service catalog:bootstrap`) propose de créer le premier
brouillon. La commande exige un UUID d'identité administratrice et la
confirmation `CREER`. Elle ne fait rien si une version existe déjà et ne
publie jamais le brouillon.

En production, la migration reste une opération contrôlée par l'opérateur :

```powershell
pnpm db:partner-service:migrate:deploy
```

## Catalogue et sécurité

`/catalog` expose la lecture et l'administration protégées par JWT et permissions
CDC-03. Les modifications portent sur un brouillon révisé ; une version publiée
est immuable. La publication requiert le step-up OTP du demandeur, puis celui
d'un approbateur distinct. La suspension d'urgence est immédiate et exige un
step-up. Les contacts opérationnels sont chiffrés en base et omis des événements
et snapshots. Le champ libre `restrictions` est réservé à la consultation
administrative et n'est pas inclus dans le snapshot tant que son format ne
permet pas de garantir l'absence de détails sensibles. Ne saisissez aucune
donnée réelle de partenaire dans les jeux de développement.

`GET /catalog/versions?limit=50&before=<version>` liste les versions publiées
conservées, de la plus récente à la plus ancienne. La réponse indique la version
active, la date de publication, la version source éventuelle et un curseur de
pagination (`nextBefore`). `GET /catalog/versions/{version}` retourne une
version publiée en lecture seule; contacts et restrictions ne sont pas inclus.
Les brouillons restent séparés (`GET /catalog/drafts`). `GET /catalog/history`
est le journal d'audit, pas le registre des versions. Pour créer un brouillon
depuis une version publiée sélectionnée, envoyer son numéro comme
`sourceVersion` à `POST /catalog/drafts`.

Les images de méthodes sont réutilisables par `imageId` : `GET /catalog/media`
liste la bibliothèque, `POST /catalog/media` accepte un seul champ multipart
`file` (JPEG, PNG ou WebP, 512 000 octets maximum) et `GET /media/{uuid}` sert
l'image publiquement. Le contenu réel est vérifié puis réencodé sans métadonnées
EXIF; le SHA-256 du résultat déduplique les téléversements. La base conserve
uniquement l'UUID, le type, la taille, le hash et l'identité de création, tandis
que les fichiers immuables sont stockés sur le volume configuré. Les réponses
fournissent un chemin `/media/{uuid}` relatif à l'origine de `partner-service`.
Une copie de catalogue réutilise le même `imageId`. N'utilisez que des images
synthétiques publiques, sans données personnelles ou opérationnelles.

Le gabarit `DEMO_MOBILE_MONEY_XAF` et l'amorçage créent un partenaire
`BETTERPAY_DEMO` / « BetterPay (demo fictive) » et une méthode générique Mobile
Money en CM/XAF. Ce sont des valeurs de démonstration fournies par le porteur,
pas une relation commerciale ni une intégration réelle. Le partenaire et la
méthode restent `BROUILLON`, aucune coordonnée, référence de contrat, image ou
limite n'est inventée, et la capacité `COLLECTION` est désactivée. CM et XAF
sont ouverts seulement dans ce brouillon; rien n'est publié ni utilisable avant
la validation réelle des données, contrats, capacités et qualifications. Le
gabarit reste aussi sélectionnable via l'API pour créer d'autres brouillons.

`PARTNER_MEDIA_STORAGE_DIR__PARTNER_SERVICE` est un chemin disque absolu, par
exemple `C:\KGPay\data\partner-media` sous Windows ou
`/home/kgpay/data/partner-media` sous Linux. Il doit être persistant, inscriptible
par le service et hors du répertoire de release. Ce n'est pas le chemin URL :
les fichiers sont servis à `GET /media/{uuid}`. Le routage public et le volume
de production restent à raccorder et valider sur l'hébergeur cible.

`GET /internal/catalog/snapshot` est réservé aux appels serveur-à-serveur :
`X-KGPay-Timestamp` et `X-KGPay-Signature` authentifient le corps GET vide; la
réponse JSON brute est également signée. Le format HMAC est
`sha256=<hex>` sur `<timestamp>.<octets bruts du corps>`. Le snapshot utilise
`Cache-Control: no-store`. Les routes Swagger `/docs` et `/docs-json` sont
disponibles hors production.

Les événements de domaine sont écrits dans l'outbox de façon transactionnelle
avec l'état catalogue. Le relais optionnel réessaie les livraisons puis marque
les événements épuisés comme morts ; les paramètres de reprise et la stratégie
de distribution par consommateur restent des points techniques à confirmer.

## Collection Postman

Importer [partner-service.postman_collection.json](../../collections/partner-service.postman_collection.json)
et configurer dans un environnement local non partagé `baseUrl`,
`configurationAdminAccessToken`, `globalSuperAdminAccessToken`, `draftId`,
`publicationRequestId`, `partnerCode` et `methodCode`. Les tokens et la preuve
step-up sont des placeholders à obtenir localement via les parcours auth ; ne
les enregistrez pas dans la collection. Pour le snapshot, configurez
`eventHmacSecret` uniquement dans l'environnement local privé.

Les noms `TEST_*` de la collection sont des exemples synthétiques, pas des
partenaires réels. Le contrat OpenAPI courant sur `/docs-json` reste la
référence des schémas HTTP.
