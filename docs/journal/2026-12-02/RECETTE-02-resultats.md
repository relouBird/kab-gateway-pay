# RECETTE-02 — Résultats de la porte G1

- **Date :** 2026-12-02
- **Statut :** G1 bloquée — les validations automatisées disponibles passent, mais les critères métier et manuels ne sont pas tous exécutés.
- **Objectif :** vérifier les prérequis locaux du passage au développement CDC-03 et consigner les validations réellement exécutées.
- **Testeur :** Copilot SDK

## Résultats automatisés

| Validation                              | Résultat                                                                                                                                                                           |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm exec turbo run test --force`      | Réussi sans cache : 173 tests réussis, 0 échec, sur les packages et applications ayant un script `test`.                                                                           |
| `pnpm exec turbo run build --force`     | Réussi sans cache : 7 tâches. Vite signale des bundles JavaScript supérieurs à 500 kB pour les deux portails.                                                                      |
| `pnpm exec turbo run lint --force`      | Réussi sans cache : 7 tâches, 0 erreur. Un avertissement `unicorn(no-useless-fallback-in-spread)` dans `services/customer-service/src/customer/customer-lifecycle.service.ts:855`. |
| `pnpm exec turbo run typecheck --force` | Réussi sans cache : 10 tâches.                                                                                                                                                     |

Ces commandes valident les scripts existants, pas l'intégralité des scénarios P0 de RECETTE-02.

## Intégration locale et scénarios non exécutés

- `pnpm db:auth-service:migrate:status` et `pnpm db:customer-service:migrate:status` ont confirmé les cibles locales `kgpay_auth` et `kgpay_customer`. Après autorisation du porteur, chaque base dédiée a été réinitialisée avec `migrate reset --force`, puis `migrate deploy` a été exécuté deux fois : toutes les migrations ont réussi et les deux rejeux n'ont détecté aucune migration en attente (**RC2-801 PASS**).
- Les deux services ont démarré ; `GET /health` a répondu `{"status":"ok"}` pour `auth-service` et `customer-service` (**fumée RC2-003 PASS**). Les processus ont ensuite été arrêtés. Aucun parcours complet ni scénario navigateur des portails n'a été exécuté.
- `pnpm test:e2e:auth-service:isolated` et `pnpm test:e2e:auth-service:maildev` ont échoué avant l'exécution des tests : Jest ne peut pas charger `@nestjs/common` ESM depuis `@kgpay/runtime/dist/mailer.js` via un `require` CommonJS. Dans les deux cas, le schéma e2e isolé a été supprimé par le runner. **Aucun test métier n'a été exécuté par ces suites.**
- Le parcours OTP réel via Maildev n'est donc pas validé. Les scénarios P0 manuels, les contrats interservices RC2-802/803, la résilience d'outbox/transport (RC2-105, 110 à 112, 603) et la mesure du délai de livraison restent non exécutés.
- Les ADR-006 et ADR-007 ne sont pas validés par le porteur ; aucune approbation manquante n'est présumée.
- Le critère RC2-805 mentionne `@kgpay/common` et `packages/ui`, absents du périmètre Turbo courant (7 workspaces : `@kgpay/auth-guard`, `@kgpay/contracts`, `@kgpay/runtime`, `auth-service`, `customer-service`, `customer-portal`, `staff-portal`). Le plan de recette doit clarifier ces références avant de certifier ce critère.

## Décision G1

**NON CONFORME / BLOQUÉE.** Les tests unitaires, builds, lint, typecheck, RC2-801 et la fumée de santé passent. Les suites e2e restent bloquées par leur chargement ESM/Jest, et les conditions §13.2 de RECETTE-02 ne sont pas démontrées : couverture P0 complète, RC2-802/803, résilience, délai de propagation, approbations documentaires et mise à jour du CDC-02 restent à traiter.

La porte G1 n'autorise donc pas encore le démarrage du développement CDC-03 ni la création de sa PR vers `dev`.

## Documents et exigences concernés

- [RECETTE-02](../../recipe/RECETTE-02-cycle-de-vie-client.md), §§2, 12, 13.2 et 14.2.
- CDC-02 §11 ; exigences globales de recette et critères RC2-802, RC2-803 et RC2-805.
- Fichier créé : `docs/journal/2026-12-02/RECETTE-02-resultats.md`.

## Points ouverts et suite attendue

1. Corriger la compatibilité ESM/Jest du runner e2e puis rejouer les parcours isolés et Maildev.
2. Démarrer les portails dans l'environnement de recette et exécuter/consigner les scénarios P0 manuels et intégrés.
3. Exécuter les contrats RC2-802/803, les tests de résilience et mesurer le délai d'événement.
4. Clarifier RC2-805 et obtenir les validations documentaires requises, notamment celles des ADR-006/007.
5. Réévaluer G1 uniquement après mise à jour du CDC-02 et complétion des preuves de recette.

## Validation de cette entrée

- `pnpm exec prettier --check docs/journal/2026-12-02/RECETTE-02-resultats.md` — réussi.
- `git diff --check` — réussi pour les changements suivis (la nouvelle entrée, non suivie, est contrôlée par Prettier).
- Réinitialisations limitées aux deux bases de recette dédiées, après autorisation explicite ; aucun secret n'est consigné dans ce journal.
