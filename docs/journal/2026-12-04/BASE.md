# Journal — Embarquement agent frontend KG Pay

- **Date :** 2026-12-04
- **Statut :** en cours (phase de prise de connaissance ; aucune modification de code)
- **Objectif :** documenter mon arrivée comme **agent frontend** KG Pay et
  consigner le récapitulatif de mes pensées après lecture de la documentation,
  conformément à l'ordre de lecture imposé par `AGENTS.md` (au plus tard : ADR-002,
  référentiel v0.3 et CDC du cœur concerné pour toute tâche frontend).

## Récapitulatif des pensées — état du frontend

### Rôle et posture

- Les exigences d'interface **et** backend d'un même cœur vivent dans **un seul CDC** ;
  aucune création de « CDC frontend » global (ADR-002 D1).
- Le navigateur n'est **jamais** une frontière d'autorisation : identité, permissions,
  propriété de ressource et règles métier sont contrôlées par les services backend.
- Deux surfaces distinctes : `apps/customer-portal` (espace client) et
  `apps/staff-portal` (back-office) — décision confirmée (ADR-002 D2).

### Stack et conventions

- React 19, Vite, React Router, Zustand, react-i18next, Axios, Yup, Vitest + Testing
  Library ; polices locales (Fontsource) ; identité visuelle KG Pay. Migration des
  styles vers Tailwind **en cours** (décision du 3 décembre 2026) : les classes vont
  dans les composants, le reset global Tailwind n'est pas activé pendant la migration.
- Structure de dossiers de référence (`nexus-gate-web`) reprise : `components`,
  `composables`, `services`, `stores`, `routes`, `types`. Vérifiée dans
  `apps/customer-portal/src` (`components`, `composables`, `config`, `i18n`, `pages`,
  `routes`, `services`, `stores`, `test`).
- Packages partagés techniques : `@kgpay/contracts/transport` (schémas Yup + types de
  transport), `@kgpay/ui` (composants de présentation, sans règle métier ni appel
  HTTP), `@kgpay/common` (helpers, dont TanStack Query côté interface). Aucune entité
  Prisma ni règle métier dans les packages partagés.

### Client HTTP et session

- Fabrique `createHttpClient` : **une instance Axios par service** (`authApi`,
  `customerApi`, `partnerApi` côté staff), `baseURL` par environnement, créée une seule
  fois. Authentification **explicite** par appel, jamais déduite d'une sous-chaîne
  d'URL. Aucune journalisation de payload, de token, d'OTP ou de mot de passe (ADR-002
  D11, §3.1 ; ADR-005 F1).
- Session : access token **en mémoire**, refresh token en cookie `HttpOnly` + CSRF ;
  cookies distincts CUSTOMER/STAFF sélectionnés par `X-KGPay-Portal` (ADR-002 D12).
  Un seul rejeu après refresh sur 401 (single-flight + `navigator.locks`).
- Variables frontend publiques : pattern `GLOBAL__VITE_*`, filtrées par schéma de
  portail (`VITE_AUTH_API_URL`, `VITE_CUSTOMER_API_URL`, `VITE_PARTNER_API_URL` côté
  staff) ; jamais de secret dans une `VITE_*`.

### Points frontend importants déjà cadrés (à ne pas réinventer)

- **ADR-002 :** D3 (contrats partagés), D7 (pages introuvable/hors-ligne/rétabli,
  Service Worker = shell statique uniquement), D8 (FR/EN, responsive, montants sans
  flottant), D9 (fenêtre d'annulation de 2 secondes avant envoi HTTP), D11/D12.
- **ADR-005** (statut « Proposé, à valider ») : F1-F13 — TanStack Query (F4), critère
  d'extraction vers `packages/ui` (F2), premier lot partagé (F3 : `ThemeProvider`,
  vues d'état, `StatusBadge`, `Timeline`, `ConfirmDialog`, `useCancelableAction`) ;
  trois états distincts identité/dossier/activation (F5) ; téléversement et affichage
  de pièces (F6/F7) ; brouillon avec version/409 (F8) ; actions annulables limitées à
  la suppression d'une pièce en brouillon (F9) ; step-up `customer-decision` (F10) ;
  rafraîchissement des statuts au focus/intervalle (F12) ; Playwright dans `e2e/` (F13).
- **ADR-007 :** montant = `{ amountMinor: "<entier en chaîne>", currency }` ; un module
  de formatage/analyse **sans nombre flottant** côté interface (M8).

### État des cœurs côté frontend

- **Cœur 1 (CDC-01) :** clôturé/testé (déclaré par le porteur). Les deux portails
  couvrent les parcours d'identité (OTP e-mail, sessions, administration staff).
  `GET /auth/me` absent — l'e-mail courant n'est pas affichable (point ouvert).
- **Cœur 2 (CDC-02) :** dossier client 2A + activation 2B livrés en code dans les deux
  portails ; **la recette métier et les gates restent distinctes de l'implémentation**.
  Le catalogue initial attend l'approbation conformité ; documents réels bloqués.
- **Cœur 3 (CDC-03) :** interface Catalogue (staff-portal) et carte « Activation »
  (customer-portal, en consultation seule) livrées localement, **non commitées** ; la
  **gate G1 reste non franchie** (pas de PR vers `dev` sans accord explicite du porteur).
- **Cœur 4 (CDC-04) :** document en cours de rédaction sur la branche courante
  (`docs/cdc-04-close-decisions`), avec `ADR-008` (mappings déclaratifs, secrets
  chiffrés, moteur `@kgpay/integration-kit`).

## Documents lus (ordre de lecture)

- `README.md` (racine), `AGENTS.md`, `docs/README.md`
- `docs/KG Pay – Core Business Version-0.3.md` (vision, frontières, RP, §6.1)
- `docs/architecture/ADR-001` à `ADR-008`
- `docs/cdc/CDC-01-identite-acces.md`, `docs/cdc/CDC-02-cycle-de-vie-client.md`
- Journaux récents : `2026-12-03/BASE.md`, `2026-12-03/CDC-02-cycle-de-vie-client.md`,
  `2026-12-03/CDC-03-interface-catalogue-staff-portal.md`,
  `2026-12-01/CDC-02-catalogue-builder-frontend.md`

## Validations

- Aucune commande exécutée — raison : phase de seule documentation, aucune modification
  de code ni de contrats. Les validations (`lint`, `typecheck`, `test`, `build`) seront
  lancées lors de la première tâche frontend réelle, avec les scripts les plus étroits
  couvrant la modification.

## Points ouverts / vigilance

- Travail **non commité** présent sur la branche `docs/cdc-04-close-decisions`
  (fichiers frontend `customer-portal`/`staff-portal`, `PLANETHOSTER-MIGRATION-TEST.md`,
  et fichiers non suivis `ADR-008`, `CDC-04`, `RECETTE-03`) : je ne dois ni l'écraser
  ni l'annuler sans instruction du porteur.
- ADR-005 reste « Proposé » : TanStack Query, `packages/ui` et leurs critères attendent
  validation avant d'être considérés comme décisions.
- `GET /auth/me` manquant : à traiter (recommandation du CDC-02 §12.1 = copie de contact
  du cœur 2, sans nouvel endpoint).
- Accessibilité cible WCAG 2.2 AA évoquée côté catalogue, non auditée.

## Suite attendue

- Recevoir une première tâche frontend précise (identifiants CDC/RP/ADR), puis lire le
  CDC du cœur concerné et le code existant avant de changer quoi que ce soit.
- Journaliser chaque tâche dans `docs/journal/YYYY-MM-DD/<CDC|ADR|BASE>.md` selon la
  règle `AGENTS.md` §8.

## Design — pourquoi on ne peut pas réduire un bouton

Le système de boutons partagé impose une **hauteur et une largeur minimales
d'accessibilité**, qui gagnent sur les utilitaires de taille ordinaires :

- `packages/ui/src/styles/tokens.css` : `--kg-control-h: 3.25rem` (52 px) et
  `--kg-target-min: 3rem` (48 px, « cible tactile minimale »).
- `tailwind-theme.css` les expose en utilitaires `min-h-control` (min-height 52 px),
  `min-h-target` et `min-w-target` (48 px).
- `recipes.ts` applique `min-h-control` dans `buttonBase` et `min-w-target` dans
  `buttonClass` : tout `Button`/`ClassicButton` reçoit donc ces minima.

Résultat : un `h-9`, `py-1` ou `text-sm` ne suffit pas, car `min-height` écrase la
hauteur. Pour réduire il faut **surcharger volontairement** avec le suffixe `!`
(important), comme le fait déjà `accountClasses.ts` :
`compactButtonClass = "min-h-10! px-4! text-sm!"` (40 px). Descendre sous ~44/48 px
rompt la cible tactile WCAG 2.2 : c'est un arbitrage à faire exprès, pas un oubli.