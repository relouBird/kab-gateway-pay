# Journal — 29 novembre 2026 — CDC-02

- **Objectif :** clôturer le cadrage d'implémentation backend 2A et distinguer les décisions prises des prérequis métier/de production.
- **Statut :** terminé (CDC cadré pour l'implémentation 2A ; code non commencé).
- **Résumé :** documentés les catalogues versionnés administrés en 2A, les permissions `customer.catalog.*`, le step-up de publication, les versions figées par dossier, les types de champs bornés et le catalogue bilingue des motifs. Ajout du flux de langue préférée, des décisions de chiffrement/HMAC du profil, du stockage local de documents synthétiques, des paramètres transport, des critères de recette et des gates de conformité/production. Le porteur a approuvé 5 Mo par fichier, 10 documents par dossier et 20 téléversements par identité/heure.
- **Chemins modifiés :** `docs/cdc/CDC-02-cycle-de-vie-client.md`.
- **Exigences/sections :** CUS-F-04, CUS-F-13, CUS-F-19, CUS-F-27, CUS-F-28 ; permissions ; §§7–12.
- **Validations :** `git diff --check` — réussi ; tests applicatifs non exécutés (aucun code modifié).
- **Points ouverts :** approbation du catalogue initial (champs/pièces/âge) avant recette métier ; étude PlanetHoster, antivirus, chiffrement et rétention avant documents réels/production.
- **Suite attendue :** créer le service et le socle technique ; ne pas activer un catalogue de production sans validation conformité.
