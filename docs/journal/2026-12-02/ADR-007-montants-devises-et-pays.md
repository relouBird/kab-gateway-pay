# ADR-007 — Devise de référence et montants partenaires

- **Date :** 2026-12-02
- **Statut :** principe de référence consigné; représentation `Money` et politique de change restent à valider.
- **Objectif :** préserver la devise native des montants fournis par les partenaires tout en cadrant XAF comme devise de référence.

## Changements

- XAF est la devise de référence demandée par le porteur; cela ne remplace pas la devise effective d'une méthode ou d'un montant fourni par un partenaire.
- Dans le CDC-03, les plafonds et montants restent dans la devise native. Aucun équivalent XAF n'est calculé avant qu'une politique de change soit validée.
- La politique future devra définir le taux, sa source et sa date, le sens, la précision et l'arrondi; le montant source reste conservé.

## Fichiers et exigences concernés

- [ADR-007](../../architecture/ADR-007-montants-devises-et-pays.md) : M6 et points ouverts.
- [CDC-03](../../cdc/CDC-03-referentiel-partenaires-methodes.md) : PAR-F-05, devises et plafonds par devise.

## Validation

- Aucune commande exécutée : arbitrage documentaire uniquement.

## Points ouverts et suite

- Définir la politique de change dans le cœur financier concerné avant tout calcul d'équivalent ou conversion opérationnelle.
- La liste des devises effectivement ouvertes reste à confirmer selon les partenaires et leurs contrats.
