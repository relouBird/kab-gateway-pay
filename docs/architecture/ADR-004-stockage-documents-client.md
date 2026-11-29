# ADR-004 — Stockage et protection des documents client

**Projet :** KG Pay (Kab Gateway Payment)
**Date :** 29 novembre 2026
**Statut :** Stockage local de développement décidé ; stockage de production différé jusqu'à l'étude PlanetHoster
**Portée :** backend de `customer-service` (cœur 2), réutilisable par d'autres cœurs qui manipuleront des pièces (litiges, cœur 14).

**Légende :** **[DÉCISION]** du porteur · **[PROPOSITION]** à valider · **[POINT OUVERT]**.

---

## 1. Contexte

Le cœur 2 collecte des justificatifs d'identité et de domicile : ce sont des **données personnelles sensibles**. Le référentiel v0.3 impose traçabilité, historique non écrasé et séparation des responsabilités ; ADR-002 D10 interdit la suppression physique des preuves financières et d'audit. L'hébergement cible (mutualisé) et les durées légales de conservation ne sont pas confirmés.

## 2. Décisions proposées

| # | Décision | Statut |
| --- | --- | --- |
| S1 | Un port `DocumentStore` isole le stockage et garde les métadonnées dans la base de `customer-service`. En développement uniquement : système de fichiers local, répertoire configurable hors racine publique, documents synthétiques seulement et aucun chiffrement. Le fournisseur de production sera choisi après étude PlanetHoster. | [DÉCISION] pour le développement ; production différée |
| S2 | Le stockage local non chiffré ne contient jamais de documents réels. Chiffrement, gestion des clés et protections du stockage de production restent à décider après l'étude de l'hébergement. | [DÉCISION] pour le développement ; [POINT OUVERT] pour la production |
| S3 | **Aucune URL publique.** Le contenu est servi par `customer-service` après contrôle d'identité, de permission **et** de propriété, avec `Cache-Control: no-store` et `X-Content-Type-Options: nosniff`. | [DÉCISION] |
| S4 | **Téléversement via `customer-service`** (multipart, flux), sans URL pré-signée en 2A. Les limites sont configurables. | [DÉCISION] |
| S5 | **Types acceptés** : JPEG, PNG, PDF, vérifiés par signature binaire (pas par extension ni par en-tête déclaré). Nom de fichier d'origine conservé en métadonnée seulement, assaini ; clé de stockage aléatoire. | [DÉCISION] |
| S6 | **Intégrité et versions** : empreinte SHA-256 du contenu en clair stockée à l'ajout. Un document soumis n'est jamais écrasé : un remplacement crée une **nouvelle version**, l'ancienne reste consultable par le personnel habilité. | [DÉCISION] |
| S7 | **Suppression** : suppression logique (`deletedAt`) autorisée **uniquement** pour un document d'un dossier encore en `BROUILLON`. Après soumission, aucune suppression physique ni logique par le client ou le personnel. Une purge éventuelle suit une procédure juridique autorisée et auditée. | [DÉCISION] |
| S8 | **Analyse antivirus** : un port `ScanPort` existe, avec états `SCAN_PENDING` / `CLEAN` / `INFECTED` / `SCAN_SKIPPED`. En développement local, l'adaptateur peut être un no-op (`SCAN_SKIPPED`) pour données synthétiques ; un analyseur et le blocage avant lecture sont des prérequis de production. Un document `INFECTED` n'est jamais servi. | [DÉCISION] de différer le scan réel en développement ; [POINT OUVERT] pour la production |
| S9 | **Audit de lecture** : toute lecture de contenu par un membre du personnel émet un événement d'audit (acteur, document, dossier, horodatage). La lecture par le propriétaire est journalisée sans notification. | [DÉCISION] |
| S10 | Les contenus de documents **ne figurent jamais** dans les journaux, les événements ou les messages d'erreur. Les événements ne portent que des identifiants et types de documents. | [DÉCISION] |

## 3. Paramètres (valeurs par défaut proposées, configurables)

| Paramètre | Valeur par défaut |
| --- | --- |
| Taille maximale par fichier | 5 Mo, configurable |
| Documents maximum par dossier | 10, configurable |
| Téléversements par identité | 20 par heure, configurable |
| Durée de conservation des brouillons abandonnés | À fixer (point ouvert) |
| Durée de conservation des dossiers soumis | À fixer avec le juridique (point ouvert) |

Aucune durée légale n'est présumée.

## 4. Conséquences

- En développement, la sécurité repose sur le caractère synthétique des données, l'absence d'accès public, le contrôle d'accès applicatif et le répertoire hors webroot ; ce stockage ne convient pas à des documents réels.
- Si le chiffrement est retenu en production, la gestion, la sauvegarde et la rotation des clés devront être conçues avant le déploiement.
- Le téléversement multipart passe par le service : à surveiller en charge et sous les limites de l'hébergeur (taille de corps, délais).
- Les sauvegardes du stockage doivent être chiffrées et restaurables ; une restauration est testée avant la production.

## 5. Points ouverts

1. Étude PlanetHoster : stockage compatible, chemins privés hors webroot, limites de corps, permissions, sauvegardes et restauration.
2. Protections de production : chiffrement au repos, gestion/rotation des clés et antivirus avec blocage avant lecture.
3. Durées de conservation et procédure de purge (juridique, protection des données).
4. Limites de taille de corps de l'hébergeur et du reverse proxy ; vérifier leur compatibilité avec les limites applicatives décidées.
5. Besoin d'un watermark ou d'un affichage restreint pour le personnel (consultation sans téléchargement).
6. Contrôles de sauvegarde et restauration à réaliser avant toute mise en production avec documents réels.

## 6. Mises à jour induites

| Document | Mise à jour |
| --- | --- |
| ADR-001 §5 | Ajouter la clé maîtresse documentaire au schéma d'environnement de `customer-service`; elle ne doit pas être publiée dans les artefacts. |
| CDC-02 | Référence S1 à S10 dans les exigences documentaires (CUS-F-06 à CUS-F-09). |
| RECETTE-02 | Tests de lecture, d'accès croisé, de type de fichier et de taille. |
