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
