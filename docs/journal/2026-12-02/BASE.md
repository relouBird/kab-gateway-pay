# BASE — Note de cadrage future du checkout hébergé

- **Date :** 2026-12-02
- **Statut :** idée documentée pour cadrage ultérieur; aucune décision d'architecture ni implémentation.
- **Objectif :** conserver la vision d'une page de checkout configurée par un client/marchand et marquer ses dépendances inter-cœurs.

## Changements

- Création de [PISTE-CHECKOUT-MARCHAND.md](../../PISTE-CHECKOUT-MARCHAND.md) avec les distinctions checkout/webhook, le flux de demande et de publication, la question du slug et de la destination des fonds.
- La note indique que le profil marchand n'est pas couvert par le CDC-02 actuel, que le catalogue du CDC-03 ne porte que les méthodes partenaires et que le checkout relèverait plutôt du cœur paiement, sous réserve d'arbitrage.
- Le CDC-03 mentionne les catégories visuelles demandées (Mobile Money, Card, QR Code) tout en séparant provisoirement famille de paiement et mode de présentation.

## Fichiers et références concernés

- [PISTE-CHECKOUT-MARCHAND.md](../../PISTE-CHECKOUT-MARCHAND.md)
- [CDC-03](../../cdc/CDC-03-referentiel-partenaires-methodes.md), §§2, 4.5, 5, 7.4 et 10.
- [CDC-02](../../cdc/CDC-02-cycle-de-vie-client.md), §2 : entreprises et plusieurs utilisateurs par client actuellement hors périmètre.

## Validation

- Aucune commande exécutée : documentation uniquement.

## Points ouverts et suite

- Confirmer le profil client/marchand et les rôles avant de modifier le CDC-02.
- Cadrer slug, page hébergée et opérations de paiement dans le CDC-05; distinguer les webhooks partenaires et marchands.
- Arbitrer la destination des fonds avant de spécifier ce paramètre dans une configuration client.
