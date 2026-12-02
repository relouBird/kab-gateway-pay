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

---

# CDC-02 — Assurer le dossier courant du client

- **Date :** 2026-12-02
- **Statut :** terminé pour l'implémentation backend locale ; adaptation frontend et recette HTTP restent à faire.
- **Objectif :** permettre au portail client d'obtenir le dossier courant et de réparer de manière idempotente l'absence anormale de dossier, sans créer de client ni contourner les règles de réapplication.

## Changements

- Ajouter `PUT /customers/me/file`, protégé par `customer.self.write`, qui retourne le dossier complet avec le catalogue associé.
- Si l'événement `IdentityRegistered` n'a pas encore créé le client, retourner `EN_PREPARATION` sans créer de client.
- Si un dossier courant existe, le retourner sans en créer un autre.
- Si le client existe sans dossier courant ni historique, créer un dossier `BROUILLON` et l'associer au dernier catalogue publié, s'il existe. L'écriture du dossier et son événement d'historique sont transactionnels.
- Si un historique existe mais qu'aucun dossier n'est courant, retourner `REPAIR_REQUIRED` afin de préserver les règles de rejet, de réapplication limitée et de clôture.
- Utiliser le même verrou advisory par identité que le consommateur d'événements pour sérialiser la réparation et la création issue de l'événement.
- Ajouter le type de réponse partagé, mettre à jour le CDC, le README du service et la collection Postman.

## Chemins concernés

- `services/customer-service/src/customer/customer.controller.ts`
- `services/customer-service/src/customer/customer-lifecycle.service.ts`
- `services/customer-service/src/customer/customer-lifecycle.service.spec.ts`
- `packages/contracts/src/customer.ts`
- `collections/customer-service.postman_collection.json`
- `services/customer-service/README.md`
- `docs/cdc/CDC-02-cycle-de-vie-client.md`

## Exigences concernées

- CDC-02 CUS-F-01, CUS-R-01, CUS-R-03, CUS-R-05 et §§8.2, 9.
- L'endpoint n'élargit aucune permission catalogue et ne permet pas de créer un `CUSTOMER` sans événement d'identité signé.

## Validation

- `pnpm --filter customer-service exec node --experimental-vm-modules ./node_modules/jest/bin/jest.js --runInBand src/customer/customer-lifecycle.service.spec.ts` — 1 suite, 10 tests réussis.
- `pnpm --filter customer-service typecheck` — réussi.
- `pnpm --filter customer-service build` — réussi.
- `pnpm --filter customer-service lint` — réussi ; avertissement préexistant `unicorn(no-useless-fallback-in-spread)` dans une autre portion de `customer-lifecycle.service.ts`.
- Prettier `--check` sur les sources TypeScript, la collection et ce journal, validation JSON de la collection Postman et `git diff --check` — réussis. Les tables préexistantes du CDC et du README ont conservé leur format d'origine.
- La modification frontend et une recette HTTP contre le service démarré ne sont pas incluses dans cette tranche.

## Points ouverts et suite

- Le portail client doit appeler `PUT /customers/me/file` au chargement du dossier, traiter les statuts `EN_PREPARATION` et `REPAIR_REQUIRED`, et utiliser directement le catalogue inclus au dossier retourné.
- Effectuer ensuite une recette HTTP avec un client existant, un client en attente d'événement et un état de données incohérent simulé en environnement local.

---

# CDC-02 — Adaptation frontend à `PUT /customers/me/file`

- **Date :** 2026-12-02
- **Statut :** terminé localement ; recette HTTP et revue visuelle authentifiée non exécutées.
- **Objectif :** faire charger le dossier client par l'opération idempotente du backend, sans appel catalogue réservé au staff.

## Changements

- `customerService.ensureFile()` appelle `PUT /customers/me/file` et remplace `getMe()` + `getFile()`.
- `CustomerFileLayout` utilise directement le dossier et son catalogue renvoyés, puis charge l'historique. `EN_PREPARATION` garde l'état d'attente ; `REPAIR_REQUIRED` affiche un état distinct invitant à contacter le support, sans proposer de recréer le dossier.
- Libellés FR/EN `file.repairTitle` et `file.repairDescription` ; tests adaptés, avec un cas `REPAIR_REQUIRED`.

## Chemins concernés

- `apps/customer-portal/src/services/customerService.ts`
- `apps/customer-portal/src/components/layout/CustomerFileLayout.tsx`
- `apps/customer-portal/src/pages/CustomerFileRoutes.test.tsx`
- `apps/customer-portal/src/i18n/locales/fr.ts`, `en.ts`

## Validation

- `pnpm --filter customer-portal test` — 15 fichiers, 51 tests réussis.
- `pnpm --filter customer-portal typecheck` et `lint` — réussis.

## Points ouverts et suite

- Recette HTTP bout en bout (client existant, en attente d'événement, état incohérent) et revue visuelle responsive.
- Les gates de recette métier (catalogue initial publié, approbation conformité) et de production (protection des documents réels) restent suivies séparément ; la protection atomique de l'affectation concurrente reste à confirmer côté backend.
