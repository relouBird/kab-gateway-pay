# Journal — CDC-03 Interface Catalogue (staff-portal) et activation (customer-portal)

**Statut : en cours (frontend livré localement, non commité).**

## Autorisation et périmètre

- Dérogation frontend du porteur ; **la gate G1 (CDC-02) reste non franchie** : aucune PR vers `dev` sans nouvel accord explicite.
- Le backend reste l'autorité (permissions, validations, règles métier) ; la visibilité UI n'est pas une autorisation.
- Hors périmètre : rejet, annulation et abandon de brouillon (non permis par le backend, les demandes expirent), checkout marchand, webhooks clients, liens de paiement.

## Changements

- `packages/common` (TanStack Query autorisé ici) et `packages/ui` (sans TanStack Query) : code mutualisé des deux portails.
- `apps/staff-portal` : bloc de navigation « Catalogue Partenaires » (dropdown) et pages Actif, Versions (liste/détail en lecture seule), Brouillons, Éditeur (copie via `sourceVersion`, 409 géré), Approbations (deux step-up), Historique (journal d'audit), Médias. Traductions FR/EN (`catalog.fr.ts`/`catalog.en.ts`), CSS responsive, client HTTP `partnerApi` dédié.
- `apps/customer-portal` : la carte « Activation » constate seulement l'état (`GET /customers/me/activations`) ; aucune demande d'activation côté client.
- `packages/contracts/src/partner.ts` : types de réponse partner. `partner-service` : `toDraftResponse` renvoie `restrictions`.
- Nouvelle variable : `VITE_PARTNER_API_URL__STAFF_PORTAL` (`.env.example`, `env.schema.json`).

## Décisions et limites

- QR Code : le contrat n'a qu'un seul `type` ; l'UI ne déduit jamais la famille depuis QR (limite explicite, évolution de contrat à arbitrer).
- Montants : `Money` du contrat (`amountMinor` + devise native), sans flottant ni conversion.
- Accessibilité : WCAG 2.2 AA comme **cible**, non auditée.
- ADR-005/006/007 restent « Proposé ».

## Validations

- staff-portal : typecheck, lint, 33 tests (dont 10 nouveaux) OK ; `pnpm run build` OK avec `VITE_PARTNER_API_URL__STAFF_PORTAL` défini (échoue sinon, comportement attendu).
- customer-portal : typecheck, lint, 34 tests OK, build OK.
- Tests backend et recette RECETTE-03 : non exécutés (demande du porteur / G1 non franchie).

## Points ouverts et suite attendue

- Séparer famille et présentation (QR) dans le contrat.
- `restrictions` visibles seulement dans l'éditeur (absentes des snapshots actifs).
- Doublons de types de versions dans `partner.ts` à nettoyer.
- Audit WCAG, levée de G1, puis PR vers `dev`.
