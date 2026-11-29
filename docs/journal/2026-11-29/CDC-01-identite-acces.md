# Journal — 29 novembre 2026 — CDC-01

- **Objectif :** consigner les contrats d'identité/langue nécessaires au raccordement du CDC-02 sans rouvrir la recette CDC-01 V1.
- **Statut :** terminé (mise à jour documentaire ; implémentation du delta à réaliser avec le CDC-02).
- **Résumé :** ajout de `preferredLocale` (`fr`/`en`) à l'identité, de `IdentityLocaleChanged`, et des données minimales attendues dans `IdentityRegistered` et `IdentityContactChanged`. La clôture et la recette CDC-01 sont rapportées comme validées par le porteur du projet ; aucune recette n'a été exécutée pendant cette séance.
- **Chemins modifiés :** `docs/cdc/CDC-01-identite-acces.md`.
- **Exigences/sections :** modèle `USER_IDENTITY`, événements inter-services, API de préférence et IAM-F-27.
- **Validations :** `git diff --check` — réussi ; tests applicatifs non exécutés (contrat documentaire seulement).
- **Points ouverts :** le producteur d'événements et la persistance de la préférence restent à implémenter dans le cadre du raccordement CDC-02.
- **Suite attendue :** mettre à jour `auth-service` et `@kgpay/contracts`, puis tester la synchronisation avec `customer-service`.
