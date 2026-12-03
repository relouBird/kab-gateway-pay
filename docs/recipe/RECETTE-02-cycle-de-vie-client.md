# RECETTE-02 — Cœur 2 : Cycle de vie client

**Projet :** KG Pay (Kab Gateway Payment)
**Cœur testé :** 2 — `customer-service`, `auth-service` (cœur 1, en interaction), `apps/customer-portal`, `apps/staff-portal`
**Version du plan :** 0.1 — Brouillon pour validation
**Date :** 30 novembre 2026
**Référence :** CDC-02 (§11, exigences CUS-F-01 à CUS-F-26, règles CUS-R-01 à CUS-R-10), ADR-003, ADR-004, ADR-005, RECETTE-01
**Objectif :** démarrer l'ensemble (deux bases, Maildev, `auth-service`, `customer-service`, transport d'événements, stockage de documents, deux portails), exécuter le parcours complet du dossier client et décider si l'on peut **passer au CDC-03**.
**Gabarit :** ce plan reprend la structure de `RECETTE-01` (§10.3). Les conventions de statut, de gravité et de priorité sont **identiques** (RECETTE-01 §1) ; seuls les écarts sont décrits ici.

**Modes :** **M** manuel · **A** automatisable · **M/A** manuel d'abord.

---

## 1. Ce qui change par rapport à RECETTE-01

| Élément | RECETTE-01 | RECETTE-02 |
| --- | --- | --- |
| Services | `auth-service` | + `customer-service` |
| Bases | 1 | 2 (une par service, ADR-001 D4) |
| Flux entre services | Aucun | `IdentityRegistered` et suivants (ADR-003) |
| Données sensibles | Identifiants | + pièces d'identité (ADR-004) |
| Interfaces | Authentification, administration | + « Mon dossier » et « Dossiers clients » (ADR-005) |
| Non-régression | — | Rejeu obligatoire d'un sous-ensemble de RECETTE-01 (§4) |
| Hébergeur | Rappelé (G2) | Bloc de tests dédié (§12) |

## 2. Environnement de recette

### 2.1 Composants et adresses par défaut

Valeurs habituelles à vérifier dans le dépôt ; toute différence se note au §2.4.

| Composant | Rôle | Adresse par défaut |
| --- | --- | --- |
| PostgreSQL (2 bases) | `auth-service` et `customer-service` | `localhost:5432` |
| Maildev | SMTP et boîte de réception | SMTP `1025`, web `http://localhost:1080` |
| `auth-service` | Cœur 1 | `AUTH_BASE_URL` |
| `customer-service` | Cœur 2 | `CUSTOMER_BASE_URL` (à relever) |
| Stockage de documents | Dossier hors racine publique (adaptateur fichiers) | `DOCUMENT_STORE_PATH` (à relever) |
| `customer-portal` | Interface client | `http://localhost:5173` |
| `staff-portal` | Interface personnel | `http://localhost:5174` |

### 2.2 Ordre de démarrage

1. Deux bases PostgreSQL vides, puis Maildev.
2. Renseigner `.env` racine ; générer les sorties : `pnpm env:build` puis `pnpm env:runtime` (ADR-001 §5). Vérifier que la **clé maîtresse documentaire** et les **secrets de signature d'événements** n'existent que dans les sorties runtime.
3. Migrations Prisma des deux services.
4. Créer le super-admin (CLI de `auth-service`), puis, depuis le portail du personnel, créer deux agents `OPERATIONS_ADMIN` (agent A, agent B).
5. Démarrer `auth-service`, puis `customer-service`, puis les deux portails.
6. Exécuter la fumée du §5 avant tout autre test.

### 2.3 Profil de recette (paramètres raccourcis)

Relever les noms exacts dans les `env.schema.json` des services.

| Paramètre | Valeur suggérée | Tests |
| --- | --- | --- |
| Taille maximale d'une pièce (défaut 5 Mo) | 1 Mo | RC2-215 |
| Nombre maximal de pièces (défaut 10) | 3 | RC2-216 |
| Téléversements par heure (défaut 20) | 6 | RC2-218 |
| Nouvelles demandes après rejet (défaut 3) | 2 | RC2-226 |
| Réessais d'événements : délai initial | 2 s | RC2-110, RC2-111 |
| Réessais avant `DEAD` | 3 | RC2-112 |
| Tolérance d'horloge de signature | 30 s | RC2-008 |
| Paramètres du cœur 1 | Profil de RECETTE-01 §2.3 | RC2-0xx, RC2-4xx |

Ce profil ne s'applique **jamais** en production.

### 2.4 Fiche d'environnement (à remplir)

| Élément | Valeur relevée |
| --- | --- |
| Commits testés (monorepo) | |
| Date et heure (UTC) | |
| Testeur | |
| `AUTH_BASE_URL` / `CUSTOMER_BASE_URL` | |
| Adaptateur de stockage et chemin | |
| Analyse antivirus activée (oui/non) | |
| Profil de recette appliqué | |
| Navigateurs et tailles d'écran | |

### 2.5 Données de test

- Clients : `client.rc02+NN@kgpay.test` ; agents : `agent.rc02+A@kgpay.test`, `agent.rc02+B@kgpay.test`. Codes lus dans Maildev (API `GET /email`).
- Jeux de fichiers (à préparer, **jamais de vraies pièces d'identité**) :
  - JPEG, PNG et PDF valides de moins de la limite ;
  - fichier texte renommé en `.jpg` (type falsifié) ;
  - fichier au-dessus de la limite ;
  - fichier dont le nom est `../../x.pdf` et un autre avec caractères spéciaux et très long ;
  - chaîne de test antivirus standard (EICAR) pour la recette avec analyseur activé.
- Un client de référence par état du dossier (§3) pour les tests d'affichage.
- Ne jamais copier un code, un mot de passe, un jeton, un contenu de pièce ou un numéro de pièce dans un rapport.

## 3. Aperçu du parcours

```mermaid
flowchart TD
    N[RC2-4xx Non regression cœur 1] --> S[RC2-0xx Fumee et demarrage]
    S --> E[RC2-1xx Evenements et creation]
    E --> C[RC2-2xx Parcours client]
    C --> P[RC2-3xx Parcours personnel]
    P --> X[RC2-5xx Securite et protection des donnees]
    X --> B[RC2-6xx Evenements sortants et resilience]
    B --> U[RC2-7xx Interfaces et etats]
    U --> O[RC2-8xx Exploitation et contrats]
    O --> G{Porte G1}
    G -->|Conforme| T[Demarrage CDC-03]
    G -->|Ecarts| R[Corrections puis rejeu cible]
    O -.-> H[RC2-9xx Hebergeur - porte G2]
```

**Numérotation :** 0xx fumée · 1xx événements et création · 2xx client · 3xx personnel · 4xx non-régression · 5xx sécurité · 6xx résilience · 7xx interfaces · 8xx exploitation · 9xx hébergeur. L'ordre d'exécution est celui du schéma (4xx avant 0xx).

## 4. Non-régression du cœur 1 (RC2-4xx)

Rejouer avant toute autre chose, sur l'environnement du cœur 2. Un échec **bloquant** ici arrête la recette.

| ID | Prio | Mode | Rejeu de | Contrôle spécifique au cœur 2 |
| --- | --- | --- | --- | --- |
| RC2-401 | P0 | M/A | RC1-004, 006 (santé, JWKS) | `customer-service` n'a pas modifié le comportement d'`auth-service`. |
| RC2-402 | P0 | A | RC1-102, 106, 301 (énumération de comptes) | Aucune régression ; l'inscription ne révèle toujours rien. |
| RC2-403 | P0 | A | RC1-108, 110, 117 (OTP, refresh, verrouillage) | Idem. |
| RC2-404 | P0 | A | RC1-211, 212 (step-up) | La nouvelle catégorie `customer-decision` ne casse pas les catégories existantes. |
| RC2-405 | P0 | A | RC1-302, 306 (jeton falsifié, accès croisé) | Idem, vérifié aussi **depuis `customer-service`**. |
| RC2-406 | P0 | M/A | RC1-401, 402 (JWKS, rotation de clé) | `customer-service` accepte un jeton émis avant et après rotation, sans redémarrage. |
| RC2-407 | P0 | M | RC1-606, 609 (stockage et console navigateur) | Aucune donnée personnelle ni jeton persistés, y compris après usage du dossier. |
| RC2-408 | P0 | M/A | RC1-704 (build, lint, tests) | Tout passe, règle de dépendance entre services et packages respectée. |

## 5. Fumée et démarrage (RC2-0xx)

| ID | Prio | Mode | Scénario | Résultat attendu | Couvre |
| --- | --- | --- | --- | --- | --- |
| RC2-001 | P0 | M/A | État des migrations des **deux** bases. | Aucune migration en attente dans chacune. | ADR-001 D4 |
| RC2-002 | P0 | M/A | Inspecter les fichiers générés de `customer-service`. | Le fichier de build ne contient **ni clé maîtresse documentaire, ni secret de signature, ni mot de passe de base** ; le fichier runtime en contient le strict nécessaire. | ADR-001 §5 |
| RC2-003 | P0 | M/A | Démarrer `customer-service` ; `GET /health` sans authentification. | Réponse positive. | CDC-02 §8.6 |
| RC2-004 | P0 | M/A | Retirer la clé maîtresse documentaire (puis, séparément, le secret de signature) et démarrer. | Le service **refuse de démarrer** sans afficher de valeur secrète. | CDC-02 §11.11 |
| RC2-005 | P0 | M/A | Présenter un jeton valide d'`auth-service` à une route protégée de `customer-service`. | Accepté (vérification locale via JWKS). | CDC-02 §8.1 |
| RC2-006 | P0 | M | Vérifier le dossier de stockage des documents. | Situé **hors** de toute racine publique ; droits restreints au compte du service. | ADR-004 S1 |
| RC2-007 | P0 | A | Appeler `POST /internal/events` : (a) sans signature, (b) signature fausse, (c) horodatage hors fenêtre, (d) signature valide. | (a) (b) (c) refusés ; (d) accepté. | ADR-003 E5 |
| RC2-008 | P0 | A | Rejouer à l'identique un événement valide déjà accepté (même `eventId`). | Réponse succès **sans nouvel effet** (inbox). | ADR-003 E6 |
| RC2-009 | P1 | M/A | `GET /docs-json` en développement puis en profil production. | Disponible en développement ; désactivé en production. | ADR-002 §10 |
| RC2-010 | P0 | M/A | Requête CORS depuis chaque portail vers `customer-service`, puis depuis une origine inconnue. | Origines déclarées acceptées ; origine inconnue refusée. | CDC-02 §8.5 |

## 6. Événements et création du client (RC2-1xx)

| ID | Prio | Mode | Scénario | Résultat attendu | Couvre |
| --- | --- | --- | --- | --- | --- |
| RC2-101 | P0 | M/A | S'inscrire et vérifier l'e-mail (parcours RC1-101/104). | Dans l'outbox d'`auth-service`, `IdentityRegistered` est présent ; **le payload correspond au contrat** du CDC-02 §12.1 (identifiant, type de sujet, contact, langue) ; aucun secret. | CUS-F-01, CUS-F-21 |
| RC2-102 | P0 | M/A | Observer la livraison à `customer-service`. | Un seul `CUSTOMER` et un dossier `BROUILLON` créés pour cet `identityId`. | CUS-F-01 |
| RC2-103 | P0 | A | Rejouer l'événement (livraison en double). | Toujours **un seul** client et un seul dossier. | CUS-F-01, CUS-R-01 |
| RC2-104 | P0 | M/A | Se connecter avant que l'événement soit traité (retard simulé). | `GET /customers/me` indique « en préparation » ; le portail réessaie et n'affiche pas d'erreur définitive ; il ne crée pas le client lui-même. | CUS-F-01 |
| RC2-105 | P0 | M/A | Arrêter `customer-service`, inscrire un client, redémarrer. | L'inscription réussit ; au redémarrage, le client est créé (réessais) **sans perte**. | CUS-F-21 |
| RC2-106 | P0 | A | Changer l'e-mail puis le téléphone d'un client (parcours du cœur 1). | `IdentityContactChanged` émis ; la copie de contact du cœur 2 est mise à jour ; le client ne peut pas changer son e-mail depuis le dossier. | CUS-F-02 |
| RC2-107 | P1 | A | Désactiver l'identité d'un client. | Le client passe `SUSPENDU` (motif `IDENTITY_DISABLED`), événement émis. | CUS-F-20 |
| RC2-108 | P0 | A | Livrer deux événements d'un même agrégat dans le désordre. | Le consommateur différé l'événement en avance ; l'ordre final est correct (ADR-003 E7). | ADR-003 E7 |
| RC2-110 | P0 | A | Rendre le consommateur indisponible puis le rétablir. | Réessais à délai croissant ; livraison au rétablissement. | ADR-003 E8 |
| RC2-111 | P1 | A | Observer l'outbox pendant la panne. | Statut `PENDING` ; aucune suppression. | ADR-003 §4 |
| RC2-112 | P0 | A | Dépasser le nombre de réessais. | L'événement passe `DEAD` ; alerte émise ; rejeu manuel possible et sans doublon. | ADR-003 E8 |

## 7. Parcours client (RC2-2xx)

Portail `customer-portal`, route « Mon dossier ». API et interface à chaque fois que l'ergonomie compte.

| ID | Prio | Mode | Scénario | Résultat attendu | Couvre |
| --- | --- | --- | --- | --- | --- |
| RC2-201 | P0 | M/A | Ouvrir « Mon dossier » juste après la première connexion. | Dossier `BROUILLON` ; **trois états distincts** visibles (identité, dossier ; l'activation est absente en 2A) ; l'identité active n'est pas présentée comme dossier validé. | CUS-F-23, IAM-F-24 |
| RC2-202 | P0 | M/A | Saisir le profil par étapes ; recharger la page. | Brouillon enregistré automatiquement avec indicateur d'état ; données retrouvées. | CUS-F-03 |
| RC2-203 | P0 | M/A | Saisir des valeurs invalides (date de naissance mineure, code pays inconnu, date d'expiration passée, champ vide). | Refus côté **serveur** avec erreurs normalisées ; messages traduits. | CUS-F-03 |
| RC2-204 | P0 | M/A | Ouvrir le même dossier dans deux onglets, modifier dans les deux. | Le second enregistrement reçoit un **409** ; le portail invite à recharger sans perdre la saisie. | CUS-F-03, ADR-005 F8 |
| RC2-205 | P0 | M/A | Déposer un JPEG, un PNG et un PDF valides. | Acceptés ; progression affichée ; aperçu en mémoire ; type reconnu par signature. | CUS-F-06 |
| RC2-206 | P0 | A | Remplacer une pièce du brouillon. | Une **nouvelle version** est créée ; l'ancienne reste enregistrée. | CUS-F-07 |
| RC2-207 | P0 | M/A | Supprimer une pièce du brouillon et **annuler** dans les deux secondes. | Aucune requête de suppression n'est envoyée ; la pièce reste. | CUS-F-09, ADR-005 F9 |
| RC2-208 | P0 | M/A | Supprimer une pièce du brouillon et laisser passer les deux secondes. | La suppression est effectuée (logique) ; la pièce disparaît de la liste. | CUS-F-09 |
| RC2-209 | P0 | M/A | Soumettre un dossier **incomplet** (pièce requise absente). | Confirmation explicite demandée ; dossier `INCOMPLET` ; **liste des manques** affichée. | CUS-F-05 |
| RC2-210 | P0 | M/A | Compléter puis soumettre. | `A_VERIFIER` ; événement `CustomerFileSubmitted` ; l'état est visible côté client. | CUS-F-05 |
| RC2-211 | P0 | A | Tenter de modifier le profil ou une pièce **après soumission**. | Refus ; contenu figé (hors éléments demandés en complément). | CUS-F-05, CUS-R-02 |
| RC2-212 | P0 | A | Tenter de supprimer une pièce d'un dossier soumis. | **Refusé**. | CUS-F-09, CUS-R-10 |
| RC2-213 | P1 | M/A | Vérifier la mention de l'état du dossier à chaque état (§9, table des états). | Chaque état affiche un message traduit FR et EN et l'action prévue. | CUS-F-23, ADR-005 F5 |
| RC2-214 | P0 | M/A | Depuis un dossier `INCOMPLET` suite à une demande de complément, compléter et soumettre à nouveau. | Retour `SOUMIS` puis `A_VERIFIER` ; le message du personnel est visible, les notes internes ne le sont **pas**. | CUS-F-11, CUS-R-06 |
| RC2-215 | P0 | A | Déposer un fichier au-dessus de la limite. | Refus avec erreur normalisée ; aucune version partielle visible. | CUS-F-06, ADR-004 S4 |
| RC2-216 | P0 | A | Dépasser le nombre maximal de pièces. | Refusé. | ADR-004 S4 |
| RC2-217 | P0 | A | Déposer : (a) texte renommé `.jpg`, (b) PDF avec extension `.png`, (c) fichier à nom `../../x.pdf`, (d) nom très long ou à caractères spéciaux. | (a) refusé par signature ; (b) type réel retenu ou refusé selon la règle documentée ; (c) et (d) **assainis**, clé de stockage aléatoire, aucune écriture hors du dossier de stockage. | ADR-004 S5 |
| RC2-218 | P1 | A | Dépasser le nombre de téléversements par heure. | Limite appliquée ; message clair. | ADR-004 S4 |
| RC2-219 | P0 | M/A | Interrompre un téléversement (réseau coupé). | Aucune pièce partielle n'est visible ; l'état d'erreur est lisible ; réessai possible. | CDC-02 §9 |
| RC2-220 | P0 | M/A | Dossier `REJETE` : consulter le motif puis choisir « Nouvelle demande ». | Motif affiché par code traduit ; un **nouveau** dossier `BROUILLON` lié à l'ancien (`previousFileId`) ; profil prérempli ; pièces non reprises ; ancien dossier inchangé. | CUS-F-14, RP-15 |
| RC2-221 | P1 | A | Atteindre la borne de nouvelles demandes. | Refus explicite à la demande suivante. | CUS-F-14 |
| RC2-222 | P0 | M | Dossier `SUSPENDU` puis `CLOTURE` : parcourir le portail. | Message explicatif ; historique en lecture seule ; aucune action d'édition. | CUS-F-15, CUS-R-09 |
| RC2-223 | P1 | M/A | Consulter l'historique du dossier côté client. | Chronologie des événements **publics** uniquement ; aucune note interne. | CUS-F-18, CUS-R-06 |
| RC2-224 | P1 | M/A | Recevoir les courriels de complément, validation et rejet (Maildev). | Courriels bilingues sans donnée sensible. | CUS-F-22 |

## 8. Parcours personnel (RC2-3xx)

Portail `staff-portal`, route « Dossiers clients ». Agent A et agent B.

| ID | Prio | Mode | Scénario | Résultat attendu | Couvre |
| --- | --- | --- | --- | --- | --- |
| RC2-301 | P0 | M/A | Lister les dossiers ; filtrer par statut, affecté, période ; rechercher ; paginer. | Filtres et pagination exacts ; un agent sans `customer.file.read` est refusé. | CUS-F-24 |
| RC2-302 | P0 | M/A | Ouvrir la fiche d'un dossier `A_VERIFIER`. | Profil, pièces, historique, alertes de doublon éventuelles ; contenu des pièces **non** chargé tant qu'on ne l'ouvre pas. | CUS-F-24 |
| RC2-303 | P0 | M/A | S'affecter le dossier ; ajouter une note interne. | Affectation et note attribuées et horodatées ; la note n'apparaît **jamais** dans l'API ni l'interface client. | CUS-F-10, CUS-R-06 |
| RC2-304 | P0 | M/A | Ouvrir une pièce. | Contenu affiché en mémoire ; en-têtes `no-store` et `nosniff` ; **événement d'audit** émis (acteur, pièce, dossier). | CUS-F-08, ADR-004 S3 |
| RC2-305 | P0 | A | Ouvrir une pièce avec un agent **sans** `customer.document.read`. | Refusé. | CUS-F-08 |
| RC2-306 | P0 | M/A | Demander un complément : désigner éléments manquants et message. | Dossier `INCOMPLET` ; demande conservée dans l'historique ; événement émis. | CUS-F-11 |
| RC2-307 | P0 | M/A | Valider un dossier **avec** step-up. | `VALIDE` ; `CustomerFileValidated` émis ; historique avec instructeur et horodatage ; le client voit « validé, sans activation ». | CUS-F-12, CUS-F-17 |
| RC2-308 | P0 | A | Valider sans preuve de step-up ; avec une preuve d'une autre catégorie ; avec une preuve expirée ; avec une preuve rejouée. | **Tous refusés** ; aucun changement d'état. | CUS-R-04, RC1-211 |
| RC2-309 | P0 | M/A | Rejeter avec step-up et motif ; tenter de rejeter sans motif. | `REJETE` terminal avec motif ; sans motif refusé ; événement émis. | CUS-F-13 |
| RC2-310 | P0 | A | Tenter de rouvrir ou modifier un dossier `REJETE`. | **Refusé** (RP-15). | CUS-R-03 |
| RC2-311 | P0 | A | Les agents A et B décident en même temps sur le même dossier. | Une seule décision aboutit ; l'autre reçoit un conflit ; une seule entrée de décision. | CDC-02 §9 |
| RC2-312 | P0 | M/A | Suspendre un client validé (step-up). | `SUSPENDU` ; `CustomerSuspended` émis ; le client reste connecté en lecture. | CUS-F-15, RP-07 |
| RC2-313 | P0 | A | Valider un dossier d'un client suspendu. | Refusé tant que le client est suspendu. | CDC-02 §9 |
| RC2-314 | P0 | M/A | Réactiver le client. | Retour à l'état exact précédant la suspension ; événement émis. | CUS-R-08 |
| RC2-315 | P0 | A | Clôturer un client avec le port `ClosureEligibility` signalant une obligation (double de test). | **Refusé** (RP-08). | CUS-F-16 |
| RC2-316 | P0 | M/A | Clôturer avec le port ne signalant aucune obligation. | `CLOTURE` terminal ; `CustomerClosed` émis ; réactivation impossible. | CUS-F-16, CUS-R-08 |
| RC2-317 | P1 | M/A | Créer deux dossiers avec profil ou numéro de pièce identiques. | Alerte de doublon visible à l'examen ; **aucun rejet automatique**. | CUS-F-19, CUS-R-07 |
| RC2-318 | P0 | M/A | Consulter l'historique d'un dossier (personnel). | Chaque transition, décision, complément, lecture sensible y figure ; aucune ligne modifiable ni supprimable. | CUS-F-18 |
| RC2-319 | P0 | M/A | Parcourir le portail avec un agent n'ayant que `customer.file.read`. | Actions de décision masquées ; le backend refuse néanmoins un appel direct. | CUS-F-24 |

## 9. Sécurité et protection des données (RC2-5xx)

| ID | Prio | Mode | Scénario | Résultat attendu | Couvre |
| --- | --- | --- | --- | --- | --- |
| RC2-501 | P0 | A | **Accès croisé** : client A tente de lire, modifier, soumettre ou supprimer dossier et pièces de B, en devinant des identifiants. | **Tous refusés** (403 ou 404), journalisés ; B inchangé. | CUS-R-05 |
| RC2-502 | P0 | A | Envoyer un `identityId` ou `customerId` dans le corps ou l'URL d'une route client. | Ignoré : seule l'identité du jeton compte. | CUS-R-05 |
| RC2-503 | P0 | A | Jeton `CUSTOMER` sur routes personnel ; jeton `STAFF` sur routes `/customers/me/*`. | Refusés. | CUS-F-08, CDC-02 §3 |
| RC2-504 | P0 | A | Examiner les réponses côté client : présence éventuelle de champs de notes internes, d'identifiants du personnel, d'empreintes. | **Aucun** de ces champs. | CUS-R-06 |
| RC2-505 | P0 | A | Rechercher l'accès direct à un fichier stocké par chemin ou URL devinée. | Impossible ; seul l'endpoint contrôlé sert le contenu. | ADR-004 S3 |
| RC2-506 | P0 | M/A | Comparer un fichier stocké à l'original (empreinte). | Les octets stockés sont **chiffrés** (≠ original) ; la lecture par l'API restitue l'original, empreinte conforme. | ADR-004 S2, S6 |
| RC2-507 | P1 | M/A | Démarrer avec une clé maîtresse différente puis lire une pièce. | Erreur sûre sans contenu ni détail ; aucun plantage. | ADR-004 S2 |
| RC2-508 | P0 | A | Saisir du HTML/script dans les champs libres (profil, message de complément, note). | Affiché échappé dans les deux portails ; aucune exécution. | CDC-02 §8.8 |
| RC2-509 | P0 | M/A | Après la recette complète, rechercher dans tous les journaux (services, navigateur) : contenu de pièces, numéros de pièces, adresses, jetons, codes. | **Aucune occurrence**. | ADR-004 S10 |
| RC2-510 | P0 | M/A | Inspecter les payloads des événements sortants et d'audit. | Identifiants et types seulement ; ni contenu de pièce ni numéro de pièce ni adresse. | ADR-003 §4 |
| RC2-511 | P1 | M/A | Si l'analyseur est activé : déposer la chaîne de test standard. | Document `INFECTED`, jamais servi ; sinon `SCAN_SKIPPED` documenté. | ADR-004 S8 |
| RC2-512 | P0 | A | Examiner les en-têtes des réponses de contenu de pièce. | `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`. | ADR-004 S3 |
| RC2-513 | P0 | A | Un client lit l'une de ses propres pièces. | Journalisée sans notification ; le contenu n'est pas persisté par le navigateur (cf. RC2-703). | ADR-004 S9 |

## 10. Événements sortants et résilience (RC2-6xx)

| ID | Prio | Mode | Scénario | Résultat attendu | Couvre |
| --- | --- | --- | --- | --- | --- |
| RC2-601 | P0 | M/A | Après les parcours 2xx et 3xx, lister l'outbox de `customer-service`. | Événements attendus (CDC-02 §8.3) : `CustomerCreated`, `CustomerFileSubmitted`, `CustomerFileComplementRequested`, `CustomerFileValidated`, `CustomerFileRejected`, `CustomerSuspended`, `CustomerReactivated`, `CustomerClosed`, `CustomerDocumentAccessed`. | CUS-F-21 |
| RC2-602 | P0 | A | Brancher un consommateur de test signé ; envoyer les événements. | Réception conforme, schéma valide, doublons tolérés. | ADR-003 |
| RC2-603 | P0 | A | Rendre le transport indisponible pendant des décisions du personnel. | Les décisions aboutissent ; les événements s'accumulent puis sont livrés **sans perte**. | CUS-F-21 |
| RC2-604 | P0 | A | Arrêter `customer-service` pendant une soumission. | Réponse d'erreur propre côté client ; aucune donnée partielle ; reprise possible. | CDC-02 §9 |
| RC2-605 | P0 | M/A | Redémarrer `customer-service` en cours d'utilisation. | Les jetons déjà émis restent acceptés ; les sessions ne sont pas perdues. | CDC-02 §9 |
| RC2-606 | P1 | A | Déclencher un état de pièce `INFECTED` ou illisible (double de test). | Jamais servi ; erreur sûre. | ADR-004 S8 |

## 11. Interfaces et états (RC2-7xx)

À exécuter dans **les deux portails** aux largeurs 360, 768 et 1280 px.

| ID | Prio | Mode | Scénario | Résultat attendu | Couvre |
| --- | --- | --- | --- | --- | --- |
| RC2-701 | P0 | M/A | FR puis EN sur tous les écrans du dossier et de l'examen ; changer, recharger. | Libellés, erreurs, messages de statut traduits ; texte saisi par l'agent affiché tel quel. | CUS-F-23, CUS-F-24 |
| RC2-702 | P0 | M | Parcourir chaque écran aux trois largeurs. | Aucun défilement horizontal de la page ; tableaux et visionneuse utilisables ; téléversement possible sur mobile (caméra). | CUS-F-23 |
| RC2-703 | P0 | M | Après consultation d'une pièce, inspecter Cache Storage, `localStorage`, `sessionStorage`, IndexedDB et les caches de requêtes. | **Aucune** pièce, réponse d'API ou donnée personnelle persistée ; URL d'objet révoquée à la fermeture de la visionneuse. | ADR-005 F4, F7 |
| RC2-704 | P0 | M | Passer hors ligne en pleine modification de brouillon, puis en ligne. | Indicateur d'erreur ; **aucune perte** de saisie ; aucune requête rejouée automatiquement. | CUS-F-03 |
| RC2-705 | P1 | M | Ouvrir une URL inconnue ; basculer le thème ; langue du navigateur. | Comportements du cœur 1 conservés. | RC1-601, 603, 604 |
| RC2-706 | P1 | M | Vérifier que `ThemeProvider`, vues d'état, `StatusBadge`, `Timeline`, `ConfirmDialog` proviennent de `packages/ui` et que les deux portails n'ont pas de copie locale. | Aucune duplication ; aucun changement visuel non voulu. | ADR-005 F2, F3 |
| RC2-707 | P0 | M | Table des états (identité, dossier) : afficher un client de référence par état. | Message, couleur sémantique et action conformes ; l'activation n'est affichée qu'en 2B. | ADR-005 F5 |
| RC2-708 | P1 | M | Rafraîchissement du statut : changer l'état côté personnel, observer le portail client. | Mise à jour à la prise de focus ou à l'intervalle ; pas de rechargement intempestif. | ADR-005 F12 |
| RC2-709 | P1 | M | Accessibilité : navigation clavier, étiquettes, focus, lecteur d'écran sur le dépôt de pièces et la visionneuse. | Parcours réalisable au clavier ; champs étiquetés. | ADR-005 §4 |
| RC2-710 | P0 | M | Console réseau et console du navigateur pendant les parcours. | Aucun jeton, mot de passe, code ni donnée de pièce journalisés par l'application. | ADR-002 §3.1 |

## 12. Exploitation, contrats et hébergeur (RC2-8xx et 9xx)

### 12.1 Exploitation et contrats (RC2-8xx)

| ID | Prio | Mode | Scénario | Résultat attendu | Couvre |
| --- | --- | --- | --- | --- | --- |
| RC2-801 | P0 | M/A | Recréer la base de `customer-service` vide ; rejouer les migrations deux fois. | Succès ; seconde exécution sans effet ; seeds (catalogue de pièces) présents. | CDC-02 §8.1 |
| RC2-802 | P0 | A | **Test de contrat** : `customer-service` consomme un **vrai** `IdentityRegistered` produit par `auth-service`. | Création du client ; schéma validé sur les deux faces. | CDC-02 §8.7 |
| RC2-803 | P0 | A | Test de contrat des jetons : `customer-service` vérifie un jeton réel via le JWKS d'`auth-service`. | Accepté ; refus d'un jeton falsifié. | RC1-401 |
| RC2-804 | P1 | A | Comparer `/docs-json` de `customer-service` à sa collection Postman. | Aucune opération manquante ou obsolète. | ADR-002 §10 |
| RC2-805 | P0 | M/A | Build, lint, typecheck, tests de `customer-service`, `@kgpay/contracts`, `@kgpay/common`, `packages/ui`, des deux portails. | Tout passe ; règles de dépendance respectées (aucun import entre services, `packages/ui` sans dépendance vers une application). | ADR-001 §4 |
| RC2-806 | P1 | M/A | Sauvegarde puis restauration de la base **et** du dossier de stockage sur un environnement vierge. | Dossiers et pièces relisibles, empreintes conformes ; restauration documentée. | ADR-004 §4 |
| RC2-807 | P1 | M/A | Rotation de la clé maîtresse documentaire (si la procédure existe). | Anciennes pièces relisibles ; nouvelles chiffrées avec la nouvelle clé ; identifiant de clé tracé. | ADR-004 S2 |
| RC2-808 | P1 | M | Vérifier que les paramètres du §2.3 sont lus depuis la configuration (aucune valeur codée en dur). | Changer la valeur change le comportement sans modifier le code. | CDC-02 §8.4 |

### 12.2 Hébergeur mutualisé (RC2-9xx) — porte G2 uniquement

À exécuter sur l'environnement cible (PlanetHoster, Node via CloudLinux) quand le développement local est conforme ; les builds viennent de la chaîne CI (workflows `first-deployment`, `build-artifacts`, `deploy-planet-host`).

| ID | Prio | Mode | Scénario | Résultat attendu | Couvre |
| --- | --- | --- | --- | --- | --- |
| RC2-901 | P0 | M | Lancer la chaîne CI ; déployer les artefacts de `customer-service` et des portails. | Artefacts produits par la CI, déployés sans build sur le serveur. | ADR-002 §5 |
| RC2-902 | P0 | M/A | Scanner les artefacts et le dépôt : secrets, clés, mots de passe. | **Aucun secret** dans les artefacts ni dans le dépôt ; secrets injectés hors dépôt. | ADR-001 §5 |
| RC2-903 | P0 | M | Démarrer le service Node depuis l'outil de l'hébergeur ; contrôler `GET /health` en HTTPS. | Réponse positive derrière le certificat de l'hébergeur. | ADR-002 §5 |
| RC2-904 | P0 | A | Appeler `/internal/events` **depuis Internet** (hors du producteur) sans signature. | **Refusé** : la signature est la seule protection (non masquable). | ADR-003 §7 |
| RC2-905 | P0 | M/A | Inscrire un client sur l'environnement cible. | `IdentityRegistered` livré en HTTPS entre services ; client créé ; délai relevé. | ADR-003 E3 |
| RC2-906 | P0 | M/A | Téléverser une pièce à la limite haute (5 Mo) puis au-dessus. | Accepté puis refusé **proprement** (pas d'erreur serveur de l'hébergeur ou du proxy). | ADR-004 §5 point 4 |
| RC2-907 | P0 | M | Cookies : attributs `Secure`, `HttpOnly`, `SameSite` ; enregistrement du Service Worker sous le chemin déployé. | Conformes à la décision finale ; Service Worker actif sur la bonne portée. | RC1-705 |
| RC2-908 | P1 | M | Action manuelle via le dépôt cloné sur le serveur (migration, rejeu d'événements `DEAD`). | Procédure documentée et réussie ; aucune dérive entre dépôt cloné et artefacts déployés. | Contexte de déploiement |
| RC2-909 | P1 | M | Redémarrage du service par l'hébergeur ; coupure pendant une opération. | Reprise sans perte (outbox, inbox, réessais). | CUS-F-21 |
| RC2-910 | P1 | M | Retour arrière vers l'artefact précédent. | Service opérationnel ; migrations compatibles ou procédure de restauration documentée. | — |

## 13. Porte G1 : passage au CDC-03

### 13.1 Couverture des exigences

| Exigence | Tests | Exigence | Tests |
| --- | --- | --- | --- |
| CUS-F-01 | 101 à 105 | CUS-F-14 | 220, 221 |
| CUS-F-02 | 106 | CUS-F-15 | 222, 312, 313, 314 |
| CUS-F-03 | 202, 203, 204, 704 | CUS-F-16 | 315, 316 |
| CUS-F-04 | 209, 210 (contrôle de complétude) | CUS-F-17 | 307 |
| CUS-F-05 | 209, 210, 211 | CUS-F-18 | 223, 318 |
| CUS-F-06 | 205, 215, 217, 219 | CUS-F-19 | 317 |
| CUS-F-07 | 206 | CUS-F-20 | 107 |
| CUS-F-08 | 304, 305, 503 | CUS-F-21 | 105, 110 à 112, 601 à 603 |
| CUS-F-09 | 207, 208, 212 | CUS-F-22 | 224 |
| CUS-F-10 | 303 | CUS-F-23 | 201, 213, 701, 702, 707 |
| CUS-F-11 | 214, 306 | CUS-F-24 | 301, 302, 319, 701 |
| CUS-F-12 | 307, 308 | CUS-F-25 | N/A (P2) |
| CUS-F-13 | 309, 310 | CUS-F-26 | N/A (incrément 2B) |

### 13.2 Critères de la porte G1 (passage au développement du CDC-03)

La porte G1 est franchie lorsque **toutes** les conditions suivantes sont réunies :

1. **Tous les tests P0 sont PASS**, y compris la non-régression du §4.
2. Les tests P1 sont PASS, ou chaque écart est accepté par écrit avec responsable et échéance.
3. **Aucune anomalie bloquante ni majeure ouverte.**
4. Les 12 critères de recette globaux du CDC-02 §11 sont couverts.
5. Les tests de contrat RC2-802 et RC2-803 sont PASS : ils servent de modèle au catalogue (ADR-006).
6. La reprise après panne du transport est prouvée (RC2-105, 110 à 112, 603) : c'est le prérequis de la **projection du catalogue** du cœur 3.
7. Le délai de livraison d'un événement entre `auth-service` et `customer-service` est **relevé** (pour calibrer `CATALOG_MAX_STALENESS` et le délai de propagation d'une suspension, ADR-006).
8. Les ADR-003, ADR-004, ADR-005 sont consignés comme validés ou amendés ; **ADR-006 et ADR-007 sont validés** par le porteur (ils conditionnent le code du CDC-03).
9. Le CDC-02 est mis à jour : état d'avancement, limites connues, journal des décisions.
10. Résultats et preuves consignés dans `docs/journal/<date>/RECETTE-02-resultats.md`.

### 13.3 Limites connues acceptables pour G1

| Limite | Traitement |
| --- | --- |
| Analyse antivirus non activée (`SCAN_SKIPPED`). | Acceptée en G1 ; bloquante pour la production (G2) si le juridique l'exige. |
| Notifications par e-mail via adaptateur SMTP local (Maildev). | Remplacées par le cœur 12 ; fournisseur réel avant G2. |
| `ClosureEligibility` avec adaptateur « aucune obligation ». | Remplacé au CDC-06, avec test de contrat bloquant. |
| Durées de conservation des dossiers et pièces non fixées. | Bloquant pour la production, pas pour G1. |
| Incrément 2B (activation partenaire) non développé. | Attendu après le cœur 3. |
| Réexamen périodique et expiration de pièces (CUS-F-25). | P2. |

### 13.4 Porte G2 (mise en production du cœur 2, rappel)

En complément de G1 : bloc RC2-9xx conforme sur l'hébergeur ; recette rejouée **sans profil raccourci** ; fournisseur SMTP réel ; durées de conservation fixées ; décision sur l'antivirus ; sauvegarde et restauration (base **et** stockage) vérifiées ; clé maîtresse documentaire sauvegardée séparément ; procédure de support définie pour un client sans accès à son e-mail.

## 14. Automatisation, preuves et résultats

### 14.1 Automatisation proposée

| Niveau | Outil | Tests |
| --- | --- | --- |
| API | Tests d'intégration du service + exécuteur de la collection Postman | 001 à 010, 101 à 112, 203, 206, 211, 212, 215 à 218, 308, 310, 311, 313, 315, 501 à 505, 510, 512, 601 à 604, 801 à 804 |
| Navigateur | Playwright (`e2e/`, ADR-005 F13) | 201, 202, 204, 205, 207 à 210, 213, 214, 220, 301 à 304, 306, 307, 309, 312, 316, 701, 702 |
| Contrat | Script de vérification JWKS + consommateur de test signé | 406, 602, 802, 803 |
| Manuel | Checklists de ce document | 703, 704, 709, 806, 9xx |

**Automatiser d'abord** les tests de sécurité (RC2-308, 501 à 505, 510, 512), à ajouter à l'ensemble de non-régression commun avec ceux de RECETTE-01 (RECETTE-01 §9). Ils sont rejoués à chaque cœur.

### 14.2 Preuves et fiche de résultats

Mêmes règles que RECETTE-01 §10 : aucune preuve ne contient de mot de passe, code, jeton, contenu de pièce ni numéro de pièce.

| ID | Statut | Testeur | Date | Preuve / anomalie | Commentaire |
| --- | --- | --- | --- | --- | --- |
| RC2-401 | | | | | |
| RC2-001 | | | | | |
| … | | | | | |

Synthèse à joindre : nombre de PASS, FAIL, BLOCKED, N/A, REPORTÉ ; anomalies ouvertes par gravité ; **décision G1 (conforme / conforme avec réserves / non conforme)** ; signataires (porteur du projet, testeur).

### 14.3 Ce que RECETTE-03 ajoutera

`partner-service` et sa base ; projection du catalogue chez un consommateur de test ; approbation à deux acteurs ; mesure du délai de propagation d'une suspension ; non-régression des tests de sécurité de RECETTE-01 et RECETTE-02.
