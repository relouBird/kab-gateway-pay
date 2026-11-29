# Journal — 29 novembre 2026 — ADR-003

- **Objectif :** enregistrer le choix du transport d'événements nécessaire à l'implémentation du CDC-02.
- **Statut :** terminé (décisions V1 consignées ; évolution de compatibilité différée).
- **Résumé :** HTTP signé HMAC, livraison au moins une fois, inbox idempotente, ordre séquentiel par agrégat (E7 confirmé par le porteur), tolérance d'horloge de 5 minutes, jusqu'à 10 tentatives et backoff configurable de 1 seconde à 15 minutes. Les événements `DEAD` sont consultables et rejouables par commande opérateur sans changer leur `eventId` ; aucun tableau de bord n'est requis en 2A. RabbitMQ reste une évolution future.
- **Chemins modifiés :** `docs/architecture/ADR-003-transport-evenements-inter-services.md`.
- **Exigences/sections :** E1–E9 et §6.
- **Validations :** `git diff --check` — réussi ; tests applicatifs non exécutés (décision d'architecture seulement).
- **Points ouverts :** définir la compatibilité des versions avant tout changement cassant ; valider la capacité d'hébergement/supervision à la recette d'infrastructure.
- **Suite attendue :** implémenter outbox, relay HTTP, signature et inbox avec tests de rejeu et d'idempotence.
