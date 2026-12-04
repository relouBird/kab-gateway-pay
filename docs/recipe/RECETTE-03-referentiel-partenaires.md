# RECETTE-03 — Cœur 3 : Référentiel des partenaires et des méthodes

**Projet :** KG Pay (Kab Gateway Payment)
**Cœur testé :** 3 — `partner-service` (module catalogue), avec `staff-portal`
**Version :** 0.1 — Brouillon pour validation
**Date :** 4 décembre 2026
**Référence :** CDC-03 (§11, PAR-F-01 à PAR-F-22, PAR-R-01 à PAR-R-10), ADR-006, ADR-007, RECETTE-01, RECETTE-02
**Objectif :** démarrer l'ensemble, vérifier que le catalogue fonctionne et se diffuse correctement, puis décider si l'on peut **passer au CDC-04**.
**Gabarit :** celui de RECETTE-01 et RECETTE-02. Statuts, gravités et priorités sont **identiques** (RECETTE-01 §1). Ici, la colonne **P · M** donne la priorité et le mode : **M** manuel, **A** automatisable.

---

## 1. En bref : ce que cette recette prouve

1. Le catalogue se **saisit** correctement (partenaires, méthodes, capacités, plafonds en `Money`).
2. Une méthode ne s'**active** qu'avec l'accord d'une seconde personne ; une **suspension** est immédiate.
3. Les autres services **voient** les changements (version, événements, snapshot) et **se protègent** quand le catalogue est absent ou trop ancien.
4. Rien de sensible ne fuit, et les interfaces sont utilisables.

## 2. Environnement

### 2.1 Composants

| Composant | Rôle |
| --- | --- |
| 3 bases PostgreSQL | `auth-service`, `customer-service`, `partner-service` |
| Maildev | Courriels de connexion |
| `auth-service`, `customer-service`, `partner-service` | Services du socle |
| **Consommateur de test** | Petit service de recette qui applique événements et snapshot du catalogue, comme le fera `payment-service` (ADR-006). À fournir dans `@kgpay/testing`. |
| `staff-portal` (et `customer-portal` pour la non-régression) | Interfaces |

Adresses et commandes : celles des README de chaque service (à relever ci-dessous).

### 2.2 Ordre de démarrage

1. Bases, puis Maildev.
2. `.env` racine ; `pnpm env:build` puis `pnpm env:runtime`. Vérifier que les secrets de signature n'existent que dans les sorties runtime.
3. Migrations des trois services.
4. Super-admin (CLI), puis **trois** comptes `STAFF` : **config A** et **config B** (`CONFIGURATION_ADMIN`), **ops** (`OPERATIONS_ADMIN`). Deux comptes de configuration sont indispensables pour tester l'approbation.
5. Démarrer les services, le consommateur de test, puis le portail du personnel.
6. Faire la fumée (§4) avant le reste.

### 2.3 Profil de recette (durées raccourcies)

| Paramètre | Suggestion |
| --- | --- |
| Expiration d'une demande d'approbation (défaut 7 jours) | 1 minute |
| Ancienneté maximale de la projection | 30 secondes |
| Réessais d'événements | Profil de RECETTE-02 |
| Paramètres du cœur 1 | Profil de RECETTE-01 |

Jamais en production.

### 2.4 Données de test

- Partenaire **fictif** : `TEST-PARTNER` ; méthodes `TEST-MM` (mobile money) et `TEST-CARD`. **Aucune donnée réelle de partenaire** (PAR-R-10).
- Devises ouvertes : XAF, EUR, USD. Pays : au moins deux.
- Contacts fictifs, reconnaissables (`contact.rc03@kgpay.test`), pour vérifier qu'ils ne sortent pas du service.

### 2.5 Fiche d'environnement

| Élément | Valeur |
| --- | --- |
| Commits testés | |
| Date et heure (UTC) | |
| Testeur | |
| Profil de recette appliqué | |
| Navigateurs et tailles d'écran | |

## 3. Parcours

```mermaid
flowchart LR
    N[Non regression] --> S[Fumee 0xx]
    S --> C[Catalogue 1xx]
    C --> L[Cycle de vie 2xx]
    L --> D[Diffusion 3xx]
    D --> X[Securite 4xx]
    X --> U[Interfaces 5xx]
    U --> O[Exploitation 6xx]
    O --> G{Porte G1}
    G -->|Conforme| T[Demarrage CDC-04]
    O -.-> H[Hebergeur 7xx - G2]
```

## 4. Non-régression et fumée

### 4.1 Rejeu obligatoire (échec bloquant = arrêt de la recette)

| ID | P · M | À rejouer | Contrôle |
| --- | --- | --- | --- |
| RC3-N01 | P0 · A | RC1-102, 106, 108, 110, 117, 301 | Authentification : aucune régression. |
| RC3-N02 | P0 · A | RC1-211, 212, 302, 306 | Step-up, jeton falsifié, accès croisé : aussi depuis `partner-service`. |
| RC3-N03 | P0 · A | RC2-007, 008 | `/internal/events` signé, rejeu sans effet. |
| RC3-N04 | P0 · A | RC2-308, 501, 503 | Décisions sans step-up refusées ; accès croisé client ; rôles. |
| RC3-N05 | P0 · M | RC1-606, RC2-703 | Rien de personnel dans le stockage du navigateur. |

### 4.2 Fumée

| ID | P · M | Scénario | Résultat attendu |
| --- | --- | --- | --- |
| RC3-001 | P0 · A | Migrations des trois bases. | Aucune migration en attente. |
| RC3-002 | P0 · A | Lire les fichiers générés de `partner-service`. | Le fichier de build ne contient aucun secret ; le fichier runtime n'a que le nécessaire. |
| RC3-003 | P0 · A | `GET /health` sans authentification. | Positif. |
| RC3-004 | P0 · A | Un jeton valide d'`auth-service` sur une route protégée. | Accepté ; jeton falsifié refusé. |
| RC3-005 | P0 · A | `GET /internal/catalog/snapshot` sans signature, puis avec une signature fausse, puis valide. | Les deux premiers refusés ; le dernier accepté. |
| RC3-006 | P0 · A | Requête CORS depuis le portail du personnel, puis depuis une origine inconnue. | Portail accepté ; inconnue refusée. |

## 5. Catalogue (RC3-1xx)

| ID | P · M | Scénario | Résultat attendu |
| --- | --- | --- | --- |
| RC3-101 | P0 · M/A | Créer `TEST-PARTNER` ; recréer un partenaire de même code. | Création en `BROUILLON` ; doublon refusé. |
| RC3-102 | P0 · A | Sortir un partenaire et une méthode de `BROUILLON`, puis tenter de changer leur code. | Changement de code **refusé**. |
| RC3-103 | P0 · M/A | Ajouter une seconde période de contrat. | L'ancienne reste ; la période en vigueur à une date donnée est correcte. |
| RC3-104 | P0 · M/A | Créer `TEST-MM` avec un pays ou une devise **non ouverts**. | Refusé ; avec pays et devises ouverts : accepté. |
| RC3-105 | P0 · A | Déclarer une capacité hors de la liste (`COLLECTION`, `REFUND`, `CANCELLATION`, `STATUS_CHECK`, `PAYOUT`, `TRANSFER`). | Refusée. |
| RC3-106 | P0 · A | Plafonds : minimum > maximum ; devise non supportée par la méthode ; périodes qui se chevauchent. | Tous refusés. |
| RC3-107 | P0 · A | Montants : `"100"` en XAF ; `"100.5"` en XAF ; nombre JSON au lieu de chaîne ; `"1050"` en EUR (10,50). | Seul le format `Money` valide est accepté ; décimale en XAF et nombre JSON **refusés**. |
| RC3-108 | P0 · M/A | `supportsPartial` sur `REFUND` ; l'indiquer dans la matrice. | Valeur conservée et visible dans la matrice et le snapshot. |
| RC3-109 | P0 · M/A | Fermer un pays ou une devise utilisés par une méthode `ACTIVE`. | Refusé tant qu'elle en dépend ; autorisé sinon. |
| RC3-110 | P1 · M/A | Renseigner des contacts partenaire. | Visibles dans l'interface ; absents de tous les événements et du snapshot (voir RC3-405). |
| RC3-111 | P1 · M/A | Environnements disponibles et restrictions courtes. | Affichés dans la fiche et présents dans le snapshot. |

## 6. Cycle de vie et approbations (RC3-2xx)

| ID | P · M | Scénario | Résultat attendu |
| --- | --- | --- | --- |
| RC3-201 | P0 · M/A | Passer `TEST-MM` en `EN_QUALIFICATION`. | Transition historisée. |
| RC3-202 | P0 · M/A | Demander l'activation avec un prérequis manquant (pas de contrat, ou aucune capacité). | Refusée avec la **liste des manques**. |
| RC3-203 | P0 · M/A | Demande valide par **config A** (attestation manuelle de qualification avec commentaire) ; **config A** tente d'approuver sa propre demande. | Auto-approbation **refusée**. |
| RC3-204 | P0 · M/A | **config B** approuve avec step-up. | Méthode `ACTIVE` ; `catalogVersion` augmente ; événement `MethodActivated` créé ; historique avec demandeur et approbateur. |
| RC3-205 | P0 · A | Approuver sans step-up ; avec une preuve d'une autre catégorie ; avec une preuve expirée. | Tous refusés ; aucun changement. |
| RC3-206 | P1 · A | Laisser expirer une demande (profil de recette). | Aucun effet ; historique conservé. |
| RC3-207 | P0 · M/A | **config A** suspend `TEST-MM` (step-up, motif obligatoire). | Suspension **immédiate**, un seul acteur ; événement `MethodSuspended` avec `catalogVersion` supérieure. |
| RC3-208 | P0 · M/A | Le compte **ops** suspend une méthode ; tente de la modifier ou de la désactiver. | Suspension acceptée (si validée par le porteur) ; modification et désactivation **refusées**. |
| RC3-209 | P0 · M/A | Lever la suspension : demande puis approbation par un autre acteur. | Retour à `ACTIVE` ; sans approbation, aucun effet. |
| RC3-210 | P0 · M/A | Désactiver la méthode (demande + approbation), puis tenter de la réactiver. | `DESACTIVEE` **terminale** ; réactivation impossible. |
| RC3-211 | P0 · M/A | Suspendre le **partenaire**. | Toutes ses méthodes deviennent indisponibles **sans changer d'état propre** ; la levée les rend disponibles selon leur état (une méthode déjà suspendue le reste). |
| RC3-212 | P1 · A | Supprimer ou archiver un partenaire ou une méthode ayant été `ACTIVE`. | Refusé ; archivage permis seulement pour un partenaire `BROUILLON` jamais utilisé. |
| RC3-213 | P0 · M/A | Deux administrateurs modifient la même fiche. | Le second reçoit un conflit (409) ; message clair. |
| RC3-214 | P1 · M | Un seul compte habilité à approuver existe. | Activation impossible, avec message explicite (pas de contournement). |

## 7. Diffusion du catalogue (RC3-3xx)

Ces tests utilisent le **consommateur de test** (§2.1).

| ID | P · M | Scénario | Résultat attendu |
| --- | --- | --- | --- |
| RC3-301 | P0 · A | Enchaîner 20 modifications, dont certaines en parallèle. | `catalogVersion` strictement croissante, **sans trou ni doublon**. |
| RC3-302 | P0 · A | Lire les événements du catalogue. | Chacun porte `catalogVersion` ; aucun contact ni secret. |
| RC3-303 | P0 · A | Le consommateur applique les événements. | Projection identique à l'état du service ; `lastAppliedVersion` correct. |
| RC3-304 | P0 · A | Rejouer un événement déjà appliqué. | Aucun effet. |
| RC3-305 | P0 · A | Faire sauter une version (événement manquant). | Le consommateur détecte le saut et se **resynchronise par snapshot**. |
| RC3-306 | P0 · A | Lire le snapshot à une version donnée. | Contenu = état à cette version ; **sans contacts ni secrets**. |
| RC3-307 | P0 · A | Projection jamais initialisée ; puis projection plus ancienne que l'ancienneté maximale. | Dans les deux cas : méthode **indisponible** pour les nouvelles opérations (échec fermé). |
| RC3-308 | P0 · A | Suspendre une méthode pendant une opération simulée « en cours ». | Les nouvelles opérations sont refusées ; l'opération en cours se termine (RP-06). |
| RC3-309 | P0 · M/A | **Mesurer le délai de propagation** d'une suspension jusqu'à la prise en compte par le consommateur, sur 20 essais. | Médiane et pire cas **relevés** (entrée de la porte G1). |
| RC3-310 | P0 · A | Arrêter `partner-service` ; le consommateur continue ; redémarrer. | Projection servie jusqu'à l'ancienneté maximale, puis échec fermé ; au redémarrage, resynchronisation automatique. |
| RC3-311 | P0 · A | Couper le transport pendant des modifications, puis le rétablir. | Les modifications aboutissent ; événements livrés **sans perte** ; un événement `DEAD` se rejoue sans doublon. |

## 8. Sécurité (RC3-4xx)

| ID | P · M | Scénario | Résultat attendu |
| --- | --- | --- | --- |
| RC3-401 | P0 · A | Droits : `CONFIGURATION_ADMIN` écrit ; `OPERATIONS_ADMIN` lit et suspend seulement ; `CUSTOMER` et jeton falsifié refusés. | Conforme à la matrice du CDC-03 §3.2 ; refus côté **serveur**, pas seulement dans l'interface. |
| RC3-402 | P0 · A | Un même compte ouvre deux sessions : demande dans l'une, approbation dans l'autre. | **Refusée** (même identité). |
| RC3-403 | P0 · A | Appeler le snapshot et `/internal/events` : non signé, rejoué, hors fenêtre. | Refusés. |
| RC3-404 | P0 · M/A | Fouiller les journaux, événements et snapshot après la recette complète. | Aucun contact partenaire, aucun jeton, aucune valeur sensible. |
| RC3-405 | P0 · A | Rechercher les contacts fictifs dans événements et snapshot. | **Aucune occurrence**. |
| RC3-406 | P0 · A | Chaque action sensible (activation, suspension, désactivation, approbation, fermeture de devise) | Un événement d'audit existe avec acteur, objet, motif. |
| RC3-407 | P0 · A | Saisir du HTML ou du script dans les champs libres (noms, restrictions, motifs). | Affiché échappé ; jamais exécuté. |
| RC3-408 | P0 · A | Tenter de modifier ou supprimer une entrée d'historique. | Impossible. |

## 9. Interfaces (RC3-5xx)

Portail du personnel, zone « Catalogue », aux largeurs 360, 768 et 1280 px.

| ID | P · M | Scénario | Résultat attendu |
| --- | --- | --- | --- |
| RC3-501 | P0 · M/A | FR puis EN ; changer, recharger. | Tout est traduit, y compris états et erreurs. |
| RC3-502 | P0 · M | Parcourir listes, fiches, matrice. | **Pas de défilement horizontal de la page** ; la matrice défile dans son propre cadre. |
| RC3-503 | P1 · M | Matrice au clavier et au lecteur d'écran. | Navigation possible ; états lisibles en texte, pas seulement par icône. |
| RC3-504 | P0 · M/A | Saisir des plafonds en XAF, EUR, USD. | Le champ s'adapte à l'exposant (pas de décimales en XAF) ; l'affichage est correctement localisé. |
| RC3-505 | P0 · M | Désactiver une méthode. | Confirmation par **saisie du code** de la méthode. |
| RC3-506 | P0 · M/A | Boîte « À approuver » avec deux comptes. | Visible pour les approbateurs éligibles ; le demandeur n'y voit pas sa propre demande à approuver. |
| RC3-507 | P0 · M | Conflit 409 pendant l'édition. | Invitation à recharger sans perdre la saisie. |
| RC3-508 | P0 · M | Stockage du navigateur après usage. | Aucune donnée du catalogue ou personnelle persistée (cache de requêtes non persisté). |
| RC3-509 | P1 · M | Composants communs (`StatusBadge`, `Timeline`, `ConfirmDialog`). | Viennent de `packages/ui` ; aucune copie locale. |
| RC3-510 | P0 · M | Console du navigateur. | Aucun jeton, mot de passe ni code journalisé. |

## 10. Exploitation (RC3-6xx)

| ID | P · M | Scénario | Résultat attendu |
| --- | --- | --- | --- |
| RC3-601 | P0 · M/A | Recréer la base vide ; rejouer les migrations deux fois. | Succès ; seconde fois sans effet ; **aucune donnée partenaire réelle** dans les seeds. |
| RC3-602 | P0 · A | Test de contrat : le consommateur de test applique de vrais événements et un vrai snapshot. | Schémas valides des deux côtés. |
| RC3-603 | P0 · M/A | Build, lint, typecheck, tests de `partner-service`, `@kgpay/contracts`, `@kgpay/common`, `@kgpay/testing`, `packages/ui`, `staff-portal`. | Tout passe ; règles de dépendance respectées. |
| RC3-604 | P0 · A | Tests unitaires `Money` (lecture, format, comparaison, devise différente, exposants). | Tous passent. |
| RC3-605 | P1 · A | Comparer `/docs-json` à la collection Postman. | Aucun écart. |
| RC3-606 | P1 · M | Sauvegarde puis restauration de la base. | Catalogue et historique restitués ; `catalogVersion` cohérente. |

## 11. Hébergeur (RC3-7xx), porte G2 uniquement

| ID | P · M | Scénario | Résultat attendu |
| --- | --- | --- | --- |
| RC3-701 | P0 · M | Déployer `partner-service` depuis la chaîne CI ; `GET /health` en HTTPS. | Service actif, artefact sans secret. |
| RC3-702 | P0 · A | Appeler le snapshot et `/internal/events` depuis Internet sans signature. | **Refusés** (la signature est la seule protection). |
| RC3-703 | P0 · M | Refaire RC3-309 sur l'hébergeur. | Délai relevé et jugé acceptable par le porteur. |
| RC3-704 | P1 · M | Redémarrage du service par l'hébergeur pendant une modification. | Reprise sans perte ni trou de version. |

## 12. Porte G1 : passage au CDC-04

### 12.1 Couverture

| Exigence | Tests | Exigence | Tests |
| --- | --- | --- | --- |
| PAR-F-01 | 101, 110 | PAR-F-12 | 211 |
| PAR-F-02 | 103 | PAR-F-13 | 301 |
| PAR-F-03 | 102, 104 | PAR-F-14 | 005, 306 |
| PAR-F-04 | 105 | PAR-F-15 | 204, 302, 311 |
| PAR-F-05 | 106, 107, 604 | PAR-F-16 | 204, 406, 408 |
| PAR-F-06 | 108 | PAR-F-17 | 502, 504 |
| PAR-F-07 | 104, 109 | PAR-F-18 | 5xx |
| PAR-F-08 | 201, 207, 210 | PAR-F-19 | 212 |
| PAR-F-09 | 203, 204, 205, 206, 209 | PAR-F-20 | 307, 308, 310 |
| PAR-F-10 | 202 | PAR-F-21 | à couvrir avec le contrat (P1) |
| PAR-F-11 | 207, 208 | PAR-F-22 | 111 |

### 12.2 Conditions de la porte G1

1. **Tous les tests P0 sont PASS**, y compris la non-régression.
2. Tests P1 PASS ou écart accepté par écrit (responsable, échéance).
3. **Aucune anomalie bloquante ni majeure ouverte.**
4. Les 12 critères de recette globaux du CDC-03 §11 sont couverts.
5. Le **délai de propagation** d'une suspension (RC3-309) est relevé et jugé acceptable : il fixe l'ancienneté maximale de la projection.
6. **ADR-006, ADR-007 et ADR-008 sont validés** (ou amendés) par le porteur ; ils conditionnent le code du CDC-04.
7. Au moins **deux comptes** habilités à approuver existent sur l'environnement.
8. Le point ouvert du CDC-04 sur l'adresse IP de sortie (§10 point 1) a reçu une réponse écrite de l'hébergeur ou du premier partenaire, **ou** est accepté comme risque avant contrat de production.
9. Le CDC-03 est mis à jour (limites connues, journal des décisions).
10. Résultats et preuves consignés dans `docs/journal/<date>/RECETTE-03-resultats.md`.

### 12.3 Limites acceptables pour G1

| Limite | Traitement |
| --- | --- |
| L'activation d'une méthode se fait avec une **attestation manuelle** de qualification. | Remplacée par `IntegrationReadiness` au CDC-04. |
| Données de test fictives uniquement ; le catalogue réel se saisit plus tard. | Attendu ; matrice contractuelle réelle avant production. |
| Alerte d'expiration de contrat (PAR-F-21) : P1. | Suivi. |
| Droit de suspension d'`OPERATIONS_ADMIN` : en attente de confirmation du porteur. | À trancher avant G1. |
| Pays et devises réels non encore confirmés. | À trancher avant G2. |

### 12.4 Porte G2 (rappel)

En plus de G1 : bloc RC3-7xx conforme ; recette rejouée sans profil raccourci ; catalogue réel saisi et validé par deux personnes ; contacts partenaires revus (minimisation) ; sauvegarde et restauration vérifiées.

## 13. Automatisation, preuves, résultats

| Niveau | Outil | Tests |
| --- | --- | --- |
| API et contrat | Tests d'intégration + collection Postman + consommateur de test | 001 à 006, 101 à 109, 201 à 212, 301 à 311, 401 à 408, 601 à 605 |
| Navigateur | Playwright (`e2e/`) | 201 à 204, 207, 209, 501, 504 à 507 |
| Manuel | Checklists | 214, 502, 503, 508 à 510, 606, 7xx |

**Priorité d'automatisation :** RC3-205, 301 à 311, 401 à 403 : ce sont les tests qui protègent tous les cœurs qui consommeront le catalogue.

**Preuves :** pour chaque test, date, testeur, statut, preuve masquée (aucun jeton, mot de passe ni contact réel) et référence d'anomalie éventuelle.

| ID | Statut | Testeur | Date | Preuve / anomalie | Commentaire |
| --- | --- | --- | --- | --- | --- |
| RC3-N01 | | | | | |
| RC3-001 | | | | | |
| … | | | | | |

**Synthèse à joindre :** nombre de PASS, FAIL, BLOCKED, N/A, REPORTÉ ; anomalies ouvertes par gravité ; décision G1 (**conforme / conforme avec réserves / non conforme**) ; signataires.

**Ce que RECETTE-04 ajoutera :** configuration d'un partenaire fictif de bout en bout, sandbox simulée, secrets (écriture seule, rotation), `UNKNOWN` par défaut, publication approuvée, lecture d'un secret par un consommateur autorisé, test des sorties HTTPS depuis l'hébergeur.
