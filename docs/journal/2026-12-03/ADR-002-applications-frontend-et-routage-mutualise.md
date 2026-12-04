# Journal — ADR-002 : configuration frontend

**Statut : terminé.**

Objectif : signaler dans `docs/architecture/ADR-002-applications-frontend-et-routage-mutualise.md`
que les noms de variables des sections historiques 11 et 12 ont été remplacés
par `GLOBAL__VITE_*`, conformément à ADR-001 §5.

Validation : `node --test scripts/generate-env.test.cjs` — 9 tests réussis.
Suite : migrer les profils selon le guide de configuration ; aucune modification
du statut global de l'ADR ni déploiement effectué.

## Migration Tailwind

- **Date :** 2026-12-03.
- **Statut :** en cours ; migration complète non terminée.
- **Objectif :** déplacer les styles des deux portails et des composants partagés dans leurs classes Tailwind, en conservant en CSS les formes et fonds graphiques de l'authentification, selon la décision du porteur. Préserver thèmes, adaptation mobile et accessibilité (ADR-002 D7/D8 ; CDC-01 IAM-F-22/23, CDC-02 CUS-F-23/24, CDC-03 PAR-F-18).
- **Changements :** ajout de Tailwind et du plugin Vite dans les deux applications, sans reset global ; scan des composants partagés ; migration de `PageTitle`, `StatusBadge` et des styles propres au sélecteur d'images du catalogue. Les feuilles CSS restantes restent actives.
- **Fichiers modifiés :** manifests et configurations Vite des deux portails, `pnpm-lock.yaml`, `apps/customer-portal/src/main.tsx` et `tailwind.css`, `apps/staff-portal/src/main.tsx`, `tailwind.css`, `features/catalog/MediaPage.tsx` et `catalog.css`, `packages/ui/src/components/PageTitle.tsx`, `StatusBadge.tsx`, `packages/ui/src/styles/components.css`, `README.md`, `docs/architecture/ADR-002-applications-frontend-et-routage-mutualise.md` et ce journal.
- **Validations :** builds des deux portails réussis ; tests `customer-portal` 37/37, `staff-portal` 35/35 et `@kgpay/ui` 6/6 ; lint et typecheck des trois workspaces réussis. Vérification navigateur des classes de badge dans chaque portail et du sélecteur d'image sur une reproduction isolée à 320, 360, 600, 840, 1120 et 1366 px, sans débordement horizontal. Les builds signalent un avertissement de taille des bundles JavaScript ; aucune recette visuelle authentifiée complète n'a été exécutée.
- **Points ouverts :** la majorité des composants et feuilles CSS ne sont pas encore migrés ; les classes existantes et les règles globales restent nécessaires. Le rendu et les interactions des autres écrans n'ont pas encore été comparés avant/après migration.
- **Suite attendue :** migrer progressivement les composants partagés et les écrans restants, retirer leurs styles devenus inutiles, puis vérifier les deux thèmes, les tailles d'écran, le clavier et les parcours authentifiés avant de déclarer la migration complète.
