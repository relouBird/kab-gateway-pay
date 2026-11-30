# BASE — Intégration du workspace customer-service

- **Date :** 2026-11-30
- **Statut :** terminé pour l'intégration de cette tranche.
- **Objectif :** rendre le nouveau service découvrable et opérable dans le workspace pnpm existant, sans ajouter de secrets.

## Changements

- Ajout des scripts de génération Prisma, migration, lint, test, typecheck, build et démarrage de `customer-service` au workspace.
- Ajout de son schéma de variables d'environnement et d'exemples vides pour les clés ; les secrets de signature/chiffrement/empreinte ne sont ni générés ni publiés.
- Mise à jour de la documentation racine, du statut du workspace et des consignes de contribution pour distinguer le socle réalisé des étapes encore ouvertes.

## Fichiers concernés

- [package.json](../../../package.json), [pnpm-lock.yaml](../../../pnpm-lock.yaml), [.env.example](../../../.env.example).
- [README.md](../../../README.md), [docs/README.md](../../README.md), [AGENTS.md](../../../AGENTS.md).

## Validations exécutées

- `node --test scripts/generate-env.test.cjs` — 7 tests réussis, notamment valeurs requises, schémas de variables et chemins source/sortie.
- Le lint et les builds de contrats exécutés avec la tranche CDC-02 sont consignés dans [son journal](./CDC-02-cycle-de-vie-client.md).

## Points ouverts et suite

- La compilation standard avec son hook `prebuild` dépend d'une configuration locale non fournie ; ne pas créer de `.env` ou de clés pour contourner cette précondition.
- Reprendre les scripts de workspace lors de l'ajout du relais sortant et vérifier leur exécution dans l'environnement d'intégration doté d'une base dédiée.

## Centralisation des collections Postman

- **Statut :** terminé.
- Déplacement de la collection `auth-service` vers la racine et adoption de la convention `collections/<service>.postman_collection.json`.
- Mise à jour des références dans les READMEs racine, documentation et `auth-service` ; les nouvelles collections doivent être ajoutées au même dossier.
- La collection `customer-service` est décrite dans le [journal CDC-02](./CDC-02-cycle-de-vie-client.md).
- **Validation :** fichiers JSON parsés et références aux chemins centralisés vérifiées ; pas de requête Postman réelle exécutée.

## Runtime partagé pour l'environnement, CORS et SMTP

- **Statut :** terminé pour le code et la documentation ; déploiement réel non validé.
- **Objectif :** fournir aux services backend un package technique commun, définir CORS et SMTP une seule fois dans l'environnement racine, et expliquer la génération des configurations par workspace.
- **Changements :** création de `@kgpay/runtime` pour le chargement des environnements générés, la validation/options CORS et le transport SMTP ; migration d'`auth-service` et de `customer-service` vers ce package ; déclaration des paramètres partagés `GLOBAL__CORS_ORIGINS` et `GLOBAL__SMTP_*`; mise à jour des commandes Prisma pour compiler le runtime avant son chargement et du runner e2e auth ; documentation de configuration et registre des protections à renforcer par CDC.
- **Chemins concernés :** `packages/runtime/`, `services/auth-service/`, `services/customer-service/`, `scripts/run-auth-service-e2e.cjs`, `.env.example`, `package.json`, `pnpm-lock.yaml`, `.github/workflows/deploy-planet-host.yml`, `README.md`, `docs/README.md`, `docs/CONFIGURATION-ENVIRONNEMENT.md`, `docs/SECURITE-RENFORCEMENTS-PAR-CDC.md`, `docs/REPRISE-CDC-01-FRONTEND.md`.
- **Références :** ADR-001 §§4–5 ; configuration d'e-mail et sécurité navigateur du CDC-01 ; notifications du CDC-02.
- **Validations exécutées :** `pnpm install --lockfile-only --offline` et `pnpm install --offline` réussis ; `pnpm test:runtime` — 7 tests réussis ; `pnpm --filter @kgpay/runtime lint` et `typecheck` réussis ; `node --test scripts/generate-env.test.cjs` — 7 tests réussis ; tests Jest auth — 11 suites/33 tests réussis ; tests Jest customer — 10 suites/43 tests réussis ; `tsc --noEmit` des deux services réussi ; `nest build` des deux services réussi ; lint des deux services réussi, avec un avertissement existant `unicorn(no-useless-fallback-in-spread)` dans `customer-lifecycle.service.ts` ; JSON des manifests/schémas validé ; `git diff --check` réussi.
- **Non exécuté :** migration/recette sur une base PostgreSQL, livraison réelle SMTP, compilation workspace avec hooks `prebuild` et validation de déploiement. Ces opérations nécessitent la configuration locale ou des secrets d'environnement et n'ont pas été simulées.
- **Points ouverts et suite :** le propriétaire doit migrer les profils GitHub `KG_PAY_APP_ENV` des environnements `test` et `production` vers les clés `GLOBAL__*`, sans partager leurs valeurs. Valider le SMTP, les origines CORS et les migrations dans des environnements autorisés avant déploiement.
