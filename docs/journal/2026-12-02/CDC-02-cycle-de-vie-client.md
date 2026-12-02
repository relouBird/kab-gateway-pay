# CDC-02 — Ergonomie des parcours client et staff

- **Date :** 2026-12-02
- **Statut :** changements frontend terminés localement ; revue visuelle authentifiée et validation backend non exécutées.
- **Objectif :** rendre les confirmations, retours de succès, versions de catalogue et affectations de dossier plus explicites dans les deux portails.

## Changements

- Remplacer les succès intégrés au contenu par des notifications temporaires accessibles en haut à droite, retirées après cinq secondes.
- Ajouter des dialogues de confirmation accessibles pour soumettre le dossier client, créer une nouvelle demande après rejet, et confirmer les actions staff de complément et de décision ; conserver le step-up existant.
- Afficher d’abord la liste des versions du catalogue staff ; le détail n’est chargé qu’après sélection explicite.
- Mettre en évidence la prise en charge du dossier staff avec un bouton d’affectation manuelle ou de reprise, et demander une confirmation lorsqu’une action est demandée par un agent auquel le dossier n’est pas affecté.
- Respecter la décision du CDC-02 §10 : **aucune affectation automatique à l’ouverture**. L’affectation reste manuelle ; les permissions et décisions d’autorisation restent vérifiées par le backend.
- Ajouter les libellés français/anglais manquants, notamment `customerFiles.assignToMe`.

## Fichiers concernés

- `apps/customer-portal/src/components/layout/CustomerFileLayout.tsx`
- `apps/customer-portal/src/components/ui/ConfirmationDialog.tsx`, `ConfirmationDialog.css`, `ToastNotice.tsx`, `ToastNotice.css`, `ToastNotice.test.tsx`
- `apps/customer-portal/src/pages/CustomerFilePage.tsx`, `CustomerFileReviewPage.tsx`, `CustomerFileRoutes.test.tsx`
- `apps/customer-portal/src/i18n/locales/fr.ts`, `en.ts`
- `apps/staff-portal/src/components/ui/ConfirmationDialog.tsx`, `ConfirmationDialog.css`, `ToastNotice.tsx`, `ToastNotice.css`, `ToastNotice.test.tsx`
- `apps/staff-portal/src/features/customers/CustomerCatalogPage.tsx`, `CustomerCatalogPage.test.tsx`, `CustomerFileReviewPage.tsx`, `CustomerFileReviewPage.test.tsx`, `customerFiles.css`
- `apps/staff-portal/src/services/customerService.ts`, `customerService.test.ts`
- `apps/staff-portal/src/i18n/locales/fr.ts`, `en.ts`

## Exigences concernées

- CDC-02 §4.2 (confirmation de soumission), §4.3 et §4.7 (examen, décisions, confirmations et step-up), §4.5 (nouvelle demande après rejet), §8.8 (édition des catalogues).
- `CUS-F-10`, `CUS-F-13`, `CUS-F-27`.
- CDC-02 §10 : décision d’affectation manuelle conservée ; aucune décision métier ni règle backend n’est modifiée par cette tranche.

## Validation

- `pnpm --filter customer-portal test -- src/pages/CustomerFileRoutes.test.tsx src/components/ui/ToastNotice.test.tsx` — 2 fichiers, 11 tests réussis.
- `pnpm --filter staff-portal test -- src/features/customers/CustomerCatalogPage.test.tsx src/features/customers/CustomerFileReviewPage.test.tsx src/components/ui/ToastNotice.test.tsx src/services/customerService.test.ts` — 4 fichiers, 13 tests réussis.
- `pnpm --filter customer-portal typecheck` et `pnpm --filter staff-portal typecheck` — réussis.
- `pnpm --filter customer-portal lint` et `pnpm --filter staff-portal lint` — réussis sans avertissement.
- Builds production des deux portails avec des URL locales factices `http://localhost:3000` et `http://localhost:3001` — réussis ; l’avertissement Vite sur les bundles JavaScript de plus de 500 kB demeure.
- Prettier `--check` sur les fichiers modifiés et `git diff --check` — réussis.
- Revue visuelle dans un navigateur avec session authentifiée — non exécutée : aucun environnement local authentifié connecté aux services n’était disponible.

## Points ouverts et suite

- Le frontend relit l’affectation avant d’appeler `assignToSelf`, mais l’endpoint backend ne compare pas explicitement l’affectation attendue lors de la mutation. Le backend doit confirmer la prise en charge concurrente atomiquement afin d’éviter qu’un état d’affectation changeant entre la lecture frontend et la mutation soit remplacé sans consentement correspondant.
- Vérifier ce comportement avec l’agent backend et effectuer une revue visuelle responsive des deux parcours dans un environnement local authentifié.
