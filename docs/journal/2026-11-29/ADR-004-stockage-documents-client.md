# Journal — 29 novembre 2026 — ADR-004

- **Objectif :** distinguer le stockage documentaire acceptable en développement des prérequis nécessaires aux documents réels.
- **Statut :** terminé (développement cadré ; décision de production différée).
- **Résumé :** stockage local configurable hors webroot, non chiffré, réservé aux données synthétiques en développement ; aucun accès direct par URL. Les limites applicatives sont approuvées : 5 Mo par fichier, 10 documents par dossier et 20 téléversements par identité/heure. Le choix PlanetHoster, les protections de production, l'antivirus, les sauvegardes et la rétention restent des gates explicites.
- **Chemins modifiés :** `docs/architecture/ADR-004-stockage-documents-client.md`.
- **Exigences/sections :** S1–S10, paramètres, conséquences et points ouverts.
- **Validations :** `git diff --check` — réussi ; tests applicatifs non exécutés (décision d'architecture seulement).
- **Points ouverts :** étude PlanetHoster et protections de production ; vérifier que les limites PlanetHoster/reverse proxy sont compatibles avec les limites applicatives approuvées.
- **Suite attendue :** développer l'adaptateur local pour les seuls fichiers synthétiques, puis décider du stockage réel après étude de l'hébergement.
