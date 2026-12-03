# ADR-006 — Clarification des versions de catalogue

- **Date :** 2026-12-02
- **Statut :** décisions du cycle catalogue consignées; ADR-006 reste proposé et ses points ouverts demeurent.
- **Objectif :** distinguer la version publiée active des brouillons et de la documentation client/API.

## Changements

- Préciser qu'une seule version publiée est active à la fois, et qu'aucune ne l'est avant la première publication.
- Les brouillons peuvent être vides ou copiés depuis une ancienne version; la copie reste modifiable et la source historique immuable.
- La publication de la copie crée un nouveau numéro `catalogVersion`; une édition de brouillon ne change pas la projection active.
- Séparer le versionnement technique du catalogue du versionnement futur de documentation client/API.
- La publication exige deux validations OTP successives : le demandeur confirme la demande, puis une personne distincte approuve et déclenche la publication. La création/édition d'un brouillon n'exige pas cette double validation; la suspension d'urgence reste immédiate.
- `GLOBAL_SUPER_ADMIN` est l'approbateur normal; un `CONFIGURATION_ADMIN` distinct peut approuver si le demandeur est l'unique super-admin.

## Fichiers et exigences concernés

- [ADR-006](../../architecture/ADR-006-distribution-catalogue-partenaires.md) : C1-C3 et C12-C13.
- [CDC-03](../../cdc/CDC-03-referentiel-partenaires-methodes.md) : PAR-F-13/14 et §7.1.

## Validation

- Aucune commande exécutée : arbitrage documentaire uniquement.

## Points ouverts et suite

- Les seuils de fraîcheur et délai de propagation restent à fixer.
- La recette CDC-02 reste une gate avant le développement CDC-03.
