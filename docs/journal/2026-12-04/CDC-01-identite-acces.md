# Journal — CDC-01 Page d'accueil du personnel (parité visuelle avec l'espace client)

- **Date :** 2026-12-04
- **Statut :** terminé pour le code et les validations locales ; vérification visuelle
  navigateur et recette non exécutées.
- **Objectif :** donner au portail personnel une page d'atterrissage aussi soignée que
  celle du client (carte héro verte, marque convergente, tuiles d'accès), sans inventer
  de donnée ni de parcours.

## Changements

- Nouvelle `StaffHomePage` calquée sur la `HomePage` client : `PageTitle`, carte héro
  (`balanceCardClass` + `ConvergenceLines` + `StatusBadge` « Session active »), lien
  d'action dans la carte, puis grille de tuiles d'accès.
- Les tuiles et le lien d'action sont conditionnés par les rôles/permissions **réels**
  (mêmes gardes que `StaffLayout`) : `Administration` (`GLOBAL_SUPER_ADMIN`), `Dossiers
  clients` (`customer.file.read`), `Catalogues clients` (`customer.catalog.read`),
  `Catalogue partenaires` (`partner.catalog.read`) et `Mes sessions` (toujours).
- Route `/` ajoutée au `StaffLayout` ; après connexion OTP, le personnel atterrit sur `/`
  au lieu de `/admin` ou `/my-sessions` (garde `PublicOnly` incluse).
- Clés i18n FR/EN ajoutées (`staffHome.*`).

## Fichiers modifiés

- `apps/staff-portal/src/pages/StaffHomePage.tsx` (nouveau)
- `apps/staff-portal/src/pages/StaffHomePage.test.tsx` (nouveau)
- `apps/staff-portal/src/routes/appRoutes.tsx`
- `apps/staff-portal/src/components/layout/guards.tsx`
- `apps/staff-portal/src/pages/auth/MfaPage.tsx`
- `apps/staff-portal/src/i18n/locales/fr.ts`, `apps/staff-portal/src/i18n/locales/en.ts`

## Exigences / sections concernées

- CDC-01 §4.6, §8.10/§8.11, IAM-F-22 et IAM-F-23 (interface personnel, bilingue,
  responsive) ; ADR-002 D2/D7/D9 ; recettes réutilisées d'ADR-005 (déjà implémentées côté
  client). Aucune donnée métier, endpoint ni état financier inventés.

## Validations réellement exécutées

- `pnpm --filter staff-portal test` — 14 fichiers, 38 tests réussis (dont 3 nouveaux).
- `pnpm --filter staff-portal typecheck` — réussi.
- `pnpm --filter staff-portal lint` — 0 avertissement, 0 erreur.
- `git diff --check` (fichiers modifiés) — réussi.

## Points ouverts

- `FeatureTile`/`ArrowIcon` sont dupliqués entre les deux portails : extraction vers
  `packages/ui` possible selon ADR-005 F2/F3, à valider (non faite ici pour rester ciblé).
- Redirection `RequireAdmin` des non-admins conservée vers `/my-sessions` (inchangé).
- Vérification visuelle navigateur (320 px et desktop) et recette non exécutées.

## Suite attendue

- Contrôle visuel des deux tailles d'écran et des deux thèmes, puis recette si demandé.