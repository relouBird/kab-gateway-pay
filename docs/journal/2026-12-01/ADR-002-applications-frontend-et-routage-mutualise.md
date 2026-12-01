# ADR-002 — Opérations de migration sur PlanetHoster

- **Date :** 2026-12-01
- **Statut :** documentation corrigée.
- **Objectif :** garder cohérentes les instructions d'exploitation liées au déploiement.
- **Changement :** remplacer la référence à une commande Prisma depuis le clone source par le runtime empaqueté, qui contient les dépendances nécessaires pour charger `@kgpay/runtime`.
- **Fichier :** `docs/architecture/ADR-002-applications-frontend-et-routage-mutualise.md`.
- **Validation :** inspection du chemin de chargement de Prisma Config et des dépendances du runtime. Tests non exécutés — correction documentaire.
- **Suite :** aucune action d'architecture supplémentaire; appliquer la procédure manuelle de migration du service concerné.
