# Journal — CDC-03 Référentiel partenaires et méthodes

## Sélecteur d'images du catalogue

- **Date :** 2026-12-03.
- **Statut :** correction locale ; téléversement HTTP authentifié non exécuté.
- **Objectif :** rendre lisible et réutilisable le sélecteur de fichiers du catalogue (PAR-F-23).
- **Changements :** style du bouton natif de sélection ; réinitialisation du champ après succès pour pouvoir reprendre la même image ; blocage pendant l'envoi et validation des fichiers vides ; précision FR/EN sur les images publiques réencodées sans métadonnées. Les contrôles et limites backend ne sont pas modifiés.
- **Fichiers modifiés :** `apps/staff-portal/src/features/catalog/MediaPage.tsx`, `MediaPage.test.tsx`, `catalog.css`, `apps/staff-portal/src/i18n/locales/catalog.fr.ts`, `catalog.en.ts` et ce journal.
- **Validation :** `pnpm --filter staff-portal exec vitest run src/features/catalog/MediaPage.test.tsx` — 2 tests réussis ; `pnpm --filter staff-portal typecheck` et `pnpm --filter staff-portal lint` — réussis. Vérification visuelle sur une reproduction isolée utilisant les styles réels, aux largeurs 320, 360, 600, 840, 1120 et 1366 px, sans débordement horizontal. Code multipart et protections backend examinés ; aucun upload HTTP authentifié exécuté.
- **Points ouverts :** le stockage et le routage public des médias restent à valider sur l'hébergeur ; G1 et RECETTE-03 ne sont pas levées.
- **Suite attendue :** vérifier l'envoi réel d'une image synthétique avec une session personnel autorisée.

- **Date :** 2026-12-03
- **Statut :** en cours — implémentation backend initiale; G1 reste non franchie et RECETTE-03 n'est pas exécutée.
- **Objectif :** créer le module catalogue backend de `partner-service` selon les exigences PAR-F du CDC-03.

## Autorisation et périmètre

Le porteur a explicitement autorisé la poursuite de l'implémentation malgré la gate G1, sans déclarer cette gate franchie. Lors de cette première consignation, aucun commit ni PR n'avait été créé. Le travail est limité au catalogue du Cœur 3 : aucune intégration du Cœur 4, aucun frontend, aucune donnée réelle de partenaire et aucune API publique.

## Changements

- Création du workspace NestJS `partner-service`, de sa configuration et de son schéma/migration PostgreSQL dédiés.
- Implémentation de brouillons vides ou copiés, contrôles de révision, historique append-only, publication monotone sous transaction sérialisable, approbation par deux identités distinctes avec step-up OTP et suspension immédiate.
- Ajout de l'outbox transactionnelle, du relais optionnel, des commandes de consultation/rejeu et d'un snapshot signé HMAC. Le snapshot exclut les contacts et les restrictions en texte libre; ce dernier point reste à arbitrer avant tout consommateur.
- Ajout des contrats et permissions; le type partenaire est `PROVIDER`, seule catégorie générique V1, selon l'arbitrage du porteur. Les montants restent natifs, stockés en `BIGINT`, sans conversion XAF.
- Chiffrement AES-GCM des contacts professionnels en base; exclusion des contacts, motifs libres et détails de contrat des événements et de l'historique de modification sérialisé.
- Documentation développeur, README du service et collection Postman synthétique ajoutés/mis à jour.
- Réparation de défauts de compilation révélés par le contrôle statique : helpers d'audit déplacés au niveau classe, relation Prisma de méthode vers version déclarée, dépendance `yup`/`@types/node` ajoutée, chargement d'environnement aligné sur `__dirname`, scripts format/lint adaptés aux répertoires existants.

## Fichiers concernés

- Racine : `README.md`, `package.json`, `.env.example`, `pnpm-lock.yaml`.
- Docs : `docs/README.md`, `docs/cdc/CDC-03-referentiel-partenaires-methodes.md`, `docs/journal/2026-12-03/CDC-03-referentiel-partenaires-methodes.md`.
- Contrats/auth : `packages/contracts/src/partner.ts`, `packages/contracts/src/iam.ts`, `packages/contracts/src/index.ts`, `packages/contracts/src/transport.ts`, `services/auth-service/src/auth/auth.service.ts`.
- Service et persistance : `services/partner-service/` (configuration, contrôleurs, règles, services, sécurité, outbox, tests ciblés, Prisma et migration).
- Collection : `collections/partner-service.postman_collection.json`.

Les autres changements déjà présents dans le worktree, notamment dans `docs/deployment/`, les ADR-006/007, les journaux antérieurs, la recette CDC-02 et la note de checkout, n'ont pas été réécrits dans le cadre de ce travail.

## Exigences et décisions concernées

- CDC-03 : PAR-F-01 à PAR-F-19 et PAR-R-01 à PAR-R-10; sections versionnement, publication à deux identités, suspension, historique, snapshot et sécurité.
- ADR-003 : enveloppe d'événement et signature HMAC; les paramètres de reprise et la stratégie de clé par consommateur restent à confirmer.
- ADR-006/007 restent des propositions lorsqu'elles ne sont pas explicitement arbitrées; aucune conversion de devise n'est introduite.
- Le type générique `PROVIDER` a été choisi explicitement par le porteur. Le snapshot omet les restrictions libres pour prévenir une fuite de détails opérationnels; cette omission est un point ouvert, pas une décision métier validée.

## Validations

- `pnpm --filter partner-service exec prisma format --config=prisma.config.ts` — réussi.
- `pnpm --filter partner-service exec prisma validate --config=prisma.config.ts` — réussi.
- `pnpm --filter partner-service exec prisma generate --config=prisma.config.ts` — réussi avec Prisma 7.8.0.
- `pnpm --filter @kgpay/contracts build`, `pnpm --filter @kgpay/runtime build`, `pnpm --filter @kgpay/auth-guard build` — réussis.
- `pnpm --filter partner-service exec tsc --noEmit` — réussi après corrections.
- `pnpm --filter partner-service lint` — réussi.
- `pnpm --filter partner-service exec nest build` — réussi.
- `pnpm --filter @kgpay/contracts lint` — réussi.
- Parsing de `collections/partner-service.postman_collection.json` par Node.js — réussi.
- La suite complète a été exécutée plus tard après autorisation du porteur (voir « Correctifs suite à la revue »). Elle ne remplace pas les tests d'intégration d'approbation à deux identités, concurrence, idempotence, livraison outbox et snapshot signé, qui restent à ajouter/exécuter.
- Migration PostgreSQL, déploiement, recette métier G1 et RECETTE-03 — non exécutés; aucune base de données n'a été ciblée.
- Le hook ciblé `typecheck` régénérant l'environnement depuis le `.env` racine n'a pas été utilisé, car `DATABASE_URL__PARTNER_SERVICE` n'y est pas configurée. Le `tsc --noEmit` direct ci-dessus a été exécuté après génération Prisma et compilation des dépendances partagées.

## Points ouverts et suite attendue

- Compléter/exécuter les tests d'intégration ciblés, notamment concurrence et sécurité de l'approbation, idempotence, atomicité outbox et vérification de signature du snapshot.
- Arbitrer la représentation sûre des restrictions avant de les inclure dans un snapshot.
- Confirmer la taxonomie exacte des méthodes, la complétude/version de la liste ISO 4217 et les exposants de devises avant données ou activation réelles.
- Confirmer la clé HMAC par consommateur et rendre configurables les paramètres de retry du relais.
- Ne pas lancer la migration sur une base non explicitement dédiée; ne pas déclarer G1 ou RECETTE-03 satisfaites.

## Complément — bibliothèque d'images et gabarit XAF

- **Statut :** terminé côté code local; le raccordement du volume et du chemin public en production reste bloqué par la validation d'hébergement. G1 et RECETTE-03 restent non franchies/non exécutées.
- **Objectif :** fournir des images publiques réutilisables par méthode de paiement et un brouillon synthétique de démonstration Mobile Money en XAF, sans créer de données réelles de partenaire.
- **Changements :** registre Prisma append-only avec SHA-256 unique et taille bornée; fichiers réencodés dans un volume absolu hors releases; routes de bibliothèque/upload protégées et route image publique immuable; déduplication des octets normalisés; `imageId` propagé aux brouillons copiés et au snapshot; gabarit fictif inactif `DEMO_MOBILE_MONEY_XAF`.
- **Protection :** JPEG/PNG/WebP validés à partir du contenu, limite source et résultat à 512 000 octets, orientation appliquée et métadonnées EXIF retirées; nom d'origine non stocké; aucun contenu binaire, contact, secret ou détail d'appel dans les événements et journaux.
- **Fichiers concernés :** `services/partner-service/src/media/`, `services/partner-service/src/catalog/catalog.service.ts`, `services/partner-service/src/config/partner.config.ts`, `services/partner-service/src/app.module.ts`, `services/partner-service/prisma/schema.prisma`, `services/partner-service/prisma/migrations/20261203000000_partner_catalog/migration.sql`, `services/partner-service/env.schema.json`, `packages/contracts/src/partner.ts`, `services/partner-service/package.json`, `pnpm-lock.yaml`, `.env.example`, `services/partner-service/README.md`, `README.md`, `docs/README.md`, `docs/cdc/CDC-03-referentiel-partenaires-methodes.md`, `collections/partner-service.postman_collection.json`.
- **Exigences/décisions :** PAR-F-23 à PAR-F-25; stockage public persistant, limite 512 000 octets, JPEG/PNG/WebP, déduplication SHA-256, chemin `/media/{uuid}`, gabarit fictif XAF et réutilisation de l'UUID lors d'une copie.
- **Validations :** `pnpm format:partner-service`, `pnpm --filter partner-service db:format`, `pnpm --filter partner-service typecheck`, `pnpm --filter partner-service lint`, `pnpm --filter @kgpay/contracts lint` et `pnpm --filter partner-service build` réussis. Les commandes dépendant de l'environnement ont utilisé des valeurs de validation temporaires; le fichier `.generated/env/partner-service.env` a été supprimé. La collection Postman et le schéma env ont été parsés avec succès.
- **Échec corrigé :** le wrapper Turbo `pnpm typecheck:partner-service` n'a pas transmis les variables temporaires au hook `pretypecheck`; le script package direct `pnpm --filter partner-service typecheck` a ensuite réussi. Un premier `db:format` sans environnement configuré a aussi échoué avant d'être relancé avec la configuration temporaire.
- **Non exécuté :** migration PostgreSQL, déploiement, recette G1 et RECETTE-03. Aucun fichier réel ni partenaire réel n'a été chargé.
- **Points ouverts et suite :** configurer le volume persistant hors releases et vérifier le routage public de `/media/{uuid}` sur l'hébergeur; ne pas déclarer le déploiement validé. Le backend du Cœur 2B est implémenté séparément selon les décisions consignées au CDC-02 §2.2 : activations initiées par le personnel, projection signée et aucune `CUSTOMER_CONFIGURATION`. Cette implémentation n'a pas été validée par les tests ou la recette; voir le journal CDC-02 du 2026-12-03.

## Complément — amorçage initial BetterPay et chemin du volume

- **Statut :** code compilé, linté et couvert par la suite unitaire générale; seed non exécuté, G1 toujours non franchie, et déploiement média non validé.
- **Objectif :** permettre un premier brouillon synthétique et fiabiliser la vérification qu'un volume média configuré est extérieur au répertoire de release.
- **Changements :** ajout du gabarit fictif `BETTERPAY_DEMO` / `DEMO_MOBILE_MONEY_XAF` et de la commande interactive `catalog:bootstrap`. Elle exige un UUID d'acteur et la confirmation `CREER`, crée le catalogue uniquement si aucune version n'existe, journalise `DRAFT_CREATED` et ne publie jamais. Le stockage média trouve maintenant la racine `partner-service` à partir du manifeste du workspace/release, puis valide le chemin configuré avant et après canonicalisation. Documentation du chemin disque absolu distinct de l'URL publique.
- **Fichiers concernés :** `services/partner-service/src/catalog/catalog.service.ts`, `services/partner-service/src/cli/seed-initial-partner-catalog.ts`, `services/partner-service/src/media/partner-media-store.service.ts`, `services/partner-service/package.json`, `package.json`, `services/partner-service/README.md`, `docs/CONFIGURATION-ENVIRONNEMENT.md`, `docs/cdc/CDC-03-referentiel-partenaires-methodes.md`.
- **Données :** BetterPay est un libellé de démonstration fictif demandé par le porteur; le partenaire et la méthode restent en brouillon. Aucun contact, contrat, image, plafond, secret ni donnée réelle n'est ajouté; aucune base n'a été ciblée.
- **Validations :** `pnpm --filter partner-service exec nest build`, `pnpm --filter partner-service lint`, Prettier `--check` sur les sources et documents concernés, `git diff --check` et parsing JSON des collections Postman — réussis.
- **Non exécuté :** la commande de seed, migration PostgreSQL, déploiement et recette G1 ne sont pas exécutés.
- **Points ouverts et suite :** exécuter le seed seulement après migration sur une base explicitement dédiée; configurer et valider le volume persistant et le routage public sur l'hébergeur; maintenir la gate G1 visible jusqu'à sa levée formelle.

## Correctifs suite à la revue avant PR

- **Statut :** correctifs appliqués; typecheck et suite complète passés, tests d'acceptation spécifiques et recette toujours ouverts.
- **Publication après suspension :** chaque demande capture `baseCatalogVersion`; l'approbation la compare à la version active courante et la marque `SUPERSEDED` si elle a changé. Une publication ou suspension d'urgence invalide aussi, dans la même transaction, les autres demandes encore `PENDING`.
- **Disponibilité dérivée :** la validation d'une publication tolère les méthodes toujours `ACTIVE` d'un partenaire `SUSPENDU` sans modifier leur état; ces méthodes restent indisponibles par l'état du partenaire. Une réactivation du partenaire doit à nouveau satisfaire les contrôles de publication.
- **Fichiers concernés :** `services/partner-service/src/catalog/catalog.service.ts`, `services/partner-service/prisma/schema.prisma`, `services/partner-service/prisma/migrations/20261203000000_partner_catalog/migration.sql`.
- **Validations après correctifs :** `prisma format`, `prisma generate`, `prisma validate --config=prisma.config.ts`, `pnpm --filter partner-service exec nest build`, `pnpm --filter partner-service lint`, `pnpm run lint`, `pnpm run typecheck`, `pnpm run test`, le test staff ciblé, Prettier sur les sources/journaux modifiés et `git diff --check` — réussis. Le lint racine conserve un avertissement préexistant dans `customer-lifecycle.service.ts`. Prisma et les hooks ont utilisé des valeurs factices temporaires; aucun secret n'a été enregistré et aucune base n'a été contactée.
- **Échecs corrigés :** les premières commandes Prisma sans `KG_PAY_ENV_FILE` ont échoué parce que le fichier d'environnement généré manque; elles ont été relancées avec un fichier temporaire. Une première suite a révélé l'import manquant de `jest` dans le test d'outbox et le mock manquant `customerProviderLink` du test du cycle client; les deux corrections sont intégrées, puis la suite complète a passé. Prettier ne prend pas en charge directement le schéma `.prisma`; celui-ci a été formaté et validé par Prisma.
- **Tests passés :** root `pnpm run test` — 10 tâches Turbo réussies; auth-service 33 tests, customer-service 50 tests, partner-service 9 tests. Le test staff ciblé passe également (4 tests). Les tests de transaction/suspension et d'approbation périmée spécifiques à ces correctifs ne sont pas encore couverts.
- **Non exécuté :** migration, seed, recette G1 et déploiement.
- **Suite :** conserver la PR en brouillon tant que G1 n'est pas formellement levée; ajouter les tests d'intégration ciblés et effectuer la recette avant de déclarer les critères CDC-03 satisfaits.

## Complément — consultation des versions publiées

- **Statut :** endpoints backend implémentés et validés sur `feat/portal-ui-catalog-history`; les modifications frontend préexistantes de `dev` sont conservées sur cette branche, non commitées et non revues ici.
- **Objectif :** permettre au portail staff de distinguer la version active, les brouillons et les anciennes versions publiées, puis de consulter ou copier une version historique sans la modifier.
- **Changements :** ajout de `GET /catalog/versions` (pagination par `limit`/`before`, indication de la version active) et `GET /catalog/versions/{version}` (snapshot historique en lecture seule). Une ancienne version publiée peut être utilisée comme `sourceVersion` pour créer un nouveau brouillon; elle n'est jamais réactivée ni modifiée. Contacts et restrictions restent exclus du snapshot.
- **Fichiers concernés :** `services/partner-service/src/catalog/catalog.controller.ts`, `services/partner-service/src/catalog/catalog.service.ts`, `packages/contracts/src/partner.ts`, `services/partner-service/src/catalog/catalog.service.spec.ts`, `collections/partner-service.postman_collection.json`, `services/partner-service/README.md`, `docs/cdc/CDC-03-referentiel-partenaires-methodes.md`.
- **Exigences :** CDC-03 §2.1, §4.5, §8.2, PAR-F-17 et règles d'immuabilité des versions publiées; lecture authentifiée sous `partner.catalog.read`.
- **Validations :** `pnpm --filter partner-service typecheck`, `pnpm --filter partner-service lint`, `pnpm --filter partner-service build`, test ciblé `catalog.service.spec.ts` (4 tests), `pnpm run typecheck` (13 tâches), parsing de la collection Postman et `git diff --check` — réussis. Aucun accès à une base ni migration n'a été exécuté.
- **Échec corrigé :** le premier typecheck ciblé a relevé un typage trop strict du mock Jest du test de pagination; le mock a été typé avec son argument de requête, puis toutes les validations ci-dessus ont passé.
- **Points ouverts :** la revue, les tests et la décision d'intégration des changements frontend préexistants (dont les workspaces `packages/common` et `packages/ui`) restent séparés de ce complément backend. Aucun commit ni push n'a été fait sur cette branche. G1 demeure bloquée.
