# CDC-03 — Arbitrages initiaux du catalogue partenaires

- **Date :** 2026-12-02
- **Statut :** arbitrages partiels consignés; CDC-03 reste un brouillon à valider.
- **Objectif :** préciser le sens des versions de catalogue, le brouillon de catalogue et les devises avant la recette CDC-02 et le développement du Cœur 3.

## Décisions consignées

- Les méthodes du catalogue seront visualisées par catégories Mobile Money, Card et QR Code; le CDC-03 distingue provisoirement famille de paiement et mode de présentation, QR pouvant recouvrir une méthode Mobile Money.
- Une version de catalogue représente une photographie de l'ensemble partenaires, méthodes et capacités. Une seule version publiée est active à la fois; avant la première publication, aucune ne l'est.
- Un brouillon peut être créé vide ou à partir d'une ancienne version. La copie peut être modifiée; la source historique reste immuable. Un brouillon vide n'est pas publiable.
- La publication d'un brouillon crée une nouvelle `catalogVersion` monotone, même si son contenu provient d'une version historique. Les versions de catalogue ne sont pas des versions de documentation client/API.
- Créer ou modifier un brouillon ne demande pas d'approbation. Pour publier, le demandeur confirme sa demande par OTP e-mail, puis une identité distincte l'approuve avec son propre OTP; la seconde validation publie. `GLOBAL_SUPER_ADMIN` approuve normalement; si le demandeur est l'unique super-admin, un `CONFIGURATION_ADMIN` distinct peut approuver. L'auto-approbation est interdite.
- XAF est la devise de référence. Les montants et plafonds déclarés par les partenaires restent dans leur devise native. Le CDC-03 ne calcule pas d'équivalent XAF; une conversion attend une politique de change validée.

## Documents concernés

- [CDC-03](../../cdc/CDC-03-referentiel-partenaires-methodes.md) : périmètre, approbation, versionnement, modèle conceptuel et décisions.
- [ADR-006](../../architecture/ADR-006-distribution-catalogue-partenaires.md) : état publié unique et versionnement technique.
- [ADR-007](../../architecture/ADR-007-montants-devises-et-pays.md) : XAF de référence et préservation de la devise native.

## Points encore ouverts

- La liste des partenaires, capacités, pays et devises réellement ouverts reste à confirmer par contrat et qualification.
- La politique de change, dont les taux, leur source et les règles d'arrondi, reste à définir avant toute conversion.
- Préciser si « visible par les clients » vise le portail KG Pay ou une future API publique; cette dernière reste hors du premier incrément dans ADR-002 D6.
- Les autres points ouverts du CDC-03 et ADR-006 restent à arbitrer.
- La vision de checkout hébergé configurable est conservée séparément dans [la note future](../../PISTE-CHECKOUT-MARCHAND.md); elle ne fait pas entrer son implémentation dans le CDC-03.
- La recette CDC-02 (porte G1) précède toujours le développement du CDC-03. Les validations de code/documentation ne remplacent pas cette recette.

## Validation

- Aucune commande exécutée : arbitrage documentaire uniquement.
