# CDC-02 — Builder visuel du catalogue côté personnel

- **Date :** 2026-12-01
- **Statut :** terminé pour l’interface et les validations locales ; aucune publication de catalogue ni recette métier exécutée.
- **Objectif :** rendre l’édition des brouillons de catalogue utilisable sans modifier directement du JSON.

## Changements

- Remplacer les zones JSON par des éditeurs ligne par ligne pour les champs du formulaire, les pièces justificatives et les motifs de rejet.
- Éditer les libellés de champs, choix, pièces et motifs en français et en anglais ; gérer types, options, règles de longueur, caractère obligatoire, archivage, formats de pièce et détail de rejet.
- Conserver `OTHER`, exiger au moins un choix pour les types de réponse concernés et empêcher le retrait d’une pièce encore référencée par un champ `FILE`.
- Mettre à jour immédiatement l’état structuré du brouillon à chaque modification, puis enregistrer les tableaux avec le client API existant.
- Ajouter un aperçu du formulaire bilingue ; les versions publiées restent visibles en lecture seule et la publication conserve le step-up `customer-decision`.
- Prévenir la perte accidentelle de modifications non enregistrées lors du changement de version ou de la création d’un autre brouillon.

## Chemins concernés

- `apps/staff-portal/src/features/customers/CustomerCatalogPage.tsx`
- `apps/staff-portal/src/features/customers/CustomerCatalogPage.test.tsx`
- `apps/staff-portal/src/features/customers/components/CustomerCatalogFieldsEditor.tsx`
- `apps/staff-portal/src/features/customers/components/CustomerCatalogDocumentsEditor.tsx`
- `apps/staff-portal/src/features/customers/components/CustomerCatalogRejectionReasonsEditor.tsx`
- `apps/staff-portal/src/features/customers/components/CustomerCatalogTranslations.tsx`
- `apps/staff-portal/src/features/customers/components/CustomerCatalogPreview.tsx`
- `apps/staff-portal/src/features/customers/components/CustomerCatalogJsonEditor.tsx` (supprimé)
- `apps/staff-portal/src/features/customers/customerFiles.css`
- `apps/staff-portal/src/i18n/locales/fr.ts`
- `apps/staff-portal/src/i18n/locales/en.ts`

## Exigences concernées

- CDC-02 §7.3–7.5, §8.8 et §10 ; `CUS-F-27`.
- Les contrats HTTP et les routes backend restent inchangés. Le serveur demeure responsable de la validation, des permissions, de l’immutabilité et du step-up.
- Le catalogue initial reste un brouillon ; ce builder ne vaut pas approbation conformité et n’active pas de formulaire client.

## Validation

- `pnpm --filter staff-portal test -- src/features/customers/CustomerCatalogPage.test.tsx` — tests ciblés réussis.
- `pnpm --filter staff-portal test` — 11 fichiers et 22 tests réussis.
- `pnpm --filter staff-portal lint` et `pnpm --filter staff-portal typecheck` — réussis.
- `pnpm --filter staff-portal build` avec des URLs locales non secrètes — réussi ; avertissement Vite conservé pour un chunk supérieur à 500 kB.
- Prettier `--check` sur les fichiers frontend/doc concernés — réussi ; `git diff --check` — réussi.

## Points ouverts et suite

- La recette avec un catalogue approuvé par la conformité reste à exécuter.
- L’aperçu visuel a une couverture de tests composants ; aucun contrôle navigateur manuel multi-résolutions n’a été réalisé dans cette tâche.
