# Journal — CDC-01 : configuration frontend

**Statut : terminé.**

Objectif : actualiser le nom de configuration staff dans
`docs/cdc/CDC-01-identite-acces.md` §8.11 et
`docs/REPRISE-CDC-01-FRONTEND.md` après mutualisation des variables publiques
des portails. Les règles et la recette CDC-01 ne changent pas.

Validations : `pnpm --filter customer-portal run test` — 34 tests réussis ;
`pnpm --filter staff-portal run test` — 33 tests réussis.
Suite : migrer les profils et aligner les paramètres frontend avec le backend.
