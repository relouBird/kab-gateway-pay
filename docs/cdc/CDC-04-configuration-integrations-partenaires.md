# CDC-04 — Configuration des intégrations partenaires

**Projet :** KG Pay (Kab Gateway Payment)
**Cœur métier :** 4 — Configuration des intégrations partenaires
**Service porteur :** `partner-service` (module « intégration », à côté du module « catalogue » du cœur 3)
**Interface :** `apps/staff-portal`, zone « Intégrations »
**Version :** 0.1 — Brouillon pour validation
**Date :** 4 décembre 2026
**Cœur précédent :** CDC-03 — Référentiel des partenaires et des méthodes
**Condition d'entrée :** recette du cœur 3 conforme à `docs/recette/RECETTE-03-referentiel-partenaires.md` (porte G1)
**Sources :** référentiel v0.3 (§5.4, annexe A cœur 4, B.1 cœur 4), CDC-03, ADR-001 à ADR-008
**ADR liés :** ADR-003 (appels internes signés), ADR-006 (distribution versionnée), ADR-007 (montants), ADR-008 (secrets et moteur)

**Légende :** **[RÉFÉRENTIEL]** déjà établi · **[PROPOSITION]** à valider (les valeurs chiffrées sont des défauts configurables) · **[POINT OUVERT]** · **Δ** modification d'un élément existant (§12).

---

## 1. En bref

Le cœur 3 dit **ce qui existe** (« Orange Money sait faire une collecte »). Le cœur 4 dit **comment on lui parle** : à quelle adresse, avec quels champs, avec quelle authentification, et comment comprendre sa réponse.

Il permet à l'équipe de brancher un partenaire **par configuration** plutôt que par code, sans jamais devenir un moteur de scripts [RÉFÉRENTIEL]. Il garde les secrets en lieu sûr, fait tester chaque configuration en bac à sable, et ne publie en production qu'avec l'accord d'une seconde personne.

**La V1 livre** : environnements, profils d'authentification, endpoints par capacité, correspondance des champs, correspondance des statuts et erreurs, vérification des callbacks, secrets en écriture seule avec rotation, tests en sandbox, versions avec publication approuvée et retour arrière, interface « Intégrations ».

## 2. Périmètre

### 2.1 Dans la V1

- Environnements d'un partenaire (`SANDBOX`, `PRODUCTION`) et leurs adresses de base.
- Profils d'authentification et secrets (écriture seule, rotation).
- Définition d'un endpoint par capacité : méthode HTTP, chemin, en-têtes, délai d'attente.
- Correspondance des champs (nous → partenaire, partenaire → nous) avec un catalogue fermé de transformations.
- Correspondance des réponses et erreurs vers 5 issues normalisées.
- Profil de callback : comment vérifier qu'un appel entrant vient bien du partenaire.
- Tests en sandbox avec preuves masquées.
- Versions, approbation, publication, retour arrière.
- Remplacement de l'attestation manuelle du cœur 3 par un contrôle réel (`IntegrationReadiness`).

**En pratique pour la V1 :** seuls les endpoints nécessaires au **premier partenaire** sont configurés (référentiel §5.4). La capacité à décrire les autres existe, mais elle n'est pas toute exercée.

### 2.2 Hors périmètre

- Exécuter les paiements, gérer idempotence et statut inconnu : cœur 5.
- Recevoir physiquement les callbacks : cœur 5 (le cœur 4 dit seulement comment les vérifier).
- Décider du sens métier de `COLLECTION` ou `REFUND` : cœur 3 et cœurs métier.
- Comptabilité, frais : cœurs 6 et 8.
- Génération automatique de documentation et de collections d'API : étape 4 du référentiel (P2).
- Scripts, expressions libres, code arbitraire : **jamais** (ADR-008 I1).

## 3. Rôles

| Rôle | Ce qu'il fait |
| --- | --- |
| `CONFIGURATION_ADMIN` | Tout : configurer, tester, demander et approuver une publication, changer un secret. |
| `OPERATIONS_ADMIN` | Lire les configurations (sans secret) pour comprendre un incident. |
| `GLOBAL_SUPER_ADMIN` | Toutes les permissions. |
| `payment-service` (cœur 5) | Lit la configuration publiée et demande les secrets par appel signé. |

**Permissions publiées** [Δ catalogue CDC-01] : `integration.config.read`, `integration.config.manage`, `integration.config.test`, `integration.config.request-publication`, `integration.config.approve-publication`, `integration.secret.manage`. Il n'existe **aucune** permission de lecture d'un secret.

**Séparation (RP-10)** : celui qui approuve une publication est différent de celui qui l'a demandée.

## 4. Parcours principaux

### 4.1 Brancher un partenaire (vue d'ensemble)

```mermaid
flowchart LR
    A[Declarer l environnement] --> B[Definir profil et secret]
    B --> C[Decrire les endpoints]
    C --> D[Mapper champs et statuts]
    D --> E[Tester en sandbox]
    E --> F[Demander la publication]
    F --> G[Approbation par un autre acteur]
    G --> H[PUBLIEE]
```

1. **Environnement** : l'administration saisit l'adresse de base (HTTPS) du partenaire pour `SANDBOX`, puis pour `PRODUCTION`.
2. **Authentification** : elle choisit un profil (clé dans un en-tête, jeton Bearer, authentification de base, ou obtention d'un jeton par un appel dédié) et **saisit le secret**, qui n'est plus jamais affichable.
3. **Endpoint** : pour chaque capacité supportée (cœur 3), elle décrit l'appel : méthode, chemin, en-têtes, format, délai d'attente.
4. **Correspondances** : elle relie chaque champ interne au champ du partenaire, et chaque statut ou code d'erreur du partenaire à l'une des 5 issues.
5. **Callback** (si le partenaire en envoie) : elle choisit comment le vérifier.
6. **Test** : elle lance un appel de test en sandbox avec des données fictives ; le résultat est conservé, masqué.
7. **Publication** : demande, puis approbation d'un autre acteur avec step-up. La version devient `PUBLIEE`.

### 4.2 Les 5 issues d'un appel

| Issue | Sens |
| --- | --- |
| `SUCCESS` | Le partenaire confirme le succès. |
| `PENDING` | Le partenaire accepte mais n'a pas fini. |
| `FAILED` | Échec **certain**. |
| `REJECTED` | Le partenaire refuse la demande (règle, solde, client…). |
| `UNKNOWN` | On ne sait pas : délai dépassé, réseau coupé, réponse illisible, code non reconnu. |

**Règle d'or :** ce qui n'est pas explicitement reconnu est `UNKNOWN`, jamais un succès (ADR-008 I6).

### 4.3 Rotation d'un secret

1. L'administration saisit le **nouveau** secret (version « suivante ») avec step-up.
2. Elle le teste en sandbox ou en production selon l'environnement.
3. Elle le **promeut** : la version suivante devient courante, l'ancienne est retirée après une période de chevauchement.
4. Aucune valeur n'est affichée ni journalisée à aucun moment.

### 4.4 Corriger une erreur : retour arrière

Une version `PUBLIEE` peut être remplacée par la précédente (`ARCHIVEE → PUBLIEE`) après approbation d'un autre acteur. Les opérations déjà créées gardent la version qu'elles ont utilisée (RP-05).

### 4.5 Dans l'interface (staff-portal, « Intégrations »)

- Par méthode et par environnement : endpoints, profils, correspondances, callbacks, tests, versions.
- Formulaires structurés (pas de zone de code libre), avec un **aperçu de la requête** générée à partir de données fictives.
- Champs de secret **en écriture seule** : on voit « défini le … » et la date d'expiration, jamais la valeur.
- **Comparaison entre deux versions** avant publication.
- Boîte « À approuver » réutilisée du cœur 3.
- Bilingue FR/EN, responsive, mêmes états d'erreur que les cœurs précédents.

## 5. Exigences fonctionnelles

| ID | Exigence | Prio | Critère d'acceptation |
| --- | --- | --- | --- |
| INT-F-01 | Environnements d'un partenaire avec adresse de base HTTPS. | P0 | Adresse non HTTPS, privée ou locale refusée (ADR-008 I8). |
| INT-F-02 | Profils d'authentification : clé en en-tête, Bearer, authentification de base, jeton obtenu par appel dédié. | P0 | Un profil référence un secret, jamais une valeur en clair. |
| INT-F-03 | Secrets en écriture seule, chiffrés, avec versions courante et suivante. | P0 | Aucune route ne renvoie une valeur de secret ; la valeur n'apparaît dans aucun journal ni événement. |
| INT-F-04 | Rotation : promotion de la version suivante, chevauchement, retrait de l'ancienne. | P0 | Après promotion, l'ancienne version n'est plus utilisée ; chaque action est auditée sans valeur. |
| INT-F-05 | Définition d'un endpoint par capacité et par environnement : méthode, chemin relatif, paramètres, en-têtes, format (JSON ou formulaire), délai d'attente. | P0 | Chemin absolu refusé ; en-têtes sensibles réservés (hôte, longueur, autorisation) refusés ; délai borné. |
| INT-F-06 | Correspondance des champs internes vers le partenaire, avec sources : champ interne, constante, valeur générée. | P0 | Un champ obligatoire du partenaire sans source bloque la publication. |
| INT-F-07 | Catalogue **fermé** de transformations (copie, constante, identifiant, date, montant, table de correspondance, assemblage). | P0 | Une transformation hors catalogue est refusée ; aucun script. |
| INT-F-08 | Transformation de montant sans calcul flottant (ADR-007) : entier mineur, décimal en chaîne, ou nombre écrit tel quel. | P0 | Les montants de test (dont XAF sans décimale) sont envoyés exactement ; aucune erreur d'arrondi. |
| INT-F-09 | Correspondance des réponses : extraction de la référence partenaire, du statut brut, du code d'erreur. | P0 | La référence partenaire est extraite pour chaque réponse de test réussie. |
| INT-F-10 | Correspondance des statuts et codes vers `SUCCESS`, `PENDING`, `FAILED`, `REJECTED`, `UNKNOWN`. | P0 | Tout code non listé donne `UNKNOWN` ; délai dépassé et réseau coupé donnent `UNKNOWN`. |
| INT-F-11 | Profil de callback : méthode de vérification (signature, secret partagé, liste d'adresses, ou re-vérification du statut), tolérance d'horloge. | P0 | Un callback non vérifié est refusé par le moteur ; une absence de vérification doit être déclarée explicitement et justifiée. |
| INT-F-12 | Tests en sandbox avec données fictives et preuves **masquées**. | P0 | Les secrets, jetons et numéros de test n'apparaissent pas dans les preuves ; durée et issue sont conservées. |
| INT-F-13 | Version de configuration : `BROUILLON → TEST_SANDBOX → EN_VALIDATION → PUBLIEE → ARCHIVEE`, retour arrière possible. | P0 | Transitions interdites refusées ; chaque transition historisée. |
| INT-F-14 | Prérequis de publication : champs couverts, statuts mappés (au moins `SUCCESS` et un échec), secret défini, test sandbox réussi par endpoint. | P0 | Un prérequis manquant bloque la demande avec la liste des manques. |
| INT-F-15 | Publication et retour arrière approuvés par un autre acteur, avec step-up. | P0 | Auto-approbation refusée ; sans approbation, aucun effet. |
| INT-F-16 | Épinglage : une tentative mémorise la version de configuration utilisée (RP-05). | P0 | Publier une nouvelle version ne change pas les opérations déjà créées (vérifié avec le cœur 5). |
| INT-F-17 | Distribution de la configuration publiée sans secret, avec `catalogVersion` et snapshot signé (ADR-008 I3). | P0 | Le snapshot ne contient aucun secret ni valeur d'authentification ; version croissante sans trou. |
| INT-F-18 | Fourniture d'un secret à un service autorisé par appel signé, en mémoire seulement, journalisée. | P0 | Service non autorisé refusé ; chaque lecture produit une trace sans valeur. |
| INT-F-19 | `IntegrationReadiness` : une méthode ne peut être activée (cœur 3) que si chaque capacité supportée a une version `PUBLIEE` en production. | P0 | L'attestation manuelle du CDC-03 §4.2 n'est plus utilisée. |
| INT-F-20 | Suivi des échéances : expiration de secret ou de certificat avec alerte avant échéance. | P1 | Alerte visible N jours avant ; aucune coupure automatique. |
| INT-F-21 | Limites d'appel du partenaire (information) et délai d'attente par capacité. | P1 | Valeurs publiées avec la configuration ; l'application est faite par le cœur 5. |
| INT-F-22 | Interface « Intégrations » (§4.5). | P0 | Couvre §4.1 à §4.4 ; secrets en écriture seule ; comparaison de versions ; bilingue ; responsive ; contrôle de concurrence par version. |
| INT-F-23 | Import et export de configuration. | P2 | Hors V1. |
| INT-F-24 | Génération de documentation et de collections d'API depuis la configuration. | P2 | Hors V1. |

## 6. Règles

### 6.1 Du référentiel et des cœurs précédents

| Règle | Application |
| --- | --- |
| RP-01 | Un callback rejoué n'a aucun nouvel effet (appliquée par le cœur 5 avec le profil défini ici). |
| RP-05 | Une tentative mémorise la version de configuration ; publier une version n'affecte pas les opérations déjà créées. |
| RP-10 | Publication et retour arrière approuvés par un autre acteur. |
| RP-17 | Toute action sensible produit un événement d'audit. |

### 6.2 Règles du cœur 4 [PROPOSITION]

| Règle | Énoncé |
| --- | --- |
| INT-R-01 | Un secret n'est jamais affiché, journalisé, publié par événement ou exporté. |
| INT-R-02 | Une configuration n'utilise que le catalogue fermé de transformations. |
| INT-R-03 | Tout résultat non reconnu est `UNKNOWN` ; jamais un succès par défaut. |
| INT-R-04 | Une version `PUBLIEE` ou `ARCHIVEE` n'est jamais modifiée ; une correction crée une nouvelle version. |
| INT-R-05 | Une version est liée à un couple (méthode, environnement). Une version de production exige une version de sandbox testée. |
| INT-R-06 | L'adresse de base ne vient que de la fiche d'environnement ; les chemins sont relatifs. |
| INT-R-07 | Le moteur ne réessaie jamais seul un appel qui modifie de l'argent (ADR-008 I7). |
| INT-R-08 | Les preuves de test sont masquées avant d'être enregistrées. |

## 7. Modèle

### 7.1 Objets

Du référentiel : `ENDPOINT_DEFINITION`, `REQUEST_SCHEMA`, `RESPONSE_SCHEMA`, `FIELD_MAPPING`, `ERROR_MAPPING`, `AUTH_PROFILE`, `PARTNER_ENVIRONMENT`, `CONFIGURATION_VERSION`. **Ajoutés** [Δ référentiel] : `SECRET`, `SECRET_VERSION`, `CALLBACK_PROFILE`, `TEST_RUN`, `SECRET_ACCESS_LOG`.

```mermaid
erDiagram
    PARTNER ||--o{ PARTNER_ENVIRONMENT : dispose
    PARTNER_ENVIRONMENT ||--o{ AUTH_PROFILE : utilise
    AUTH_PROFILE }o--|| SECRET : reference
    SECRET ||--o{ SECRET_VERSION : versionne
    PAYMENT_METHOD ||--o{ CONFIGURATION_VERSION : configure
    CONFIGURATION_VERSION ||--o{ ENDPOINT_DEFINITION : contient
    ENDPOINT_DEFINITION ||--|| REQUEST_SCHEMA : attend
    ENDPOINT_DEFINITION ||--|| RESPONSE_SCHEMA : retourne
    ENDPOINT_DEFINITION ||--o{ FIELD_MAPPING : traduit
    ENDPOINT_DEFINITION ||--o{ ERROR_MAPPING : normalise
    ENDPOINT_DEFINITION }o--|| AUTH_PROFILE : authentifie_par
    CONFIGURATION_VERSION ||--o| CALLBACK_PROFILE : verifie
    CONFIGURATION_VERSION ||--o{ TEST_RUN : prouve_par
```

### 7.2 États d'une version de configuration [RÉFÉRENTIEL v0.2]

```mermaid
stateDiagram-v2
    [*] --> BROUILLON
    BROUILLON --> TEST_SANDBOX : soumise aux tests
    TEST_SANDBOX --> BROUILLON : echec des tests
    TEST_SANDBOX --> EN_VALIDATION : tests OK
    EN_VALIDATION --> PUBLIEE : approbation
    EN_VALIDATION --> BROUILLON : refusee
    PUBLIEE --> ARCHIVEE : remplacee
    ARCHIVEE --> PUBLIEE : retour arriere approuve
```

### 7.3 Modèles internes par capacité [PROPOSITION, à finaliser avec chaque cœur]

Les correspondances partent de modèles internes **normalisés**, définis dans `@kgpay/contracts`. Ils sont volontairement minimaux :

| Capacité | Champs internes en entrée | Résultat normalisé |
| --- | --- | --- |
| `COLLECTION` | référence, montant (`Money`), numéro du payeur, libellé, adresse de callback | issue, référence partenaire, statut brut |
| `STATUS_CHECK` | référence ou référence partenaire | issue, statut brut |
| `REFUND` | référence, référence partenaire d'origine, montant, motif | issue, référence partenaire |
| `CANCELLATION` | référence partenaire | issue |
| `PAYOUT` / `TRANSFER` | référence, montant, bénéficiaire | issue, référence partenaire |

Les champs des cartes bancaires et des versements seront précisés dans les CDC concernés.

## 8. Technique (en résumé)

| Sujet | Choix |
| --- | --- |
| Service | `partner-service`, module « intégration » ; le module « catalogue » ne dépend jamais du module « intégration ». |
| Moteur | `@kgpay/integration-kit` (ADR-008 I2), utilisé pour les tests ici et pour l'exécution au cœur 5. |
| Secrets | Chiffrés en base, écriture seule, clé maîtresse en variable runtime uniquement (ADR-008 I4). |
| Distribution | Configuration sans secret par événements et snapshot (ADR-006, ADR-008 I3). Secrets par appel signé (ADR-008 I5). |
| Interne signé | `GET /internal/integration/snapshot`, `GET /internal/integration/secrets/{reference}`. |
| Sécurité | Step-up `integration-secret` (secrets) et `integration-publication` (publication, retour arrière) [Δ CDC-01 §8.6]. |
| Tests des appels | Exécutés par `partner-service`, vers le partenaire en sandbox uniquement, avec données fictives. |

**API indicative** (non contractuelle) : `/integrations/environments`, `/integrations/auth-profiles`, `/integrations/secrets` (écriture seule), `/integrations/methods/{id}/versions`, `.../endpoints`, `.../mappings`, `.../callbacks`, `.../test-runs`, `.../request-publication`, `.../approvals`.

**Événements publiés** (tous avec `catalogVersion`) : `ConfigurationPublished`, `ConfigurationRolledBack`, `SecretRotated` (sans valeur, pour audit), `IntegrationExpiryWarning` (P1). **Consommés** : aucun.

**Paramètres proposés :** délai d'attente par défaut d'un endpoint, délai maximal autorisé, durée de chevauchement d'un secret, préavis d'alerte d'échéance (défaut 30 jours), durée de vie d'un secret en mémoire côté consommateur. Valeurs à fixer.

**Sécurité en un coup d'œil :** secrets en écriture seule · preuves masquées · adresses de base contrôlées (HTTPS, pas d'adresse privée, pas de redirection) · en-têtes sensibles réservés · lecture de secret journalisée et limitée aux services autorisés · aucun secret dans les événements, snapshots, journaux ou artefacts de build.

**Tests attendus :** unitaires (chaque transformation, montants en XAF/EUR/USD, table de statuts, `UNKNOWN` par défaut), intégration (versions, chiffrement, rotation), contrat (consommateur de test lit snapshot et demande un secret), sécurité (fuite de secret, SSRF, auto-approbation, en-têtes interdits), E2E du parcours §4.1 avec un **partenaire fictif** simulé. `RECETTE-04` suivra la validation de ce CDC.

## 9. Cas limites

- **Partenaire de test indisponible** : le test échoue proprement avec issue `UNKNOWN` ; la version reste `TEST_SANDBOX`.
- **Secret expiré ou erroné** : l'appel échoue côté partenaire ; l'issue est `REJECTED` ou `UNKNOWN` selon la correspondance, jamais un succès.
- **Réponse partenaire qui change de format** : champ attendu absent → `UNKNOWN` et alerte, pas d'extrapolation.
- **Deux administrateurs modifient la même version** : le second reçoit un conflit.
- **Publication pendant des opérations en cours** : sans effet sur elles (RP-05).
- **Partenaire qui impose des adresses IP fixes** : voir §10 point 1.
- **`partner-service` indisponible** : `payment-service` continue avec la configuration en cache (ADR-006) ; pas de nouveau secret tant que le service ne répond pas, au-delà de la durée de vie du secret en mémoire.
- **Suppression** : jamais de suppression physique d'une version publiée ou archivée.

## 10. Points ouverts

| # | Point | Recommandation |
| --- | --- | --- |
| 1 | **Adresse IP de sortie** : les partenaires exigent souvent de déclarer des IP fixes ; l'hébergement mutualisé n'en garantit pas. | À vérifier **auprès de l'hébergeur et du premier partenaire avant tout contrat de production** ; prévoir sinon un relais sortant à IP fixe. |
| 2 | Sorties HTTPS depuis l'hébergeur vers les partenaires (filtrage éventuel). | Tester depuis l'environnement cible (RECETTE-04, bloc hébergeur). |
| 3 | Documentation et sandbox réels du premier partenaire. | Nécessaires pour valider le catalogue de transformations avant le code. |
| 4 | Méthode d'authentification du callback réellement offerte par le partenaire. | Confirmer par contrat ; sinon re-vérification du statut à chaque callback. |
| 5 | Durée de vie d'un secret en mémoire et période de chevauchement. | Valeurs à fixer avec le porteur. |
| 6 | Coffre-fort externe plus tard. | Port `SecretStore` dès la V1 pour ne pas bloquer. |
| 7 | Certificats clients (authentification mutuelle) chez certains partenaires. | Hors V1 ; à instruire si le premier partenaire l'exige. |

## 11. Critères de recette globaux

Le cœur 4 est recevable lorsque :

1. Un partenaire **fictif** est branché de bout en bout (environnement, secret, endpoint, correspondances), testé en sandbox, puis publié avec l'approbation d'un autre acteur.
2. Aucun secret n'apparaît dans une réponse d'API, un journal, un événement, un snapshot, une preuve de test ou un artefact de build.
3. Un code ou statut non reconnu, un délai dépassé et une coupure réseau donnent `UNKNOWN`.
4. Les montants de test sont transmis exactement dans les trois devises, sans erreur d'arrondi.
5. Une adresse non HTTPS, privée ou relative incorrecte est refusée ; les redirections ne sont pas suivies.
6. La rotation d'un secret se fait sans coupure ; l'ancien secret est retiré.
7. Une publication sans test, sans approbation distincte ou sans step-up est refusée ; le retour arrière fonctionne.
8. `payment-service` (ou un consommateur de test) lit la configuration publiée et obtient un secret par appel signé ; un service non autorisé est refusé.
9. L'activation d'une méthode (cœur 3) exige désormais une configuration publiée.
10. L'interface fonctionne en FR et EN, sur mobile et desktop, avec secrets en écriture seule et comparaison de versions.
11. RECETTE-04 est exécutée et consignée dans `docs/journal/<date>/`.

## 12. Ce qui change par rapport aux cœurs précédents

| Élément | Document | Modification |
| --- | --- | --- |
| Attestation manuelle de qualification | CDC-03 §4.2, PAR-F-10 | Remplacée par `IntegrationReadiness` (INT-F-19). |
| Compteur de versions | ADR-006 C2 | `catalogVersion` couvre aussi les publications de configuration. |
| Permissions et step-up | CDC-01 §8.2, §8.6 | Ajout de `integration.*` ; catégories `integration-secret` et `integration-publication`. |
| Rôle `OPERATIONS_ADMIN` | CDC-03 §3 | Gagne `integration.config.read`. |
| Approbation à deux acteurs | CDC-03, ADR-006 C10 | Mécanisme du cœur 3 réutilisé pour les publications. |
| Packages partagés | ADR-001 §4 | Nouveau `@kgpay/integration-kit` ; `@kgpay/contracts` reçoit les modèles internes par capacité. |
| Variables runtime | ADR-001 §5 | Clé maîtresse des secrets, `runtimeOnlyKeys` de `partner-service`. |
| Interface | ADR-005 | Premiers champs de secret en écriture seule et première comparaison de versions. |

**Pour le référentiel v0.4 :** ajouter `SECRET`, `SECRET_VERSION`, `CALLBACK_PROFILE`, `TEST_RUN` ; les règles INT-R-01 à INT-R-08 ; les cinq issues normalisées ; résoudre les réserves du cœur 4 (rotation des secrets, authenticité des callbacks, délais par capacité).

**Impact sur les cœurs suivants :**

| Cœur | Impact |
| --- | --- |
| 5 Orchestration | Utilise `@kgpay/integration-kit`, la configuration publiée et les secrets à la demande ; applique les 5 issues, jamais de réessai automatique ; épingle la version (RP-05) ; reçoit et vérifie les callbacks. |
| 7 Versements | Même mécanisme pour `PAYOUT`. |
| 11 Rapprochement | Peut avoir besoin d'endpoints de relevés (capacité à ajouter au catalogue fermé le moment venu). |
| 13 Audit | Reçoit `SecretRotated` et les publications. |

**Décisions :** moteur déclaratif sans script · secrets chiffrés en écriture seule · tout inconnu est `UNKNOWN` · aucun réessai automatique · publication approuvée par un second acteur : toutes en [PROPOSITION] (ADR-008).
