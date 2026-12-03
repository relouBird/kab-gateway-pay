# CDC-03 — Référentiel des partenaires et des moyens de paiement

**Projet :** KG Pay (Kab Gateway Payment)
**Cœur métier :** 3 — Référentiel des partenaires et des méthodes de paiement
**Service porteur :** `partner-service` (nouveau ; hébergera aussi le cœur 4, voir §2.3)
**Interfaces :** `apps/staff-portal` (zone « Catalogue ») ; aucun écran dans `customer-portal` à ce stade
**Version du CDC :** 0.1 — Brouillon pour validation
**Date :** 30 novembre 2026
**Cœur précédent :** CDC-02 — Cycle de vie client
**Condition d'entrée :** recette du cœur 2 conforme à `docs/recette/RECETTE-02-cycle-de-vie-client.md` (porte G1)
**Sources :** référentiel v0.3 (§5.3, annexe A cœur 3, B.1 cœur 3, RP-06, RP-10), CDC-01, CDC-02, ADR-001 à ADR-007
**ADR liés :** ADR-003 (événements), ADR-005 (frontend), ADR-006 (distribution du catalogue), ADR-007 (montants, devises, pays)

**Légende des marqueurs**

- **[RÉFÉRENTIEL]** : établi dans le référentiel v0.3.
- **[DÉCISION]** : choix exprimé par le porteur du projet.
- **[PROPOSITION]** : choix proposé ici, à valider. Les valeurs chiffrées sont des défauts configurables.
- **[POINT OUVERT]** : dépend d'une information ou d'une décision manquante.
- **Δ** : modification d'un élément existant (voir §12).

---

## 1. Résumé exécutif

Le cœur 3 répond à : **quels prestataires et quels moyens de paiement existent, avec quelles capacités ?** Il tient le **catalogue** des partenaires, de leurs méthodes (Orange Money, MTN MoMo, Orange Merchant, cartes…), des capacités de chaque méthode (collecte, remboursement, annulation, consultation de statut, versement, transfert), des pays et devises couverts, des conditions contractuelles et des plafonds techniques imposés par le partenaire.

Il indique **ce qui existe et ce qui est fonctionnellement proposé** ; il ne contient ni détail d'appel HTTP ni secret (cœur 4), ni autorisation d'un client sur une méthode (cœur 2, incrément 2B), ni frais (cœur 8), ni limites de risque par client (cœur 9) [RÉFÉRENTIEL].

Il fournit aux autres cœurs la réponse à « cette méthode est-elle sélectionnable pour cette capacité, ce pays et cette devise maintenant ? », par une **projection locale alimentée par événements** (ADR-006), pour qu'une panne du catalogue ne bloque pas les opérations.

**Ce que livre la V1 :** fiches partenaires et méthodes, matrice de capacités, référentiels de pays et de devises ouverts, conditions contractuelles datées, brouillons du catalogue, publication à **deux validations avec OTP**, suspension immédiate, historique, événements versionnés, snapshot de resynchronisation et interface d'administration. Il n'existe qu'une version publiée et active à la fois; un brouillon peut être créé vide, à partir d'une version antérieure ou depuis le gabarit de démonstration synthétique défini au §12.4.

## 2. Périmètre

### 2.1 Dans le périmètre V1

- Partenaires : fiche, contacts opérationnels minimaux, références de contrat, statut (RP-06).
- Méthodes : fiche, famille, pays, devises, profils clients et canaux pris en charge, environnements, restrictions connues.
- Catégories de visualisation des méthodes pour faciliter la consultation du catalogue : Mobile Money, Card et QR Code; le modèle doit distinguer famille de paiement et mode de présentation (voir §7.4).
- Capacités par méthode, avec **plafonds techniques** du partenaire par devise.
- Gestion de versions du catalogue : brouillon vide ou dérivé d'une version antérieure; une seule version publiée et active à la fois.
- Cycle de vie des méthodes et des partenaires ; suspension immédiate ; réactivation et activation par approbation.
- Référentiels des pays et devises **ouverts** à l'activité (ADR-007).
- Historique append-only ; événements ; snapshot.
- Interface « Catalogue » dans le portail du personnel.

### 2.2 Hors périmètre V1

- Mappings, endpoints, secrets, authentification partenaire : **cœur 4**.
- Autorisation d'un client sur une méthode, demandes d'activation, liens client-partenaire : **cœur 2, incrément 2B** (débloqué par ce CDC, voir §12.1).
- Frais et commissions partenaire : cœur 8.
- Limites par client ou par risque : cœur 9.
- Routage intelligent et bascule automatique entre partenaires : étape 4 du référentiel.
- Stockage de documents contractuels : seule une **référence** (numéro, dates, emplacement externe) est conservée.
- Configuration de checkout hébergé par client/marchand (branding, logo, slug, sélection des méthodes), génération de liens de paiement et webhooks destinés au client : piste future, non développée dans le cœur 3 (voir [note de cadrage](../PISTE-CHECKOUT-MARCHAND.md)).

### 2.3 Hébergement du cœur 4 [PROPOSITION]

ADR-001 prévoit un même service `partner-service` pour les cœurs 3 et 4 avec deux modules internes. Le CDC-03 ne développe que le module catalogue ; le CDC-04 ajoutera le module d'intégration (secrets, mappings, versions de configuration). La frontière entre modules est vérifiée par la règle de dépendance interne : le module catalogue ne dépend jamais du module d'intégration.

### 2.4 Frontières : ce que ce cœur ne fait pas [RÉFÉRENTIEL]

Il n'exécute aucune opération, ne comptabilise rien, ne connaît pas les clients et ne décide pas du routage : il dit ce qui est disponible, les autres cœurs décident.

## 3. Acteurs, rôles et permissions

### 3.1 Acteurs

| Acteur                  | Rôle dans le cœur 3                                                                                                                                                                            |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CONFIGURATION_ADMIN`   | Gère partenaires, méthodes, capacités, contrats et brouillons; peut approuver la publication si le demandeur est l'unique `GLOBAL_SUPER_ADMIN`; suspend. [RÉFÉRENTIEL §3, décision du porteur] |
| `OPERATIONS_ADMIN`      | Consulte le catalogue ; **suspend** une méthode en cas d'incident [POINT OUVERT 4].                                                                                                            |
| `GLOBAL_SUPER_ADMIN`    | Toutes les permissions (CDC-01 §3.2).                                                                                                                                                          |
| Autres cœurs (services) | Consomment le catalogue par projection et snapshot signés.                                                                                                                                     |

### 3.2 Permissions publiées par ce cœur [Δ catalogue CDC-01]

| Permission                            | CONFIGURATION_ADMIN | OPERATIONS_ADMIN | Remarque                                                                          |
| ------------------------------------- | ------------------- | ---------------- | --------------------------------------------------------------------------------- |
| `partner.catalog.read`                | ✔                   | ✔                | Lecture du catalogue et de l'historique.                                          |
| `partner.partner.manage`              | ✔                   | —                | Créer et modifier partenaires, contacts, références de contrat.                   |
| `partner.method.manage`               | ✔                   | —                | Créer et modifier méthodes, capacités, plafonds, référentiels ouverts.            |
| `partner.catalog.request-publication` | ✔                   | —                | Demander la publication d'un brouillon; confirmation par OTP e-mail du demandeur. |
| `partner.catalog.approve-publication` | ✔*                  | —                | Approbation par une identité distincte; confirmation par son propre OTP e-mail.   |
| `partner.method.suspend`              | ✔                   | ✔                | Suspension immédiate (step-up).                                                   |

`GLOBAL_SUPER_ADMIN` possède toutes les permissions du catalogue. Il est l'approbateur normal de publication; si le demandeur est l'unique `GLOBAL_SUPER_ADMIN`, un `CONFIGURATION_ADMIN` distinct peut approuver (`*`). Le demandeur confirme sa demande avec son OTP e-mail; l'approbateur reçoit une notification et confirme son approbation avec son propre OTP. C'est la validation de la seconde personne qui publie le brouillon. Le courriel seul ne constitue jamais une approbation.

### 3.3 Séparation des responsabilités (RP-10)

Le demandeur et l'approbateur de publication sont **deux identités différentes**. Créer ou modifier un brouillon ne demande pas l'action d'un second acteur. La publication requiert la confirmation OTP du demandeur, puis celle d'un approbateur habilité; sans approbateur distinct, le brouillon reste non publié. La suspension d'urgence ne demande qu'un acteur [DÉCISION].

## 4. Parcours principaux

### 4.1 Référencer un partenaire et une méthode

1. Un `CONFIGURATION_ADMIN` crée le partenaire (`BROUILLON`) avec ses références de contrat.
2. Il crée les méthodes du partenaire, déclare pays, devises, canaux, profils clients, environnements et restrictions.
3. Il déclare les capacités supportées et leurs plafonds techniques par devise.
4. Il passe la méthode en `EN_QUALIFICATION` ; la qualification (tests, contrat) est portée par le cœur 4 et le métier.

Créer un brouillon ne requiert pas d'approbation par un second acteur. Un brouillon de catalogue peut être vide ou être créé à partir d'une version antérieure conservée. Dans ce dernier cas, il s'agit d'une copie modifiable; la version source reste inchangée. Un brouillon vide ne peut pas être publié. Avant publication, les contrats, pays, devises, capacités et qualifications doivent être vérifiés selon les critères d'activation.

### 4.2 Publier un brouillon et activer ses méthodes

```mermaid
sequenceDiagram
    actor R as Demandeur
    actor V as Approbateur distinct
    participant P as partner-service
    participant K as Consommateurs
    R->>P: Demande de publication du brouillon
    P-->>R: OTP e-mail
    R->>P: Confirmation de la demande avec OTP
    P->>P: Cree ApprovalRequest; le brouillon reste non publie
    P-->>V: Notification de demande d approbation
    V->>P: Validation avec son OTP e-mail
    P->>P: Verifie identite distincte et prerequis
    P->>P: Publie le brouillon; catalogVersion N+1 et outbox
    P-->>K: Evenements du nouvel etat publie
```

**Prérequis de publication** : référence de contrat en vigueur, au moins une capacité supportée, au moins un pays et une devise ouverts, **et** attestation de qualification pour chaque méthode proposée `ACTIVE`. Tant que le cœur 4 n'existe pas, l'attestation est **manuelle** (commentaire obligatoire du demandeur) ; le port `IntegrationReadiness` la remplacera par la vérification qu'une configuration d'intégration est publiée [POINT OUVERT 2]. Le demandeur confirme la demande par OTP e-mail; un approbateur distinct valide ensuite avec son propre OTP e-mail. La seconde validation publie le brouillon; aucune approbation par lien ou courriel seul n'est admise.

La publication attribue une nouvelle `catalogVersion`, strictement supérieure à toute version publiée antérieure, même si le contenu provient d'une ancienne version. L'ancienne version n'est pas réactivée ni modifiée : son contenu peut redevenir actuel par copie, vérification et nouvelle publication.

### 4.3 Suspendre, réactiver, désactiver

- **Suspension** (immédiate, un acteur, step-up) : bloque les **nouvelles** opérations (RP-06) ; les opérations en cours vont à leur terme ; le rapprochement continue. Elle s'applique directement à la version active et incrémente `catalogVersion`.
- **Réactivation** : modifier l'état dans un brouillon puis publier celui-ci selon le parcours à deux validations.
- **Désactivation** : modifier l'état dans un brouillon puis publier celui-ci selon le parcours à deux validations; terminale; l'historique et les opérations passées restent consultables.
- **Suspension d'un partenaire** : toutes ses méthodes deviennent indisponibles (disponibilité **dérivée**) sans changer leur état propre ; la levée les rend à nouveau disponibles selon leur état.

### 4.4 Consulter la disponibilité

```mermaid
flowchart LR
    R[Demande d operation] --> S{Methode ACTIVE et partenaire ACTIF ?}
    S -->|Non| X[Indisponible]
    S -->|Oui| T{Capacite supportee ?}
    T -->|Non| X
    T -->|Oui| U{Pays et devise ouverts ?}
    U -->|Non| X
    U -->|Oui| V{Montant dans les plafonds techniques ?}
    V -->|Non| X
    V -->|Oui| W[Methode selectionnable cote catalogue]
```

La **décision finale** appartient au cœur 5 : elle ajoute l'autorisation du client sur la méthode (cœur 2B), les limites de risque (cœur 9) et les frais (cœur 8). Le plafond effectif est le **plus restrictif** entre le plafond technique du partenaire (ici) et les limites de risque (cœur 9).

### 4.5 Parcours dans l'interface (staff-portal, « Catalogue »)

- Liste des partenaires et des méthodes ; filtres par statut, famille, catégorie de présentation, pays, devise. Les groupes visibles incluent Mobile Money, Card et QR Code; une méthode peut avoir une famille Mobile Money et une présentation QR Code.
- **Matrice des capacités** : méthodes en lignes, capacités en colonnes, pays et devises par cellule (vision recommandée par le référentiel, B.2).
- Fiche partenaire : identité, contacts, références de contrat datées, statut, historique.
- Fiche méthode : paramètres, capacités et plafonds, environnements, restrictions, historique, boîte **« À approuver »**.
- Actions avec step-up ; terminales (désactivation) avec confirmation par saisie du code de la méthode.
- Bilingue FR/EN, responsive, mêmes états d'erreur et de réseau que les cœurs 1 et 2.

## 5. Exigences fonctionnelles

| ID       | Exigence                                                                                                                                                                                 | Prio | Critère d'acceptation                                                                                                                                                                                                                                        |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| PAR-F-01 | Fiche partenaire : code unique immuable, noms, type générique `PROVIDER` (valeur unique en V1), pays d'exercice, statut, contacts minimaux.                                              | P0   | Création en `BROUILLON` ; code unique ; contacts absents des événements et du snapshot.                                                                                                                                                                      |
| PAR-F-02 | Références de contrat datées d'un partenaire (numéro, dates de validité, emplacement externe).                                                                                           | P0   | Ajout d'une période sans écraser la précédente ; la période en vigueur est calculable à une date donnée.                                                                                                                                                     |
| PAR-F-03 | Fiche méthode : code unique immuable, famille de paiement, modes de présentation, noms FR/EN, pays, devises, canaux, profils clients, environnements, restrictions.                      | P0   | Les pays et devises doivent être **ouverts** ; un code, une fois la méthode sortie de `BROUILLON`, ne change plus. La famille et le mode de présentation sont distincts; la taxonomie des modes reste à confirmer avec les offres partenaires.               |
| PAR-F-04 | Capacités d'une méthode (liste fermée) : `COLLECTION`, `REFUND`, `CANCELLATION`, `STATUS_CHECK`, `PAYOUT`, `TRANSFER`.                                                                   | P0   | Une capacité est déclarée supportée ou non supportée ; une capacité hors liste est refusée.                                                                                                                                                                  |
| PAR-F-05 | Plafonds techniques par capacité et par devise (minimum, maximum), au format `Money` (ADR-007).                                                                                          | P0   | Minimum ≤ maximum ; devise ouverte et supportée par la méthode ; aucun nombre flottant ; périodes de validité sans chevauchement.                                                                                                                            |
| PAR-F-06 | Remboursement partiel : attribut `supportsPartial` de la capacité `REFUND`.                                                                                                              | P0   | Les opérations de remboursement partiel ne sont proposées que si l'attribut est vrai.                                                                                                                                                                        |
| PAR-F-07 | Référentiels de **pays et devises ouverts** gérés par l'administration (liste ISO validée en format).                                                                                    | P0   | Une devise ou un pays non ouvert ne peut pas être associé à une méthode ; fermer un pays ou une devise utilisés est refusé tant qu'une méthode `ACTIVE` en dépend.                                                                                           |
| PAR-F-08 | Cycle de vie de la méthode : `BROUILLON → EN_QUALIFICATION → ACTIVE ↔ SUSPENDUE → DESACTIVEE`.                                                                                           | P0   | Les changements préparés dans un brouillon ne prennent effet qu'à sa publication; la suspension d'urgence est immédiate; chaque transition produit une entrée d'historique.                                                                                  |
| PAR-F-09 | Publication d'un brouillon par demande OTP du demandeur puis approbation OTP d'une identité distincte.                                                                                   | P0   | Le demandeur ne peut pas approuver sa demande; la seconde validation publie; un `GLOBAL_SUPER_ADMIN` approuve normalement et un `CONFIGURATION_ADMIN` distinct peut le faire si le demandeur est l'unique super-admin; une demande expire (paramètre).       |
| PAR-F-10 | Prérequis de publication vérifiés (contrat en vigueur, capacité, pays/devise, attestation de qualification pour chaque méthode proposée `ACTIVE`).                                       | P0   | Un prérequis manquant bloque la publication avec la liste des manques.                                                                                                                                                                                       |
| PAR-F-11 | Suspension immédiate d'une méthode ou d'un partenaire, un seul acteur, step-up.                                                                                                          | P0   | Effet sur les nouvelles opérations dès la propagation (ADR-006) ; motif obligatoire ; événement émis et `catalogVersion` incrémentée.                                                                                                                        |
| PAR-F-12 | Disponibilité d'un partenaire suspendu **dérivée** : ses méthodes sont indisponibles sans changer d'état.                                                                                | P0   | La levée de suspension du partenaire restaure la disponibilité selon l'état propre de chaque méthode.                                                                                                                                                        |
| PAR-F-13 | `catalogVersion` strictement croissante pour chaque changement persistant de l'état publié qui affecte la disponibilité; portée par les événements concernés.                            | P0   | Les brouillons non publiés n'incrémentent pas la version active. Chaque publication ou changement immédiat effectif reçoit le prochain numéro, sans réutiliser un numéro historique ni créer de trou.                                                        |
| PAR-F-14 | Snapshot interne signé de l'état publié à la version courante (ADR-006 C3).                                                                                                              | P0   | Requête non signée refusée ; snapshot cohérent avec l'unique version publiée active, ou état non initialisé avant la première publication; sans contacts ni secrets.                                                                                         |
| PAR-F-15 | Événements publiés par outbox (ADR-003) : `MethodActivated`, `MethodSuspended`, `MethodReactivated`, `MethodDeactivated`, `PartnerSuspended`, `PartnerReactivated`, `CapabilityChanged`. | P0   | Aucun événement perdu en cas de panne du transport ; consommation idempotente.                                                                                                                                                                               |
| PAR-F-16 | Historique append-only du catalogue (qui, quoi, quand, motif, valeurs avant/après pertinentes).                                                                                          | P0   | Aucune entrée modifiable ni supprimable ; les approbations y figurent avec demandeur et approbateur.                                                                                                                                                         |
| PAR-F-17 | Lecture du catalogue pour le personnel : listes, fiches, matrice et regroupement par catégorie de visualisation.                                                                         | P0   | Filtres, tri, pagination; groupes Mobile Money, Card et QR Code; une méthode peut relever d'une famille et d'un mode de présentation; permissions respectées côté serveur.                                                                                   |
| PAR-F-18 | Interface « Catalogue » du portail du personnel (§4.5).                                                                                                                                  | P0   | Couvre §4.1 à §4.4 ; bilingue ; responsive ; contrôle de concurrence par version (409).                                                                                                                                                                      |
| PAR-F-19 | Pas de suppression physique ; archivage logique d'un partenaire `BROUILLON` jamais utilisé seulement.                                                                                    | P1   | Un partenaire ou une méthode ayant été `ACTIVE` ne peut être ni supprimé ni archivé.                                                                                                                                                                         |
| PAR-F-20 | Consommation de la projection par le helper commun avec échec fermé.                                                                                                                     | P0   | Projection non initialisée ou trop ancienne → méthode indisponible pour les nouvelles opérations (ADR-006 C5).                                                                                                                                               |
| PAR-F-21 | Alerte d'expiration de la référence de contrat.                                                                                                                                          | P1   | Une méthode `ACTIVE` dont le contrat expire sous un délai paramétré génère une alerte visible ; aucune suspension automatique en V1.                                                                                                                         |
| PAR-F-22 | Vue des environnements disponibles et des restrictions connues par méthode.                                                                                                              | P1   | Champs affichés dans la fiche et dans le snapshot (restrictions en texte court).                                                                                                                                                                             |
| PAR-F-23 | Images réutilisables du catalogue pour les méthodes de paiement.                                                                                                                         | P1   | Téléversement limité à 512 000 octets, JPEG/PNG/WebP vérifiés par contenu et réencodés sans métadonnées EXIF ; déduplication SHA-256 ; seules les métadonnées et l'identité de l'actif sont en base, le fichier reste sur stockage persistant hors releases. |
| PAR-F-24 | Une méthode peut référencer une image par `imageId`.                                                                                                                                     | P1   | Le brouillon refuse une référence inconnue ; la copie d'une version réutilise le même UUID ; le snapshot expose uniquement l'UUID et le chemin public dérivé, jamais le contenu binaire ni des métadonnées sensibles.                                        |
| PAR-F-25 | Gabarit de brouillon de démonstration Mobile Money en XAF.                                                                                                                               | P1   | Les données sont explicitement fictives, inactives et non publiées ; aucun nom, logo ou détail de partenaire réel n'est fourni. XAF est conservé comme devise native, sans conversion.                                                                       |

## 6. Règles métier

### 6.1 Règles du référentiel applicables [RÉFÉRENTIEL]

| Règle | Application                                                                                                                                                                                            |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RP-06 | Suspendre ou désactiver une méthode bloque les nouvelles opérations ; les opérations en cours vont à leur terme et le rapprochement continue. Appliquée par les cœurs 5 et 11 à partir des événements. |
| RP-10 | Activation, réactivation et désactivation exigent un approbateur différent du demandeur.                                                                                                               |
| RP-14 | Événements publiés après persistance.                                                                                                                                                                  |
| RP-17 | Toute action sensible produit un événement d'audit.                                                                                                                                                    |

### 6.2 Règles propres au cœur 3 [PROPOSITION]

| Règle    | Énoncé                                                                                                                                                                                                    |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PAR-R-01 | Le partenaire n'est pas le moyen de paiement : toute capacité est portée par une **méthode**, jamais directement par un partenaire.                                                                       |
| PAR-R-02 | Un code de partenaire ou de méthode est immuable une fois la fiche sortie de `BROUILLON`.                                                                                                                 |
| PAR-R-03 | Une condition contractuelle ou un plafond n'est jamais écrasé : une modification ajoute une période datée.                                                                                                |
| PAR-R-04 | Une méthode n'est **sélectionnable** que si la méthode est `ACTIVE`, le partenaire `ACTIF`, la capacité supportée, le pays et la devise ouverts et supportés, et le montant dans les plafonds en vigueur. |
| PAR-R-05 | Le plafond effectif d'une opération est le plus restrictif entre le plafond technique (cœur 3) et les limites de risque (cœur 9).                                                                         |
| PAR-R-06 | La suspension est immédiate; toute publication qui active, réactive ou désactive une méthode exige deux validations OTP par des identités distinctes.                                                     |
| PAR-R-07 | Le catalogue ne contient aucun secret ni détail d'appel HTTP.                                                                                                                                             |
| PAR-R-08 | Suspendre un partenaire rend toutes ses méthodes indisponibles sans modifier leur état propre.                                                                                                            |
| PAR-R-09 | Sans projection fiable, une méthode est considérée indisponible pour les **nouvelles** opérations (échec fermé).                                                                                          |
| PAR-R-10 | Aucune donnée réelle de partenaire n'est introduite par migration ou code ; elle est saisie par l'interface et auditée.                                                                                   |

## 7. Modèle conceptuel et états

### 7.1 Objets métier

`PARTNER`, `PAYMENT_METHOD`, `METHOD_CAPABILITY`, `COUNTRY`, `CURRENCY`, `PARTNER_CONTRACT_REFERENCE` [RÉFÉRENTIEL]. **Ajoutés** [Δ référentiel] : `CAPABILITY_LIMIT` (plafond daté), `CATALOG_EVENT` (historique), `APPROVAL_REQUEST`, `CATALOG_VERSION` (photographie immuable d'un état publié), `OUTBOX_EVENT`. Une version publiée antérieure peut servir de source à un nouveau brouillon; sa publication produit toujours une nouvelle `catalogVersion`. Il y a au plus une version publiée active; avant la première publication, il n'y en a aucune.

```mermaid
erDiagram
    PARTNER ||--o{ PAYMENT_METHOD : propose
    PARTNER ||--o{ PARTNER_CONTRACT_REFERENCE : encadre_par
    PAYMENT_METHOD ||--o{ METHOD_CAPABILITY : expose
    METHOD_CAPABILITY ||--o{ CAPABILITY_LIMIT : plafonne
    PAYMENT_METHOD }o--o{ COUNTRY : disponible_dans
    PAYMENT_METHOD }o--o{ CURRENCY : supporte
    PAYMENT_METHOD ||--o{ APPROVAL_REQUEST : soumise_a
    PAYMENT_METHOD ||--o{ CATALOG_EVENT : historise
    PARTNER ||--o{ CATALOG_EVENT : historise
    CATALOG_VERSION ||--o{ CATALOG_EVENT : regroupe
```

### 7.2 États de la méthode [RÉFÉRENTIEL v0.2]

```mermaid
stateDiagram-v2
    [*] --> BROUILLON
    BROUILLON --> EN_QUALIFICATION : tests et contrat
    EN_QUALIFICATION --> ACTIVE : approbation
    ACTIVE --> SUSPENDUE : suspension immediate
    SUSPENDUE --> ACTIVE : approbation
    ACTIVE --> DESACTIVEE : approbation
    SUSPENDUE --> DESACTIVEE : approbation
    DESACTIVEE --> [*]
```

### 7.3 États du partenaire [PROPOSITION]

`BROUILLON → ACTIF ↔ SUSPENDU → ARCHIVE` (archivage réservé aux partenaires jamais actifs). L'activation d'un partenaire suit la même règle d'approbation que celle d'une méthode.

### 7.4 Familles et profils [PROPOSITION]

Familles de paiement proposées : `MOBILE_MONEY`, `CARD`, `BANK_TRANSFER`. Profils clients : `INDIVIDUAL` seul en V1 [RÉFÉRENTIEL §1.3]. Canaux : à fixer avec le CDC-05 (valeurs réservées : `WEB`, `API`).

Pour la consultation du catalogue et un futur checkout, les catégories visuelles demandées sont **Mobile Money**, **Card** et **QR Code** [DÉCISION d'orientation, 2 déc. 2026]. Le modèle doit distinguer la famille de paiement du mode de présentation : un QR Code peut être une façon de présenter/payer une méthode Mobile Money, plutôt qu'une famille financière concurrente. La taxonomie exacte et le fait qu'une méthode apparaisse dans plusieurs groupes restent à confirmer avec les capacités réelles des partenaires.

### 7.5 Pays et devises

Devises candidates : XAF, EUR, USD. Pays candidats : États de la zone CEMAC (couverture exacte à fixer, référentiel v0.3 §10). Aucune ouverture n'est présumée : l'administration ouvre explicitement chaque pays et chaque devise (ADR-007 M5, M9).

## 8. Partie technique

### 8.1 Service et stack [PROPOSITION]

| Élément             | Choix                                                                                                                                                            |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Service             | `partner-service`, NestJS (même base technique que `auth-service` et `customer-service`), TypeScript strict. Créé à la validation de ce CDC (ADR-001 D9).        |
| Base                | PostgreSQL dédiée (ADR-001 D4).                                                                                                                                  |
| Authentification    | `@kgpay/auth-guard`, permissions du §3.2, step-up `catalog-publication` et `catalog-suspension` [Δ CDC-01 §8.6].                                                 |
| Événements          | ADR-003 (outbox, livraison HTTP signée, inbox) ; versionnement par `catalogVersion` (ADR-006).                                                                   |
| Montants            | ADR-007 : `Money` (chaîne d'entiers + devise).                                                                                                                   |
| Interface           | ADR-005 : TanStack Query, `packages/ui` (StatusBadge, Timeline, ConfirmDialog) ; composants propres au staff-portal pour la matrice et la boîte « À approuver ». |
| Chemin public cible | `/partners/*` ; `/internal/*` protégé par signature (non masquable sur l'hébergeur mutualisé).                                                                   |

### 8.2 API indicative (non contractuelle)

| Groupe                    | Chemins indicatifs                                                                                                                                                                           |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Partenaires               | `GET/POST /partners`, `GET/PATCH /partners/{id}`, `POST /partners/{id}/contracts`, `POST /partners/{id}/suspend`                                                                             |
| Méthodes                  | `GET/POST /partners/{id}/methods`, `GET/PATCH /partners/methods/{id}`, `PUT /partners/methods/{id}/capabilities`, `PUT /partners/methods/{id}/limits`, `POST /partners/methods/{id}/suspend` |
| Brouillons et publication | Création/édition d'un brouillon, demande de publication, approbation distincte par OTP; chemins indicatifs à définir dans le contrat API.                                                    |
| Versions publiées         | `GET /catalog/versions` liste les versions conservées; `GET /catalog/versions/{version}` consulte une version immuable; `POST /catalog/drafts` accepte une `sourceVersion` publiée.          |
| Médias du catalogue       | `GET/POST /catalog/media` (bibliothèque protégée et téléversement), `GET /media/{uuid}` (fichier public immuable).                                                                           |
| Référentiels              | `GET /partners/referentials/countries`, `GET /partners/referentials/currencies`, `PUT` d'ouverture/fermeture                                                                                 |
| Lecture globale           | `GET /partners/matrix`, `GET /partners/history`                                                                                                                                              |
| Interne signé             | `GET /internal/catalog/snapshot`, `POST /internal/events`                                                                                                                                    |
| Exploitation              | `GET /health`, `GET /docs-json` (hors production)                                                                                                                                            |

### 8.3 Événements

**Publiés** (les événements qui affectent l'état publié portent la nouvelle `catalogVersion`; une édition de brouillon ne déclenche pas d'événement de disponibilité)

| Événement                                 | Moment                      | Consommateurs prévus            |
| ----------------------------------------- | --------------------------- | ------------------------------- |
| `MethodActivated` / `MethodReactivated`   | Après approbation           | 2 (2B), 5, 7, 8, 9, 12, 13      |
| `MethodSuspended`                         | Suspension immédiate        | 2 (affichage), 5, 7, 11, 12, 13 |
| `MethodDeactivated`                       | Désactivation               | 2, 5, 7, 11, 12, 13             |
| `PartnerSuspended` / `PartnerReactivated` | Suspension / levée          | 5, 7, 11, 12, 13                |
| `CapabilityChanged`                       | Capacité ou plafond modifié | 5, 7, 8, 9, 13                  |

**Consommés** : aucun en V1.

### 8.4 Paramètres configurables et défauts proposés

| Paramètre                                          | Défaut   | Remarque                |
| -------------------------------------------------- | -------- | ----------------------- |
| Expiration d'une demande d'approbation             | 7 jours  |                         |
| Ancienneté maximale de la projection (échec fermé) | À fixer  | ADR-006 point ouvert 1. |
| Préavis d'alerte d'expiration de contrat           | 30 jours |                         |
| Pagination par défaut                              | 50       | Comme CDC-01.           |

### 8.5 Exigences de sécurité

- Toutes les actions d'écriture protégées par permission et, pour les actions sensibles, par step-up de la catégorie adéquate.
- Les contacts opérationnels (données personnelles) ne sortent jamais du service : ni événements, ni snapshot, ni journaux.
- `/internal/*` : signature obligatoire, rejet des requêtes non signées, rejouées ou hors fenêtre de temps (ADR-003 E5).
- Aucun secret dans le catalogue (PAR-R-07) ; vérification par test automatisé du schéma de snapshot.
- Les fichiers image sont publics et ne doivent contenir ni données personnelles ni renseignements opérationnels. Le serveur vérifie le format réel, réencode JPEG/PNG/WebP, retire les métadonnées EXIF et limite le fichier source et le résultat à 512 000 octets. L'identifiant/URL est public ; le volume doit être persistant et extérieur aux releases.
- `GET /media/{uuid}` est une route relative à `partner-service`. Le routage public de cette route, le volume persistant de production et la compatibilité de l'hébergeur restent des gates de déploiement; aucune décision de routage par chemin n'est présumée.
- Mêmes règles transverses que CDC-01 §8.7.

### 8.6 Observabilité

Journaux structurés avec `correlationId`. Métriques : méthodes par état, demandes d'approbation en attente et âge, `catalogVersion` courante, événements `DEAD`, délai de propagation mesuré côté consommateurs de test.

### 8.7 Stratégie de tests

| Niveau      | À couvrir                                                                                                                                                   |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unitaire    | Machine d'états (transitions permises et interdites), approbation à deux acteurs, calcul de disponibilité, plafonds et chevauchements de périodes, `Money`. |
| Intégration | Persistance, versionnement `catalogVersion` sans trou sous concurrence, outbox, snapshot.                                                                   |
| Contrat     | Consommateur de test qui applique événements et snapshot ; saut de version → resynchronisation ; projection obsolète → échec fermé.                         |
| Sécurité    | Approbation par le demandeur, step-up absent ou d'une autre catégorie, accès par rôle insuffisant, snapshot non signé, contacts absents des sorties.        |
| E2E         | Parcours §4.1 à §4.4 dans le portail du personnel (Playwright).                                                                                             |
| Recette     | `RECETTE-03` après validation de ce CDC (gabarit de RECETTE-01 et RECETTE-02).                                                                              |

### 8.8 Exigences frontend

- Instance `partnerApi` distincte (ADR-005 F1) ; schémas de transport dans `@kgpay/contracts/transport`.
- **Montants** via le module `Money` (ADR-007 M8) : aucune arithmétique flottante, saisie adaptée à l'exposant de la devise.
- Référentiels de pays et devises chargés par l'API et mis en cache à longue durée (ADR-005 F4).
- Matrice : tableau accessible (navigation clavier, libellés textuels en plus des icônes), défilement horizontal interne sur mobile sans faire défiler la page (ADR-002 D6).
- Concurrence : champ `version` sur chaque fiche ; 409 → invitation à recharger.
- Désactivation : confirmation par saisie du code de la méthode.
- Boîte « À approuver » propre au portail du personnel ; extraction vers `packages/ui` seulement si le cœur 7 ou 10 en a le même usage (règle des deux usages, ADR-005 F2).

## 9. Cas limites et exceptions

- **Une seule personne habilitée à approuver** : activation impossible ; message explicite plutôt qu'un contournement.
- **Demande d'approbation expirée** : aucun effet, historique conservé.
- **Contrat expiré sur une méthode `ACTIVE`** : alerte ; la suspension reste une décision humaine (PAR-F-21).
- **Fermeture d'une devise utilisée** : refusée tant qu'une méthode `ACTIVE` en dépend.
- **Deux administrateurs modifient la même fiche** : le second reçoit 409.
- **Suspension pendant une demande de publication en attente** : la suspension immédiate s'applique à la version active; le brouillon en attente doit être revu et ne peut pas rétablir la méthode sans nouvelle validation.
- **Consommateur absent plusieurs versions** : resynchronisation par snapshot, sans rejouer chaque événement manqué.
- **Panne de `partner-service`** : la projection locale sert jusqu'à l'ancienneté maximale, puis échec fermé.
- **Réactivation d'un partenaire dont une méthode était déjà suspendue** : la méthode reste suspendue.
- **Changement de plafond pendant des opérations en cours** : sans effet rétroactif sur les opérations déjà créées ; l'événement `CapabilityChanged` s'applique aux nouvelles.

## 10. Points ouverts

| #   | Point ouvert                                                                               | Recommandation                                                                                                                                                                                                                                                 |
| --- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Liste réelle des partenaires, méthodes et capacités confirmées par contrat.                | Matrice partenaire × méthode × capacité × pays × devise renseignée à partir des contrats et des essais en sandbox, **avant** l'activation de toute méthode.                                                                                                    |
| 2   | Qualification avant le cœur 4.                                                             | Attestation manuelle avec commentaire ; port `IntegrationReadiness` ensuite.                                                                                                                                                                                   |
| 3   | Plafonds techniques : ici ou cœur 9 ?                                                      | Plafond **imposé par le partenaire** ici ; limites de **risque** au cœur 9 ; plafond effectif = le plus restrictif (tranche la réserve du v0.3).                                                                                                               |
| 4   | Droit de suspension pour `OPERATIONS_ADMIN`.                                               | Autorisé en V1 pour réagir vite aux incidents ; à confirmer.                                                                                                                                                                                                   |
| 5   | Remboursement partiel : capacité distincte ?                                               | Attribut `supportsPartial` de `REFUND` (tranche la réserve du v0.3).                                                                                                                                                                                           |
| 6   | Historique des conditions contractuelles par période.                                      | Périodes datées non écrasées (PAR-R-03) (tranche la réserve du v0.3).                                                                                                                                                                                          |
| 7   | Délai de propagation acceptable d'une suspension.                                          | À fixer avec le métier ; mesuré en RECETTE-03 (ADR-006).                                                                                                                                                                                                       |
| 8   | Pays et devises ouverts au démarrage.                                                      | XAF est la devise de référence; les devises effectivement ouvertes restent déterminées par les capacités et contrats confirmés des partenaires. La liste initiale est à confirmer avant l'activation.                                                          |
| 9   | Partenaire carte : encaissement pour compte de tiers, sous-comptes (référentiel v0.3 §10). | Conditionne l'activation d'une méthode carte ; à instruire par contrat, pas par ce CDC.                                                                                                                                                                        |
| 10  | Canaux supportés (`WEB`, `API`…).                                                          | Fixés avec le CDC-05 selon le canal de collecte retenu.                                                                                                                                                                                                        |
| 11  | Portée de la visibilité d'un catalogue publié pour les clients.                            | Le CDC-03 V1 publie l'état actif pour les consommateurs internes autorisés; l'exposition d'une API publique d'intégration reste hors premier incrément (ADR-002 D6). Préciser si « visible par les clients » vise le portail KG Pay ou une future API externe. |
| 12  | Taxonomie des catégories de paiement et de présentation.                                   | Afficher Mobile Money, Card et QR Code; confirmer les familles et modes par les capacités documentées des partenaires, sans confondre rail financier et présentation QR.                                                                                       |
| 13  | Périmètre du checkout hébergé configurable et de l'activation d'un client/marchand.        | Piste hors CDC-03 décrite dans [la note de cadrage](../PISTE-CHECKOUT-MARCHAND.md); à reprendre dans les CDC concernés après arbitrage du profil client et du modèle de fonds.                                                                                 |

## 11. Critères de recette globaux

Le cœur 3 est recevable lorsque :

1. Un `CONFIGURATION_ADMIN` crée un partenaire fictif, une méthode et ses capacités avec plafonds `Money`, sans nombre flottant ni devise implicite.
2. Créer ou modifier un brouillon ne requiert pas d'approbation. Sa publication exige l'OTP du demandeur puis l'OTP d'un approbateur distinct; la seconde validation publie et l'auto-approbation est refusée.
3. Une suspension est immédiate (un acteur, step-up) et produit `MethodSuspended` avec une `catalogVersion` supérieure.
4. Un consommateur de test applique les événements, détecte un saut de version et se resynchronise par snapshot ; une projection obsolète ou absente donne un échec fermé.
5. Un partenaire suspendu rend ses méthodes indisponibles sans modifier leur état propre ; la levée les restaure.
6. Un plafond ou une condition modifiée ajoute une période sans écraser l'ancienne ; l'historique conserve tout.
7. Contacts partenaires, secrets et détails d'appel n'apparaissent ni dans les événements ni dans le snapshot ni dans les journaux.
8. Le snapshot et `/internal/events` refusent les requêtes non signées, rejouées ou hors fenêtre.
9. Aucun événement n'est perdu si `partner-service` est indisponible puis redémarré.
10. L'interface « Catalogue » fonctionne en FR et EN, sur mobile et desktop, avec matrice accessible, concurrence gérée et états d'erreur.
11. `partner-service` démarre seul avec ses seules variables runtime et refuse de démarrer si la configuration est invalide.
12. RECETTE-03 est exécutée et consignée dans `docs/journal/<date>/`.
13. Une image synthétique valide est téléversable, accessible par son URL publique, dédupliquée si elle est identique et rejetée si elle dépasse la limite ou si son contenu ne correspond pas au format annoncé.
14. Un `imageId` valide reste identique entre versions copiées ; une référence inconnue est refusée et aucun détail de stockage ni EXIF ne sort dans le snapshot ou les journaux.

## 12. Impacts, delta par rapport au cœur précédent et journal

### 12.1 Delta par rapport aux cœurs précédents

| Élément                              | Document                        | Modification                                                                                                                                                   |
| ------------------------------------ | ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Incrément 2B                         | CDC-02 §2.2, CUS-F-26           | Débloqué : une demande d'activation référence `partnerCode` et `methodCode` du catalogue, validés contre la projection du cœur 2.                              |
| Événements consommés par le cœur 2   | CDC-02 §8.3                     | Ajout de `MethodSuspended`, `MethodDeactivated`, `PartnerSuspended` (affichage « méthode temporairement indisponible », sans changer l'état des liens, RP-06). |
| Catégories de step-up                | CDC-01 §8.6                     | Ajout de `catalog-publication` et `catalog-suspension`.                                                                                                        |
| Catalogue de permissions             | CDC-01 §8.2                     | Ajout des permissions `partner.*` ; nouvelle version `pv`.                                                                                                     |
| Rôle `OPERATIONS_ADMIN`              | CDC-01 §3.2, CDC-02 §3.1        | Gagne `partner.catalog.read` et `partner.method.suspend`.                                                                                                      |
| Première application réelle de RP-10 | CDC-01 §6.1                     | La publication à deux validations OTP est implémentée localement (ADR-006 C10) ; le cœur 10 pourra la reprendre.                                               |
| Transport d'événements               | ADR-003                         | Ajout du snapshot signé aux points internes ; rappel que `/internal/*` n'est pas masquable sur l'hébergeur mutualisé.                                          |
| Montants                             | ADR-001 D10, ADR-002 §8 point 6 | Précisés et tranchés par ADR-007.                                                                                                                              |
| Packages partagés                    | ADR-001 §4                      | `@kgpay/contracts` : `Money`, devises, schémas ; `@kgpay/common` : helper de projection versionnée, helpers `Money`.                                           |
| Interface                            | ADR-005                         | Premier usage de la règle des deux usages pour la boîte « À approuver » (restée locale).                                                                       |

### 12.2 Écarts à reporter dans le référentiel (v0.4)

1. Ajouter `CAPABILITY_LIMIT`, `APPROVAL_REQUEST`, `CATALOG_VERSION` au modèle du cœur 3.
2. Préciser la disponibilité dérivée d'un partenaire suspendu.
3. Ajouter les événements du §8.3 au catalogue d'événements.
4. Ajouter les règles PAR-R-01 à PAR-R-10.
5. Consigner la résolution des trois réserves du cœur 3 (plafonds, remboursement partiel, historique contractuel).

### 12.3 Impacts sur les cœurs suivants

| Cœur                             | Impact                                                                                                                                  |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 4 Configuration des intégrations | Module du même service ; fournit `IntegrationReadiness` pour remplacer l'attestation manuelle ; référence `methodCode` et `capability`. |
| 5 Orchestration                  | Utilise la projection pour sélectionner une méthode ; échec fermé ; refuse les nouvelles opérations sur méthode suspendue (RP-06).      |
| 7 Versements                     | Utilise `PAYOUT` et `TRANSFER` et leurs plafonds.                                                                                       |
| 8 Tarification                   | S'appuie sur partenaire, méthode, devise ; frais partenaire propres au cœur 8.                                                          |
| 9 Risque                         | Plafonds de risque ; plafond effectif = le plus restrictif.                                                                             |
| 11 Rapprochement                 | Continue sur méthodes suspendues ou désactivées (RP-06).                                                                                |
| 12 Notifications / 13 Audit      | Consomment les événements du catalogue.                                                                                                 |

### 12.4 Journal des décisions du cœur 3

| Décision                                                                                                                                                                                                                                                                           | Origine                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Service `partner-service`, module catalogue puis module intégration                                                                                                                                                                                                                | [PROPOSITION] (ADR-001)                                                                                      |
| Une seule version publiée et active à la fois; brouillon vide ou copié d'une ancienne version; publication sous un nouveau numéro monotone                                                                                                                                         | [DÉCISION] du porteur, 2 déc. 2026                                                                           |
| Publication après OTP du demandeur puis OTP d'un approbateur distinct; `GLOBAL_SUPER_ADMIN` normalement, `CONFIGURATION_ADMIN` distinct si le demandeur est l'unique super-admin; pas d'auto-approbation                                                                           | [DÉCISION] du porteur, 2 déc. 2026                                                                           |
| Catalogue vide créable comme brouillon, mais non publiable                                                                                                                                                                                                                         | [DÉCISION] du porteur, 2 déc. 2026                                                                           |
| Projection locale + snapshot, échec fermé                                                                                                                                                                                                                                          | [PROPOSITION] (ADR-006)                                                                                      |
| Publication à deux validations OTP, suspension immédiate                                                                                                                                                                                                                           | [DÉCISION] du porteur, 2 déc. 2026; détail dans ADR-006 C10                                                  |
| Type de partenaire `PROVIDER`, unique catégorie générique en V1                                                                                                                                                                                                                    | [DÉCISION] du porteur, 3 déc. 2026                                                                           |
| Restriction libre non exposée par le snapshot jusqu'à validation d'un format sûr                                                                                                                                                                                                   | [POINT OUVERT] — implémentation conservatrice pour éviter la fuite de détails opérationnels                  |
| Images de méthode : JPEG/PNG/WebP, 512 000 octets, contenu validé/réencodé, suppression EXIF, déduplication SHA-256, UUID et fichier public sur volume persistant extérieur aux releases                                                                                           | [DÉCISION] du porteur, 3 déc. 2026                                                                           |
| Amorçage initial idempotent : brouillon `BETTERPAY_DEMO` / « BetterPay (demo fictive) » et méthode générique Mobile Money CM/XAF; statuts `BROUILLON`, aucune donnée contractuelle ou capacité active, aucune publication automatique; images réutilisées par UUID dans les copies | [DÉCISION] du porteur, 3 déc. 2026                                                                           |
| Routage public de `/media/{uuid}` et disponibilité du volume sur l'hébergeur cible                                                                                                                                                                                                 | [POINT OUVERT] — déploiement non validé; route servie par `partner-service`, sans décision de proxy présumée |
| Plafonds techniques ici, plafonds de risque au cœur 9                                                                                                                                                                                                                              | [PROPOSITION]                                                                                                |
| Remboursement partiel = attribut de `REFUND`                                                                                                                                                                                                                                       | [PROPOSITION]                                                                                                |
| Montants partenaires et plafonds conservés dans la devise native; XAF devise de référence; aucune équivalence calculée par CDC-03 avant validation de la politique de change                                                                                                       | [DÉCISION] du porteur, 2 déc. 2026; représentation `Money` d'ADR-007 encore proposée                         |
| Pays et devises ouverts gérés par l'administration                                                                                                                                                                                                                                 | [PROPOSITION]                                                                                                |
| Aucune donnée partenaire réelle dans le code                                                                                                                                                                                                                                       | [PROPOSITION]                                                                                                |
