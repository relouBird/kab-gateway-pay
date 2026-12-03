# CDC-02 — Cycle de vie client

**Projet :** KG Pay (Kab Gateway Payment)
**Cœur métier :** 2 — Gestion du cycle de vie client
**Service porteur :** `customer-service` (nouveau)
**Interfaces :** `apps/customer-portal` (dossier du client), `apps/staff-portal` (examen et décisions)
**Version du CDC :** 0.2 — Cadrage 2A validé pour implémentation backend ; prérequis métier et production explicités
**Date :** 29 novembre 2026
**Cœur précédent :** CDC-01 — Identité et contrôle des accès
**Condition d'entrée :** porte G1 déclarée satisfaite par le porteur du projet le 29 novembre 2026
**Sources :** référentiel v0.3 (§5.2, §7.1, annexe A cœur 2, B.1 cœur 2, RP-07, RP-08, RP-09, RP-15), CDC-01, ADR-001 à ADR-005
**ADR liés :** ADR-003 (événements), ADR-004 (documents), ADR-005 (frontend)

**Légende des marqueurs**

- **[RÉFÉRENTIEL]** : établi dans le référentiel v0.3.
- **[DÉCISION]** : choix exprimé par le porteur du projet.
- **[PROPOSITION]** : choix proposé ici, à valider. Les valeurs chiffrées sont des défauts configurables, jamais des engagements.
- **[POINT OUVERT]** : dépend d'une information ou d'une décision manquante.
- **Δ** : modification d'un élément du cœur précédent ou d'un document existant (voir §12).

---

## 1. Résumé exécutif

Le cœur 2 répond à : **qui est le client, et où en est son dossier ?** Il crée le dossier du client dès que son identité est vérifiée (événement `IdentityRegistered`), guide le client dans la complétion de son **profil** et le dépôt de ses **pièces**, organise l'**examen** par le personnel, rend la **décision** (valider, demander un complément, rejeter) et gère la **suspension**, la **réactivation** et la **clôture**. Dans un second incrément (2B), il suivra l'**activation par partenaire et par méthode de paiement**.

Il ne crée pas d'identité ni de session (cœur 1), ne porte ni solde ni opération (cœurs 5, 6, 7), ne fixe pas les obligations réglementaires de connaissance du client (cœur 9, validation juridique) et ne crée pas de compte chez un partenaire : il pilote le dossier et **enregistre le résultat** des démarches [RÉFÉRENTIEL].

**Ce que livre la V1 (incrément 2A)** : création automatique du client, dossier avec profil et pièces, soumission, contrôle de complétude, examen manuel avec décision, historique, suspension / réactivation / clôture, détection de doublons à titre d'alerte, événements vers les autres cœurs, et les deux interfaces (client et personnel). **Incrément 2B** : demandes d'activation et liens client-partenaire, dépend du cœur 3.

## 2. Périmètre

### 2.1 Dans le périmètre V1 (incrément 2A)

- Création du `CUSTOMER` à la réception de `IdentityRegistered`, avec un dossier en `BROUILLON`.
- Profil du client, pièces justificatives, soumission, contrôle de complétude.
- Examen par le personnel : prise en charge simple, commentaires internes, demande de complément, validation, rejet.
- Suspension, réactivation, clôture d'un client (RP-07, RP-08).
- Nouvelle demande après rejet, dossier lié à l'ancien (RP-15).
- Historique complet et non écrasé de chaque dossier.
- Alerte de doublon d'identité (jamais de rejet automatique).
- Administration dans le back-office de versions de formulaires, de critères de pièces et de motifs de rejet ; chaque nouvelle publication s'applique aux nouveaux dossiers.
- Préférence de langue du compte propagée depuis `auth-service` pour les communications du dossier.
- Statut global dérivé (RP-09).
- Événements du §8.3 ; permissions du §3.2.
- Interfaces client et personnel du §4.6 et de ce CDC (IAM-F-24 devient implémentable).

### 2.2 Incrément 2B (dépend du cœur 3)

Le 2B backend associe un client à un partenaire et à une ou plusieurs méthodes du catalogue courant (`CUSTOMER_PROVIDER_LINK`, `CUSTOMER_ACTIVATION_REQUEST`). Le personnel démarre directement à `EN_COURS` ; `DEMANDEE` est omis. Les transitions admises sont `EN_COURS → ACTIVE / REFUSEE`, `ACTIVE → SUSPENDUE` et `SUSPENDUE → ACTIVE` ; `REFUSEE` est terminale dans ce premier incrément. Chaque transition exige un step-up OTP et une permission dédiée ; la création en `EN_COURS` exige la permission, sans step-up. Une seule identité intervient par décision, sans approbation par une seconde identité.

Le client consulte ses états par méthode et la progression (`méthodes ACTIVE / méthodes configurées`, arrondie à l'entier inférieur) ; il ne demande ni ne modifie une activation. Le statut global reste dérivé du dossier et des activations : `ACTIF` exige un dossier `VALIDE` et au moins une méthode `ACTIVE`.

La projection locale des méthodes est alimentée par un snapshot signé du cœur 3 puis rafraîchie après chaque événement signé. Le curseur d'événement est monotone, car une suspension urgente peut changer le snapshot sans incrémenter le numéro de catalogue. La synchronisation initiale ou opérateur passe par `POST /internal/partner-catalog/sync`, signé HMAC. Seuls les champs publics nécessaires à la sélection et à l'affichage sont projetés ; secrets, contacts et détails opérationnels sont exclus.

`CUSTOMER_CONFIGURATION` et les paramètres JSON propres au client sont hors de ce premier 2B. Le cœur 5 reste responsable du contrôle transactionnel de l'éligibilité en production ; cette implémentation ne contient ni orchestration ni décision financière.

### 2.3 Hors périmètre V1

- Comptes bancaires bénéficiaires : le v0.3 les cite au cœur 2 (schéma) et au cœur 7 (liste d'objets). **Recommandation** : propriété fonctionnelle du cœur 7, décidée dans le CDC-07 ; non développés ici [POINT OUVERT 4].
- Niveaux de KYC, contrôles de listes et sanctions, limites par client : cœur 9.
- File de travail générale, escalade, SLA : cœur 10 (le cœur 2 n'offre qu'une affectation simple).
- Réexamen périodique automatique et rappels d'expiration de pièces : P2 (les dates d'expiration sont capturées dès la V1).
- Plusieurs utilisateurs par client, clients entreprises : hors périmètre produit [RÉFÉRENTIEL].
- Notifications riches (SMS, push) : cœur 12.

### 2.4 Frontières : ce que ce cœur ne fait pas [RÉFÉRENTIEL]

- Il ne décide pas de l'éligibilité financière d'une opération (cœurs 5, 7, 9) ; il fournit le statut du client et du dossier.
- Il ne détient pas les identifiants de connexion ni l'e-mail de référence (cœur 1) ; il en garde une **copie de contact** tenue à jour par événement.
- Il ne comptabilise rien.

## 3. Acteurs, rôles et permissions

### 3.1 Acteurs

| Acteur                       | Rôle dans le cœur 2                                                                                                                              |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `CUSTOMER` (sujet du cœur 1) | Complète son dossier, dépose ses pièces, soumet, consulte son statut. N'accède qu'à **son** dossier (propriété vérifiée par `customer-service`). |
| `OPERATIONS_ADMIN`           | Examine, commente, demande un complément, valide, rejette, suspend, réactive, clôture et gère les activations client (2B).                       |
| `GLOBAL_SUPER_ADMIN`         | Toutes les permissions du catalogue (CDC-01 §3.2).                                                                                               |
| `CONFIGURATION_ADMIN`        | Gère les catalogues client (champs, exigences documentaires et motifs de rejet) ; ne traite pas les dossiers.                                    |

### 3.2 Permissions publiées par ce cœur [Δ catalogue CDC-01]

Format `domaine.ressource.action` (CDC-01 §8.2). Elles sont ajoutées au catalogue versionné de `@kgpay/contracts` (nouvelle version `pv`).

| Permission | CUSTOMER | OPERATIONS_ADMIN | CONFIGURATION_ADMIN | Remarque |
| --- | --- | --- | --- |
| `customer.self.read` | ✔ | — | — | Lire son client et son dossier. |
| `customer.self.write` | ✔ | — | — | Compléter, déposer, soumettre. |
| `customer.file.read` | — | ✔ | — | Lister et consulter les dossiers. |
| `customer.file.assign` | — | ✔ | — | S'affecter ou affecter un dossier. |
| `customer.file.comment` | — | ✔ | — | Notes internes. |
| `customer.file.request-complement` | — | ✔ | — | Demander un complément. |
| `customer.file.validate` | — | ✔ | — | Valider (step-up). |
| `customer.file.reject` | — | ✔ | — | Rejeter (step-up). |
| `customer.document.read` | — | ✔ | — | Lire le contenu d'une pièce (audité, ADR-004 S9). |
| `customer.activation.manage` | — | ✔ | — | Démarrer et décider une activation client (2B) ; step-up sur chaque transition d'état. |
| `customer.account.suspend` / `.reactivate` / `.close` | — | ✔ | — | Cycle de vie du client (step-up). |
| `customer.catalog.read` | — | — | ✔ | Lire les versions et catalogues de formulaire. |
| `customer.catalog.manage` | — | — | ✔ | Créer et modifier un brouillon ; une version publiée n'est jamais modifiée. |
| `customer.catalog.publish` | — | — | ✔ | Publier une nouvelle version (step-up requis). |

`GLOBAL_SUPER_ADMIN` détient toutes les permissions du catalogue. Les permissions `customer.*` sont sélectionnables pour les rôles personnalisés conformément à la politique du cœur 2. Le catalogue passe à `pv=4` avec `customer.activation.manage` ; les jetons émis sous l'ancienne version doivent être renouvelés. La publication d'un catalogue exige le step-up même pour un rôle qui détient `customer.catalog.publish`.

### 3.3 Séparation des responsabilités

- Un client ne peut jamais décider sur son propre dossier (un `CUSTOMER` n'a aucune permission `customer.file.*`).
- En 2A, il n'y a pas de seconde approbation distincte de l'instruction ; le step-up protège les décisions et actions de cycle de vie. Une seconde validation fondée sur le risque est reportée au cœur 9.
- En 2B, une seule identité du personnel démarre ou décide chaque activation ; les transitions d'état exigent le step-up `customer-decision`. Aucun contrôle à deux identités n'est ajouté.

## 4. Parcours principaux

### 4.1 Création du client et du dossier

```mermaid
sequenceDiagram
    actor C as Client
    participant P as customer-portal
    participant A as auth-service
    participant K as customer-service
    C->>P: Inscription et verification e-mail
    P->>A: Cœur 1
    A-->>K: IdentityRegistered via outbox
    K->>K: Inbox idempotente puis creation CUSTOMER et dossier BROUILLON
    C->>P: Connexion avec OTP
    P->>K: GET customer et dossier courant
    K-->>P: Statut dossier BROUILLON
    C->>P: Profil puis pieces puis soumission
    P->>K: POST submit
    K->>K: Controle de completude
    K-->>P: SOUMIS puis A_VERIFIER ou INCOMPLET
```

Si le client se connecte **avant** que l'événement soit traité, `GET /customers/me` répond « en préparation » (état transitoire, voir CUS-F-01) ; le portail réessaie, il ne crée jamais lui-même le client.

### 4.2 Complétion et soumission

1. Le client renseigne son profil (§7.3) et dépose les pièces requises (§7.4). Chaque modification est sauvegardée en brouillon.
2. Il lance la soumission après une **confirmation explicite** (non annulable, ADR-005 F9).
3. Le contrôle de complétude vérifie les champs obligatoires et les pièces requises : **complet** → `A_VERIFIER` ; **incomplet** → `INCOMPLET` avec la liste des manques.
4. Si la soumission initiale est `INCOMPLET`, le client peut corriger uniquement les champs et pièces signalés manquants, sans attendre une demande du personnel. Une soumission complète (`A_VERIFIER`) fige le dossier ; après une demande du personnel, seuls les éléments explicitement demandés peuvent être modifiés.

### 4.3 Examen et décision

1. Un agent s'affecte un dossier `A_VERIFIER`, consulte profil, pièces et alertes de doublon.
2. Il peut commenter en interne, puis : **demander un complément** (→ `INCOMPLET`), **valider** (→ `VALIDE`) ou **rejeter** (→ `REJETE`, motif obligatoire).
3. Valider, rejeter, suspendre, réactiver et clôturer exigent un **step-up** (catégorie `customer-decision`) [Δ CDC-01 §8.6].
4. Chaque décision produit un événement d'historique et un événement vers les autres cœurs.

### 4.4 Complément demandé

L'agent désigne les éléments à compléter (champs ou types de pièces) et rédige un message au client. Le client voit la demande, complète uniquement ces éléments, et soumet à nouveau : le dossier repasse `SOUMIS` → contrôle → `A_VERIFIER`. Ce parcours s'applique après examen ; il est distinct de l'auto-correction des manques détectés lors de la soumission initiale.

### 4.5 Rejet et nouvelle demande

Un dossier `REJETE` est définitif (RP-15). Le client peut ouvrir une **nouvelle demande** : un nouveau dossier `BROUILLON` est créé, lié à l'ancien (`previousFileId`), avec préremplissage du **profil** uniquement ; les pièces sont redéposées. Le nombre de nouvelles demandes est borné par un paramètre.

### 4.6 Suspension, réactivation, clôture

- **Suspension** : bloque toute nouvelle opération et tout versement (RP-07) via l'événement `CustomerSuspended` ; le client reste connecté pour consulter ses opérations en cours (IAM-R-05).
- **Réactivation** : retour à l'état précédent valide.
- **Clôture** : impossible tant qu'un solde non nul, une réservation ou une opération non terminale existe (RP-08). Tant que les cœurs 5, 6 et 7 n'existent pas, le contrôle passe par un port `ClosureEligibility` dont l'adaptateur par défaut déclare « aucune obligation » ; **le CDC-06 remplace cet adaptateur** et ajoute un test de contrat bloquant [POINT OUVERT 3].

### 4.7 Parcours dans les interfaces

**customer-portal** (zone « Mon dossier », `/file`) :

- Trois états affichés **séparément** : _Identité_, _Dossier_, _Activation_ (2B, absent en 2A). Une identité active n'est jamais présentée comme un dossier validé (IAM-F-24).
- Assistant en étapes : profil → pièces → vérification → soumission ; indicateur d'enregistrement du brouillon ; liste des manques en cas d'`INCOMPLET`.
- Message de complément du personnel affiché tel quel ; motif de rejet affiché par code traduit.
- Pièces : ajout (caméra sur mobile), aperçu, remplacement, suppression d'un brouillon avec fenêtre annulable de deux secondes (ADR-005 F9).
- Après `REJETE` : action « Nouvelle demande ». Après `SUSPENDU` ou `CLOTURE` : message explicatif, historique en lecture seule.

**staff-portal** (zone « Dossiers clients », `/customers/files`) :

- Liste filtrable (statut, affecté, période), recherche, pagination.
- Fiche : profil, pièces avec visionneuse (contenu chargé à la demande, audité), alertes de doublon, historique, notes internes (jamais visibles du client).
- Actions avec confirmation et step-up : demander un complément, valider, rejeter, suspendre, réactiver, clôturer.
- Éditeur de catalogues réservé aux permissions `customer.catalog.*` : champs typés, exigences de pièces, motifs de rejet, aperçu et publication d'une nouvelle version avec step-up. Une définition utilisée ne peut pas être supprimée.
- Les actions non permises sont masquées à titre ergonomique ; le backend contrôle chaque appel.

Toutes les interfaces sont bilingues (FR/EN) et responsive (CDC-01 IAM-F-23).

## 5. Exigences fonctionnelles

Priorités : **P0** indispensable à l'incrément 2A, **P1** souhaitable en 2A, **P2** après 2A, **2B** incrément suivant.

| ID       | Exigence                                                                                                                         | Prio | Critère d'acceptation                                                                                                                                                                                                                                   |
| -------- | -------------------------------------------------------------------------------------------------------------------------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CUS-F-01 | Créer un `CUSTOMER` et un dossier `BROUILLON` à la réception d'`IdentityRegistered`.                                             | P0   | Un seul client par `identityId`, même si l'événement est reçu plusieurs fois ; avant traitement, `GET /customers/me` répond « en préparation ».                                                                                                         |
| CUS-F-02 | Tenir à jour la copie de contact (e-mail, téléphone) par événements du cœur 1.                                                   | P0   | Après `IdentityContactChanged`, le personnel voit le contact à jour ; le client ne peut pas modifier l'e-mail ici.                                                                                                                                      |
| CUS-F-03 | Saisie du profil en brouillon avec sauvegarde progressive.                                                                       | P0   | Les champs du §7.3 sont validés côté serveur ; une modification concurrente produit un 409 (ADR-005 F8).                                                                                                                                                |
| CUS-F-04 | Catalogue versionné des champs et pièces requis.                                                                                 | P0   | Le dossier est lié à la version publiée au moment de sa création ; le contrôle de complétude utilise cette version jusqu'à la clôture.                                                                                                                  |
| CUS-F-05 | Soumission avec contrôle de complétude.                                                                                          | P0   | Dossier complet → `A_VERIFIER` ; incomplet → `INCOMPLET` avec la liste des manques, seuls ces éléments manquants peuvent être corrigés avant examen ; une soumission complète fige le contenu.                                                          |
| CUS-F-06 | Dépôt de pièces (JPEG, PNG, PDF) conformément à ADR-004.                                                                         | P0   | Types vérifiés par signature, taille limitée, nom assaini ; un fichier invalide est refusé avec une erreur normalisée.                                                                                                                                  |
| CUS-F-07 | Versions de pièces : un remplacement crée une nouvelle version ; l'ancienne reste consultable par le personnel.                  | P0   | Aucune pièce d'un dossier soumis n'est supprimée ni écrasée.                                                                                                                                                                                            |
| CUS-F-08 | Lecture de pièces protégée : propriété, permission, `no-store`, jamais d'URL publique ; audit de toute lecture par le personnel. | P0   | Un client ne lit pas la pièce d'un autre ; un agent sans `customer.document.read` est refusé ; chaque lecture produit un événement d'audit.                                                                                                             |
| CUS-F-09 | Suppression logique d'une pièce uniquement dans un dossier `BROUILLON`.                                                          | P0   | La suppression d'une pièce d'un dossier soumis est refusée.                                                                                                                                                                                             |
| CUS-F-10 | Affectation simple d'un dossier à un agent et notes internes.                                                                    | P0   | L'affectation et chaque note sont horodatées et attribuées ; le client ne voit jamais les notes internes.                                                                                                                                               |
| CUS-F-11 | Demande de complément structurée (éléments + message).                                                                           | P0   | Le dossier passe `INCOMPLET` ; le client voit les éléments demandés et le message ; l'historique conserve la demande.                                                                                                                                   |
| CUS-F-12 | Validation d'un dossier.                                                                                                         | P0   | Step-up requis ; état `VALIDE` ; événement `CustomerFileValidated` ; l'historique garde instructeur et horodatage.                                                                                                                                      |
| CUS-F-13 | Rejet d'un dossier avec motif issu du catalogue versionné et détails au client.                                                  | P0   | Step-up requis ; état `REJETE` définitif ; `OTHER` exige une explication ; le code, les libellés FR/EN et les détails utiles sont historisés ; événement `CustomerFileRejected`.                                                                        |
| CUS-F-14 | Nouvelle demande après rejet, dossier lié (RP-15).                                                                               | P0   | Nouveau dossier `BROUILLON` avec `previousFileId` ; profil prérempli ; ancien dossier inchangé ; borne de nouvelles demandes respectée.                                                                                                                 |
| CUS-F-15 | Suspension et réactivation d'un client (RP-07).                                                                                  | P0   | Step-up requis ; `CustomerSuspended` publié ; le client reste connecté en lecture ; réactivation restaure l'état précédent.                                                                                                                             |
| CUS-F-16 | Clôture d'un client (RP-08) via le port `ClosureEligibility`.                                                                    | P0   | Refusée si le port signale une obligation ; sinon `CLOTURE` terminal et `CustomerClosed` publié.                                                                                                                                                        |
| CUS-F-17 | Statut global dérivé (RP-09) : dossier `VALIDE` et au moins un lien `ACTIVE`.                                                    | P0   | En 2A, un client validé apparaît « validé, sans activation » ; l'autorisation reste évaluée par méthode.                                                                                                                                                |
| CUS-F-18 | Historique append-only de chaque dossier (`FILE_EVENT`).                                                                         | P0   | Chaque transition, décision, complément et lecture sensible y figure ; aucune ligne n'est modifiable ni supprimable.                                                                                                                                    |
| CUS-F-19 | Alerte de doublon d'identité à l'examen.                                                                                         | P1   | Après validation des champs et clés de comparaison, un profil et/ou un numéro de pièce déjà vus déclenche une alerte visible du personnel ; **aucun rejet automatique**.                                                                                |
| CUS-F-20 | Consommation d'`IdentityDisabled` pour un `CUSTOMER`.                                                                            | P1   | Le client passe `SUSPENDU` (motif `IDENTITY_DISABLED`), événement émis.                                                                                                                                                                                 |
| CUS-F-21 | Émission d'événements via Transactional Outbox et consommation via inbox idempotente (ADR-003).                                  | P0   | Aucun événement perdu en cas de panne du transport ; un événement rejoué n'a aucun nouvel effet.                                                                                                                                                        |
| CUS-F-22 | Notification du client lors des changements d'état du dossier.                                                                   | P1   | Un e-mail bilingue est envoyé pour complément, validation, rejet (port `Notifier`, adaptateur SMTP, Maildev en développement). Aucune donnée sensible dans le message.                                                                                  |
| CUS-F-23 | Interface client « Mon dossier » (§4.7).                                                                                         | P0   | Couvre les parcours §4.1 à §4.6 ; les trois états sont distincts ; bilingue ; responsive.                                                                                                                                                               |
| CUS-F-24 | Interface personnel « Dossiers clients » (§4.7).                                                                                 | P0   | Liste, fiche, actions avec step-up ; permissions respectées côté serveur.                                                                                                                                                                               |
| CUS-F-25 | Réexamen périodique et alertes d'expiration de pièces.                                                                           | P2   | Hors 2A ; les dates d'expiration sont déjà stockées.                                                                                                                                                                                                    |
| CUS-F-26 | Demandes d'activation et liens client-partenaire par méthode (RP-06, RP-09).                                                     | 2B   | Personnel seul ; création directe en `EN_COURS` (sans `DEMANDEE`), puis `ACTIVE` / `REFUSEE` ou `SUSPENDUE` selon les transitions documentées en §2.2 ; step-up sur chaque transition ; historique append-only, progression par méthode et projection signée du cœur 3. |
| CUS-F-27 | Administrer des versions de formulaire, de catalogue documentaire et de motifs de rejet.                                         | P0   | `CONFIGURATION_ADMIN` (ou `GLOBAL_SUPER_ADMIN`) crée un brouillon et le publie avec step-up ; une définition publiée est immuable ; un champ utilisé ne peut pas être supprimé physiquement et peut seulement être archivé pour les nouvelles versions. |
| CUS-F-28 | Conserver la préférence de langue du client pour les communications du dossier.                                                  | P0   | `customer-service` reçoit `IdentityRegistered` et `IdentityLocaleChanged` ; les e-mails de statut utilisent la préférence `fr`/`en` courante.                                                                                                           |

## 6. Règles métier

### 6.1 Règles du référentiel applicables [RÉFÉRENTIEL]

| Règle | Application                                                                                                                                                         |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RP-07 | Un client suspendu ne crée plus d'opération ni de versement ; les opérations en cours sont suivies. Appliquée par les cœurs 5 et 7 à partir de `CustomerSuspended`. |
| RP-08 | Clôture impossible avec solde non nul, réservation ou opération non terminale (port `ClosureEligibility`).                                                          |
| RP-09 | Statut global dérivé ; autorisation évaluée par méthode.                                                                                                            |
| RP-14 | Événements publiés après persistance (outbox).                                                                                                                      |
| RP-15 | Dossier rejeté jamais rouvert ; nouvelle demande = nouveau dossier lié.                                                                                             |
| RP-17 | Toute action sensible produit un événement d'audit.                                                                                                                 |

### 6.2 Règles propres au cœur 2 [PROPOSITION]

| Règle    | Énoncé                                                                                                                                                                                                                                                |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| CUS-R-01 | Un `identityId` correspond à un seul `CUSTOMER` ; un `CUSTOMER` a un seul dossier **courant**.                                                                                                                                                        |
| CUS-R-02 [DÉCISION — 2026-11-30] | Une soumission complète fige le dossier. Après une demande de complément du personnel, seuls les éléments demandés sont modifiables ; avant examen, un dossier initialement `INCOMPLET` n'autorise la correction que des éléments signalés manquants. |
| CUS-R-03 | Un dossier `REJETE` ou `CLOTURE` est terminal et n'est jamais modifié.                                                                                                                                                                                |
| CUS-R-04 | Une décision (valider, rejeter, suspendre, réactiver, clôturer) exige une preuve de step-up valide et produit une entrée d'historique et un événement.                                                                                                |
| CUS-R-05 | Le client n'accède qu'à son propre dossier ; la propriété est vérifiée à chaque requête sur l'`identityId` du jeton, jamais sur un identifiant fourni par le client.                                                                                  |
| CUS-R-06 | Les notes internes ne sont jamais exposées au client ; le message de complément et le motif de rejet sont des champs distincts, destinés au client.                                                                                                   |
| CUS-R-07 | Une alerte de doublon informe l'agent ; elle ne bloque ni ne rejette automatiquement.                                                                                                                                                                 |
| CUS-R-08 | Réactiver un client restaure exactement l'état qu'il avait avant la suspension ; un client `CLOTURE` ne peut pas être réactivé.                                                                                                                       |
| CUS-R-09 | La clôture d'un client ne désactive pas son identité (cœur 1) ; le portail affiche un état clos en lecture seule.                                                                                                                                     |
| CUS-R-10 | Aucune pièce d'un dossier soumis n'est supprimée physiquement ; la durée de conservation est fixée avec le juridique.                                                                                                                                 |

## 7. Modèle conceptuel et états

### 7.1 Objets métier

`CUSTOMER`, `CUSTOMER_PROFILE`, `CUSTOMER_DOCUMENT`, `CUSTOMER_ACTIVATION_REQUEST`, `CUSTOMER_PROVIDER_LINK`, `CUSTOMER_CONFIGURATION` [RÉFÉRENTIEL]. En 2B, `CUSTOMER_ACTIVATION_REQUEST` et `CUSTOMER_PROVIDER_LINK` sont implémentés ; `CUSTOMER_CONFIGURATION` reste hors périmètre, sans champ libre JSON. **Ajoutés** [Δ référentiel] : `CUSTOMER_FILE` (dossier, pour porter RP-15), `DOCUMENT_VERSION`, `FILE_EVENT`, `FILE_COMMENT`, `COMPLEMENT_REQUEST`, `INBOX_EVENT`, `OUTBOX_EVENT`, `CUSTOMER_ACTIVATION_HISTORY` et la projection locale du catalogue partenaire.

```mermaid
erDiagram
    CUSTOMER ||--o{ CUSTOMER_FILE : possede
    CUSTOMER_FILE ||--|| CUSTOMER_PROFILE : decrit
    CUSTOMER_FILE ||--o{ CUSTOMER_DOCUMENT : contient
    CUSTOMER_DOCUMENT ||--|{ DOCUMENT_VERSION : versionne
    CUSTOMER_FILE ||--o{ FILE_EVENT : historise
    CUSTOMER_FILE ||--o{ FILE_COMMENT : annote
    CUSTOMER_FILE ||--o{ COMPLEMENT_REQUEST : demande
    CUSTOMER_FILE }o--o| CUSTOMER_FILE : remplace
    CUSTOMER ||--o{ CUSTOMER_PROVIDER_LINK : active_chez
    CUSTOMER_PROVIDER_LINK ||--o{ CUSTOMER_ACTIVATION_REQUEST : configure
    CUSTOMER_ACTIVATION_REQUEST ||--o{ CUSTOMER_ACTIVATION_HISTORY : historise
```

### 7.2 États du dossier [RÉFÉRENTIEL v0.2]

```mermaid
stateDiagram-v2
    [*] --> BROUILLON
    BROUILLON --> SOUMIS : soumission
    SOUMIS --> A_VERIFIER : dossier complet
    SOUMIS --> INCOMPLET : elements manquants
    A_VERIFIER --> INCOMPLET : complement demande
    INCOMPLET --> SOUMIS : complement fourni
    A_VERIFIER --> VALIDE : agent valide
    A_VERIFIER --> REJETE : agent rejette
    VALIDE --> SUSPENDU : suspension
    SUSPENDU --> VALIDE : reactivation
    VALIDE --> CLOTURE : cloture
    SUSPENDU --> CLOTURE : cloture
    REJETE --> [*]
    CLOTURE --> [*]
```

`SOUMIS` est un état transitoire : le contrôle de complétude est automatique et immédiat.

**Statut global du client (dérivé, RP-09)**

| Statut global                     | Condition                                                        |
| --------------------------------- | ---------------------------------------------------------------- |
| `EN_PREPARATION`                  | Client créé, dossier `BROUILLON`, `INCOMPLET` ou en examen.      |
| `VALIDE_SANS_ACTIVATION`          | Dossier `VALIDE`, aucune méthode `ACTIVE`.                       |
| `ACTIF`                           | Dossier `VALIDE` et au moins une méthode `ACTIVE` (2B).          |
| `SUSPENDU` / `CLOTURE` / `REJETE` | Selon le dossier courant.                                        |

La progression 2B est `floor(nombre de méthodes ACTIVE / nombre de méthodes configurées × 100)` ; aucun moyen configuré donne `0 %`. Elle ne constitue pas une règle d'éligibilité financière.

### 7.3 Profil du client [CATALOGUE INITIAL À VALIDER AVEC LA CONFORMITÉ]

| Champ                          | Remarque                                                                                                             |
| ------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| Nom, prénoms                   | Proposition initiale ; caractère obligatoire à confirmer.                                                            |
| Date de naissance              | Proposition initiale ; âge minimal à fixer avec la conformité, aucune valeur n'est activée par défaut.               |
| Nationalité, pays de résidence | Proposition initiale ; codes pays ISO 3166.                                                                          |
| Adresse                        | Proposition initiale : ligne, ville, région/province et pays ; caractère obligatoire à confirmer.                    |
| Pièce d'identité               | Type, numéro, pays d'émission et date d'expiration proposés ; caractère obligatoire à confirmer.                     |
| Contact et langue              | Copies de l'e-mail, du téléphone et de la langue préférée de l'identité ; non modifiables dans le formulaire client. |

Le modèle prend en charge les types de champs `TEXT`, `DATE`, `COUNTRY`, `SINGLE_SELECT`, `MULTI_SELECT`, `BOOLEAN` et `FILE`. Les validations restent typées et bornées ; aucune expression ou règle de code fournie par l'administrateur n'est exécutée. Le catalogue initial est chargé par un seed idempotent avant l'ouverture aux utilisateurs réels ; les champs/pièces obligatoires et l'âge minimal doivent être approuvés par la conformité avant la recette métier et la production.

### 7.4 Catalogue des pièces

Les pièces constituent des exigences séparées des valeurs scalaires du profil. Un champ `FILE` du formulaire référence une exigence documentaire ; le binaire n'est jamais stocké dans le JSON du profil. Les types initiaux (proposés : identité et justificatif de domicile) sont confirmés par la conformité avant publication du catalogue initial.

Les versions publiées des formulaires, exigences documentaires et motifs de rejet sont immuables. Chaque dossier conserve la version active lors de sa création, y compris s'il est encore vierge ; une version ultérieure ne s'applique qu'aux nouveaux dossiers. Une définition utilisée n'est jamais supprimée physiquement ; elle peut être archivée pour les nouvelles versions. Avant l'ouverture initiale, le catalogue peut être ajusté par seed/migration ; après ouverture, toute évolution passe par l'interface d'administration et crée une nouvelle version.

### 7.5 Catalogue des motifs de rejet

Le catalogue initial comprend `REQUIRED_DOCUMENT_MISSING`, `DOCUMENT_UNREADABLE`, `DOCUMENT_EXPIRED`, `INFORMATION_MISMATCH` et `OTHER`. Chaque motif possède un libellé et un détail d'aide en français et en anglais. Le personnel peut saisir un détail destiné au client ; il est obligatoire pour `OTHER`. Les motifs versionnés utilisés par un dossier restent consultables et ne sont pas supprimés.

## 8. Partie technique

### 8.1 Service et stack

| Élément             | Choix                                                                                                                                                                   |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Service             | `customer-service`, NestJS avec Express, TypeScript strict (comme `auth-service`), service dédié décidé pour le cœur 2A (ADR-001 D9).                                   |
| Base                | PostgreSQL dédiée, Prisma, schéma propre (ADR-001 D4).                                                                                                                  |
| Authentification    | `@kgpay/auth-guard` : vérification locale des JWT HS256 via le secret partagé runtime ; permissions du §3.2 ; step-up sur les décisions et la publication du catalogue. |
| Événements          | ADR-003 : outbox, livraison HTTP signée en V1, inbox idempotente.                                                                                                       |
| Documents           | ADR-004 : port `DocumentStore`, adaptateur fichiers local réservé au développement et aux données synthétiques, hors webroot ; choix de production différé.             |
| Courriels           | Port `Notifier` avec adaptateur SMTP ; Maildev en développement ; le cœur 12 pourra reprendre le transport sans modifier le domaine.                                    |
| Chemin public cible | `/customers/*` (routage d'infrastructure, ADR-002 D5) ; `/internal/*` jamais exposé.                                                                                    |
| Interfaces          | ADR-005 : TanStack Query, `packages/ui`, `customerApi`.                                                                                                                 |

### 8.2 API indicative (non contractuelle)

| Groupe            | Chemins indicatifs                                                                                                                                                                                                                                                                                                                                    |
| ----------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Client            | `GET /customers/me`, `GET /customers/me/activations`, `GET /customers/me/file`, `PUT /customers/me/file` (assurer le dossier courant), `GET/PUT /customers/me/file/profile`, `POST /customers/me/file/documents` (multipart), `GET /customers/me/file/documents/{id}/content`, `DELETE /customers/me/file/documents/{id}` (brouillon), `POST /customers/me/file/submit`, `GET /customers/me/file/timeline`, `POST /customers/me/file/reapply` |
| Personnel         | `GET /customers/files`, `GET /customers/files/{id}`, `GET /customers/activation-methods`, `GET /customers/{customerId}/activations`, `POST /customers/{customerId}/activations`, `PATCH /customers/{customerId}/activations/{activationId}/status` (step-up sur transition), `POST /customers/files/{id}/assign`, `.../comments`, `.../request-complement`, `.../validate`, `.../reject`, `GET /customers/files/{id}/documents/{docId}/content` |
| Cycle de vie      | `POST /customers/{id}/suspend`, `.../reactivate`, `.../close`                                                                                                                                                                                                                                                                                         |
| Catalogue (staff) | Lecture, édition de brouillon et publication step-up de versions de formulaires, exigences documentaires et motifs de rejet.                                                                                                                                                                                                                          |
| Interne           | `POST /internal/events` (ADR-003), `POST /internal/partner-catalog/events` (événement HMAC puis snapshot signé), `POST /internal/partner-catalog/sync` (amorçage/rattrapage signé)                                                                                                                                                                                                                                                                                                                     |
| Exploitation      | `GET /health`, `GET /docs-json` (hors production)                                                                                                                                                                                                                                                                                                     |

### 8.3 Événements

**Publiés**

| Événement                                                | Moment                               | Consommateurs prévus                      |
| -------------------------------------------------------- | ------------------------------------ | ----------------------------------------- |
| `CustomerCreated`                                        | Création du client                   | 13 Audit                                  |
| `CustomerFileSubmitted`                                  | Soumission                           | 10 Opérations, 12 Notifications, 13 Audit |
| `CustomerFileComplementRequested`                        | Demande de complément                | 12, 13                                    |
| `CustomerFileValidated` (nom v0.2 : `CustomerValidated`) | Validation                           | 1 Identité (information), 5, 9, 12, 13    |
| `CustomerFileRejected`                                   | Rejet                                | 12, 13                                    |
| `CustomerSuspended` / `CustomerReactivated`              | Suspension / réactivation            | 5, 7, 9, 12, 13                           |
| `CustomerClosed`                                         | Clôture                              | 5, 6, 7, 13                               |
| `CustomerDocumentAccessed`                               | Lecture d'une pièce par le personnel | 13                                        |
| `ActivationReviewStarted` (2B)                           | Début du traitement par le personnel | 13                                        |
| `ActivationGranted` (2B)                                 | Activation ou réactivation d'un moyen | 5, 12, 13                                |
| `ActivationRejected` (2B)                                | Refus d'une activation                | 12, 13                                    |
| `ActivationSuspended` (2B)                               | Suspension d'une activation           | 5, 12, 13                                 |

Les événements d'activation contiennent uniquement des identifiants client/activation, des codes partenaire/méthode, l'état et la version ; aucun contact, secret ou détail d'appel.

**Consommés** : `IdentityRegistered`, `IdentityContactChanged`, `IdentityLocaleChanged` (Δ CDC-01, voir §12), `IdentityDisabled` (CUS-F-20), ainsi que les événements signés du catalogue du cœur 3.

Les schémas vivent dans `@kgpay/contracts`.

### 8.4 Paramètres configurables et défauts proposés

| Paramètre                                  | Défaut                               | Remarque                                                               |
| ------------------------------------------ | ------------------------------------ | ---------------------------------------------------------------------- |
| Âge minimal                                | Non défini                           | N'activer aucune limite avant validation conformité.                   |
| Nouvelles demandes après rejet             | 3                                    | Maximum de nouvelles demandes après le dossier initial ; configurable. |
| Taille / nombre de pièces                  | 5 Mo par fichier / 10 par dossier    | ADR-004 ; configurable.                                                |
| Téléversements par identité                | 20 par heure                         | ADR-004 ; configurable.                                                |
| Tentatives de livraison d'événement        | 10                                   | Délai progressif de 1 s à 15 min ; ADR-003.                            |
| Tolérance d'horloge des signatures         | 5 min                                | ADR-003 ; configurable.                                                |
| Synchronisation du catalogue partenaire    | Snapshot HMAC + événements signés     | URL et clé partagée dédiées au cœur 3 ; aucun secret dans les événements. |
| Sauvegarde du brouillon (délai de différé) | 1 s                                  | Côté interface.                                                        |
| Intervalle de rafraîchissement du statut   | 60 s                                 | Côté interface (ADR-005 F12).                                          |
| Clés PII                                   | Une clé AES et une clé HMAC actives  | 32 octets chacune, base64url ; aucune rotation automatique en 2A.      |
| Stockage documentaire local                | Répertoire configurable hors webroot | Développement uniquement ; fichiers synthétiques non chiffrés.         |

### 8.5 Exigences de sécurité et de protection des données

- Contrôle de propriété à chaque requête (CUS-R-05) ; tout identifiant de ressource fourni est vérifié contre l'identité du jeton.
- Données sensibles du profil chiffrées côté serveur avec AES-256-GCM et `CUSTOMER_PII_ENCRYPTION_KEY__CUSTOMER_SERVICE`. La détection des doublons utilise une clé indépendante, `CUSTOMER_PII_HASH_KEY__CUSTOMER_SERVICE`, pour des HMAC ; aucune valeur sensible en clair n'est indexée.
- Chaque clé contient 32 octets aléatoires encodés en base64url. Une seule clé active de chaque type est utilisée en 2A ; aucune rotation n'est incluse. Toute rotation ultérieure exige une migration planifiée. Les clés restent dans l'environnement privé du service et ne sont jamais exposées par une API.
- Une commande Node unique ajoute les deux clés au `.env` racine, sans écraser celles déjà présentes :

  ```powershell
  node -e "const fs=require('node:fs');const crypto=require('node:crypto');const file='.env';const keys=['CUSTOMER_PII_ENCRYPTION_KEY__CUSTOMER_SERVICE','CUSTOMER_PII_HASH_KEY__CUSTOMER_SERVICE'];const text=fs.readFileSync(file,'utf8');if(keys.some(k=>new RegExp('^'+k+'=','m').test(text)))throw new Error('Une clé existe déjà ; aucune clé n’a été modifiée');const block=keys.map(k=>k+'='+crypto.randomBytes(32).toString('base64url')).join('\n');fs.appendFileSync(file,(text.endsWith('\n')?'':'\n')+block+'\n');"
  ```

- Les documents sont conservés sans chiffrement uniquement dans le stockage local de développement, avec des données synthétiques ; le répertoire est configurable, hors webroot et ignoré par Git. Aucun accès direct par URL n'est permis. Aucun document réel ne peut être chargé avant décision et validation des protections de production.
- Aucune donnée personnelle ni contenu de pièce dans les journaux, événements d'audit au-delà des identifiants, ou messages d'erreur.
- Mêmes règles transverses que CDC-01 §8.7 (corrélation, erreurs uniformes, CORS restreint, en-têtes de sécurité).
- Chaque lecture sensible et chaque décision sont auditées (RP-17).

### 8.6 Observabilité

Journaux structurés avec `correlationId`. Métriques minimales : dossiers par état, délai moyen d'examen, événements en `DEAD`, refus de téléversement par motif, erreurs d'inbox. `GET /health` sans authentification.

### 8.7 Stratégie de tests

| Niveau      | À couvrir                                                                                                                                                                                                                                             |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unitaire    | Machine d'états (table de transitions autorisées et interdites), contrôle de complétude, statut global dérivé, calcul d'empreinte de doublon, règles RP-15.                                                                                           |
| Intégration | Persistance Prisma, inbox (rejeu), outbox, versions/immutabilité des catalogues, `DocumentStore` local et versions de pièces, chiffrement/HMAC du profil, port `ClosureEligibility`.                                                                  |
| Contrat     | `customer-service` consomme un **vrai** `IdentityRegistered` émis par `auth-service` ; ses jetons sont vérifiés localement avec le secret HS256 runtime partagé, sans appel à `auth-service`.                                                         |
| Sécurité    | Accès croisé (client A vers dossier ou pièce de B), pièce de type falsifié, fichier trop gros, nom de fichier piégé, décision sans step-up ou avec step-up d'une autre catégorie, lecture de pièce sans permission, injection dans les champs libres. |
| E2E         | Parcours §4.1 à §4.6 dans les deux portails (Playwright, ADR-005 F13).                                                                                                                                                                                |
| Recette     | `docs/recette/RECETTE-02-cycle-de-vie-client.md`, à produire après validation de ce CDC avec le même gabarit que RECETTE-01.                                                                                                                          |

### 8.8 Exigences frontend

- Contrats de transport (schémas Yup et types) dans `@kgpay/contracts/transport` ; validation navigateur ergonomique seulement, validation serveur obligatoire (ADR-002 D3).
- Instance `customerApi` distincte de `authApi` ; aucun journal de corps de requête ni de jeton (ADR-002 §3.1, ADR-005 F1).
- Montants : aucun dans ce cœur.
- Messages d'état et d'erreur traduits par clés i18n ; les textes saisis par l'agent (complément) sont affichés tels quels, échappés.
- Form builder bilingue pour `CONFIGURATION_ADMIN`, avec aperçu, archivage des champs utilisés et publication d'une nouvelle version avec step-up.
- La langue préférée du compte détermine les e-mails de statut ; l'interface indique cette préférence et permet à l'utilisateur de la changer dans le cœur 1.
- Tableaux état → message pour les trois états (identité, dossier, activation) maintenus dans le dépôt (ADR-005 F5).

## 9. Cas limites et exceptions

- **Événement `IdentityRegistered` en retard ou rejoué** : traité une seule fois ; le portail affiche « en préparation » et réessaie.
- **Client présent sans dossier courant** : `PUT /customers/me/file` assure et retourne le dossier courant sans doublon. Si l'identité n'a pas encore été consommée, la réponse reste `EN_PREPARATION`. Si un historique existe sans dossier courant, l'endpoint retourne `REPAIR_REQUIRED` au lieu de créer une nouvelle demande et contourner les règles de réapplication ou de clôture.
- **Client qui se désinscrit pendant le brouillon** : hors périmètre ; la clôture suit la procédure de CUS-F-16.
- **Soumission pendant une modification concurrente** (deux onglets) : le contrôle de version renvoie 409.
- **Téléversement interrompu** : aucune version partielle n'est visible ; le client peut réessayer.
- **Document infecté ou illisible** : refusé ou marqué, jamais servi (ADR-004 S8).
- **Agent qui décide sur un dossier qu'il n'a pas affecté** : autorisé si permission ; l'historique garde qui a affecté et qui a décidé.
- **Deux agents décident en même temps** : le contrôle de version garantit qu'une seule décision aboutit.
- **Suspension pendant un dossier en examen** : le dossier garde son état ; les décisions de validation sont refusées tant que le client est suspendu.
- **Réactivation d'un client dont une pièce a expiré** : autorisée ; le réexamen périodique (P2) traitera l'expiration.
- **Doublon probable** : alerte, jamais rejet automatique.
- **Perte d'accès à l'e-mail** : hors cœur 2, traitée au support (CDC-01 §9).
- **Indisponibilité de `customer-service`** : l'authentification continue ; l'espace dossier affiche un état d'erreur sans perte de données saisies.

## 10. Décisions clôturées et prérequis différés

| Sujet                                                          | Décision ou prérequis                                                                                                                                                                                         | État                               |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| Catalogue initial : champs, pièces obligatoires et âge minimal | Aucun âge ni champ obligatoire n'est activé par défaut. La conformité approuve le catalogue initial avant recette métier et ouverture aux utilisateurs réels ; le socle versionné peut être implémenté avant. | [POINT OUVERT — gate recette/prod] |
| Courriels de statut                                            | Port `Notifier` et adaptateur SMTP/Maildev en 2A ; le cœur 12 pourra reprendre le transport sans modifier le domaine.                                                                                         | [DÉCISION]                         |
| Clôture avant les cœurs financiers                             | Adaptateur 2A temporaire « aucune obligation » uniquement tant qu'aucun domaine financier ne peut porter d'obligation ; branchement et test de contrat bloquants avant l'arrivée de ces domaines.             | [DÉCISION + gate futur]            |
| Comptes bancaires bénéficiaires                                | Propriété fonctionnelle du cœur 7 ; décision détaillée au CDC-07.                                                                                                                                             | [DÉCISION]                         |
| Seconde validation des dossiers sensibles                      | Non incluse en 2A ; à traiter avec les niveaux de risque du cœur 9.                                                                                                                                           | [DÉCISION / différé]               |
| Activation client 2B                                            | Gestion par `OPERATIONS_ADMIN`, départ direct en `EN_COURS`, transitions versionnées et step-up sur chaque changement d'état ; une seule identité par décision.                                             | [DÉCISION — porteur, 2026-12-03]    |
| Progression et statut global 2B                                 | Progression par méthodes configurées ; `ACTIF` si dossier `VALIDE` et au moins une méthode `ACTIVE`.                                                                                                         | [DÉCISION — porteur, 2026-12-03]    |
| Projection du catalogue partenaire                             | Snapshot HMAC signé initial puis rafraîchissement par événements HMAC ; curseur séquence nécessaire aux suspensions urgentes à version de catalogue constante.                                                | [DÉCISION — porteur + implémentation] |
| `CUSTOMER_CONFIGURATION` en 2B                                  | Aucun paramètre JSON ou secret d'intégration propre au client dans le premier incrément.                                                                                                                     | [DÉCISION — porteur, 2026-12-03]    |
| Identité après clôture                                         | L'identité reste active ; le portail dossier devient en lecture seule.                                                                                                                                        | [DÉCISION]                         |
| Durées de conservation et purge                                | À fixer avec le juridique avant traitement de documents réels et production ; aucune purge automatique en 2A.                                                                                                 | [POINT OUVERT — gate prod]         |
| Support en cas de perte d'accès à l'e-mail                     | À définir avant production, en cohérence avec CDC-01 ; pas de récupération par téléphone.                                                                                                                     | [POINT OUVERT — gate prod]         |
| Nouvelle demande après rejet                                   | Le profil est prérempli ; les pièces sont redéposées. Maximum de 3 nouvelles demandes après le dossier initial, configurable.                                                                                 | [DÉCISION]                         |
| Affectation des dossiers                                       | Affectation manuelle en 2A ; pas d'affectation automatique.                                                                                                                                                   | [DÉCISION]                         |
| Documents en production                                        | Stockage, limites PlanetHoster, antivirus, chiffrement et sauvegardes restent à étudier/valider ; le stockage local non chiffré est réservé au développement avec données synthétiques.                       | [POINT OUVERT — gate prod]         |
| Clés de chiffrement/HMAC du profil                             | Une clé active de chaque type en 2A, 32 octets chacune, générées par la commande documentée ; pas de rotation. Toute rotation ultérieure nécessite une migration planifiée.                                   | [DÉCISION]                         |

## 11. Critères de recette globaux

L'incrément 2A est recevable lorsque :

1. Un client qui s'inscrit (cœur 1) obtient automatiquement un dossier `BROUILLON`, sans doublon même si l'événement est rejoué.
2. Il complète son profil, dépose ses pièces, soumet ; le dossier est contrôlé et passe `A_VERIFIER` ou `INCOMPLET` avec la liste des manques.
3. Un agent affecté consulte le dossier, lit une pièce (lecture auditée), demande un complément ; le client complète et soumet à nouveau.
4. Un agent valide avec step-up ; le client voit « validé, sans activation » ; l'identité n'est jamais présentée comme un dossier validé.
5. Un rejet est définitif ; une nouvelle demande crée un dossier lié, sans modifier l'ancien.
6. Suspension, réactivation et clôture respectent RP-07 et RP-08 ; `CustomerSuspended` et `CustomerClosed` sont publiés.
7. Un client ne peut ni lire, ni modifier, ni voir les pièces d'un autre client ; un agent sans permission est refusé ; une décision sans step-up valide est refusée.
8. Un fichier de type falsifié, trop gros ou à nom piégé est refusé ; aucun contenu de pièce n'apparaît dans les journaux.
9. Aucun événement n'est perdu si `customer-service` est indisponible puis redémarré (outbox, réessais, inbox).
10. Les deux portails fonctionnent en FR et EN, sur mobile et desktop, avec les états d'erreur et de réseau du cœur 1.
11. `customer-service` démarre seul avec ses seules variables runtime et refuse de démarrer si la configuration est invalide (ADR-001 §5).
12. Les versions de formulaires/catalogues restent immuables ; les dossiers existants conservent leur version après publication d'une nouvelle version.
13. La recette RECETTE-02 est exécutée avec le catalogue initial approuvé et ses résultats sont consignés dans `docs/journal/<date>/`.

Le backend 2B est recevable lorsque les mêmes environnements valident aussi : (a) un membre `OPERATIONS_ADMIN` peut démarrer une activation `EN_COURS` uniquement pour une méthode active du catalogue projeté ; (b) seules les transitions autorisées aboutissent, avec step-up à usage unique, contrôle `expectedVersion`, idempotence et historique append-only ; (c) les événements et les changements métier sont écrits dans la même transaction outbox ; (d) un snapshot signé, puis un événement rejoué ou reçu dans le désordre, mettent à jour la projection sans régression de séquence ni perte des suspensions urgentes à version égale ; (e) le client lit ses méthodes et sa progression sans pouvoir les modifier ; (f) `CUSTOMER_CONFIGURATION` et les données de contact/secret/d'appel restent absentes du périmètre.

## 12. Impacts, delta par rapport au cœur précédent et journal

### 12.1 Delta par rapport au cœur 1

| Élément modifié ou complété               | Cœur 1 / document      | Modification                                                                                                                                                                                                     |
| ----------------------------------------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Événement `IdentityRegistered`            | CDC-01 §8.3            | Le payload doit porter `identityId`, `subjectType`, e-mail, téléphone de contact et langue préférée ; chaque donnée personnelle est justifiée dans le schéma (ADR-003 §4).                                       |
| Nouvel événement `IdentityContactChanged` | CDC-01 §8.3            | Publié lors d'un changement d'e-mail ou de téléphone, pour tenir à jour la copie du cœur 2.                                                                                                                      |
| Nouvel événement `IdentityLocaleChanged`  | CDC-01 §8.3            | Publié lors d'un changement de langue préférée ; `preferredLocale` est persistée dans `auth-service` et copiée dans `customer-service`.                                                                          |
| Catalogue de permissions                  | CDC-01 §8.2, §8.11     | Ajout des permissions `customer.*` ; elles sont sélectionnables dans les rôles personnalisés (la limite « aucun droit sélectionnable » est levée).                                                               |
| Actions sensibles                         | CDC-01 §8.6            | Ajout de la catégorie de step-up `customer-decision` (valider, rejeter, suspendre, réactiver, clôturer).                                                                                                         |
| IAM-F-24                                  | CDC-01 §5              | Devient implémentable : le portail client affiche le statut du dossier fourni par `customer-service`.                                                                                                            |
| IAM-F-25                                  | CDC-01 §5, §10 point 9 | Premier usage réel : suppression d'une pièce en brouillon, fenêtre de deux secondes (ADR-005 F9).                                                                                                                |
| Absence de `GET /auth/me`                 | CDC-01 §8.11           | À traiter : l'e-mail courant doit être affichable dans « Mon dossier » ; soit ajout de `GET /auth/me`, soit usage de la copie de contact du cœur 2. **Recommandation** : copie de contact, sans nouvel endpoint. |
| Chaînage du transport                     | CDC-01 §8.1            | Le relay local journalisant devient l'adaptateur de développement ; ajout de `HttpSignedTransport` (ADR-003).                                                                                                    |
| `lockedUntil` non exposé                  | CDC-01 §8.11           | Hors cœur 2 ; reste une limite du cœur 1, à traiter si l'administration l'exige.                                                                                                                                 |

**État technique au 30 novembre 2026 :** `customer-service` possède la base dédiée,
la validation de configuration, le health check, la réception HMAC et l'inbox
idempotente. `IdentityRegistered` crée un client et un dossier `BROUILLON` sans
catalogue attaché tant qu'aucune version n'est publiée. `auth-service` persiste
`preferredLocale` et ajoute le contact et la langue au payload de cet événement.
Le relais HTTP sortant, les événements de changement de contact/langue et les
rejouages opérateur restent à réaliser ; cette tranche ne vaut pas livraison de
bout en bout ni recette du CDC-02.

### 12.2 Écarts à reporter dans le référentiel (v0.4)

1. Ajouter `CUSTOMER_FILE` (dossier) et son lien `previousFileId` au modèle du cœur 2.
2. Préciser la propriété des comptes bancaires bénéficiaires (cœur 7).
3. Ajouter les événements du §8.3 au catalogue d'événements (v0.2 §1.2) ; renommer `CustomerValidated` en `CustomerFileValidated`.
4. Ajouter les règles CUS-R-01 à CUS-R-10.
5. Ajouter le statut global dérivé du §7.2.

### 12.3 Impacts sur les cœurs suivants

| Cœur                      | Impact                                                                                                                                 |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| 3 Référentiel partenaires | Fournit le catalogue partenaires/méthodes nécessaire à l'incrément 2B.                                                                 |
| 5 Orchestration           | Consomme `CustomerFileValidated`, `CustomerSuspended`, `CustomerClosed` ; refuse toute opération d'un client suspendu ou clos (RP-07). |
| 6 Comptes                 | Implémente `ClosureEligibility` (RP-08) ; consomme `CustomerClosed`.                                                                   |
| 7 Versements              | Consomme `CustomerSuspended` ; héberge les bénéficiaires bancaires (recommandation).                                                   |
| 9 Risque                  | Consomme `CustomerFileValidated` ; prend en charge niveaux de KYC, listes et seconde validation.                                       |
| 10 Opérations             | Reprend l'affectation et les files de travail ; consomme `CustomerFileSubmitted`.                                                      |
| 12 Notifications          | Reprend les courriels (port `Notifier`) ; consomme les événements de statut.                                                           |
| 13 Audit                  | Reçoit `CustomerDocumentAccessed` et les événements de décision.                                                                       |

### 12.4 Journal des décisions du cœur 2

| Décision                                                                                                                                      | Origine                    |
| --------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Service `customer-service` dédié, créé à la validation du CDC                                                                                 | [PROPOSITION] (ADR-001 D9) |
| Interfaces client et personnel dans le même CDC que le backend                                                                                | [DÉCISION] (ADR-002 D1)    |
| Objet `CUSTOMER_FILE` pour porter RP-15                                                                                                       | [PROPOSITION]              |
| Incrément 2A (dossier) puis 2B (activation partenaire)                                                                                        | [PROPOSITION]              |
| Catalogues de formulaire, documents et motifs versionnés, administrables en 2A ; champs utilisés archivables, jamais supprimés                | [DÉCISION]                 |
| Permissions `customer.catalog.*` attribuées à `CONFIGURATION_ADMIN`, publication avec step-up                                                 | [DÉCISION]                 |
| Step-up sur les décisions de dossier et la publication des catalogues                                                                         | [DÉCISION]                 |
| Motifs de rejet versionnés et bilingues ; `OTHER` exige un détail                                                                             | [DÉCISION]                 |
| Types de champ bornés (`TEXT`, `DATE`, `COUNTRY`, `SINGLE_SELECT`, `MULTI_SELECT`, `BOOLEAN`, `FILE`) ; validation sans code/regex arbitraire | [DÉCISION]                 |
| Comptes bancaires bénéficiaires hors cœur 2                                                                                                   | [PROPOSITION]              |
| Langue préférée persistée dans l'identité et utilisée pour les e-mails de statut                                                              | [DÉCISION]                 |
| Transport d'événements HTTP signé avec inbox, retries et `DEAD`                                                                               | ADR-003 [DÉCISION]         |
| Stockage local non chiffré pour données synthétiques seulement ; protections et hébergement de production différés                            | ADR-004 [DÉCISION + gates] |
| Interfaces client et personnel et éditeur de catalogue en 2A                                                                                  | [DÉCISION] (ADR-005)       |
