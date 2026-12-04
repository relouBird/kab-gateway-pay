# ADR-008 — Secrets partenaires et moteur d'intégration

**Projet :** KG Pay (Kab Gateway Payment)
**Date :** 4 décembre 2026
**Statut :** Proposé, à valider avant le code du CDC-04
**Portée :** backend, `partner-service` (cœur 4) et `payment-service` (cœur 5).
**S'appuie sur :** ADR-001 (D4, D5, §5), ADR-003 (appels internes signés), ADR-004 (chiffrement), ADR-006 (distribution versionnée).

**Légende :** **[PROPOSITION]** à valider · **[POINT OUVERT]**.

---

## 1. Le problème en deux phrases

Le cœur 4 décrit comment parler à chaque partenaire : adresses, champs, authentification. Le cœur 5 doit s'en servir à chaque paiement, avec des **secrets** (clés, mots de passe) qui ne doivent fuiter ni dans les événements, ni dans les journaux, ni dans le navigateur.

Il faut donc décider : où vivent les secrets, qui exécute la configuration, et comment elle arrive jusqu'au cœur 5.

## 2. Décisions proposées

| # | Décision | Pourquoi |
| --- | --- | --- |
| I1 | **Mappings déclaratifs, jamais de script.** Une configuration n'utilise qu'un catalogue **fermé** de transformations (copier, constante, identifiant généré, date, montant, table de correspondance, assemblage de texte). | Évite un moteur de scripts arbitraires (interdit par le référentiel v0.3 §5.4) et rend la configuration vérifiable. |
| I2 | **Un moteur technique partagé**, `@kgpay/integration-kit` : construire une requête, lire une réponse, normaliser un résultat, vérifier un callback. Il ne contient **aucune règle métier** de paiement. Il est utilisé par `partner-service` (tests) et `payment-service` (exécution). | Une seule implémentation, testée une fois. Reste dans la règle des packages techniques (ADR-001 §4). |
| I3 | **La configuration (sans secret)** est distribuée comme le catalogue : numéro de version, événements, snapshot signé, échec fermé (ADR-006). Un seul compteur `catalogVersion` pour tout `partner-service`. | Un seul mécanisme à comprendre et à tester. |
| I4 | **Les secrets** sont stockés **chiffrés** dans la base de `partner-service` (clé maîtresse injectée à l'exécution, comme ADR-004 S2), en **écriture seule** : on peut les définir ou les remplacer, jamais les relire dans une interface. | Pas de coffre-fort externe disponible sur l'hébergement mutualisé ; le chiffrement applicatif suffit pour la V1. |
| I5 | **Résolution à la demande** : `payment-service` demande un secret à `partner-service` par un appel interne signé (ADR-003 E5), le garde **en mémoire** pour une courte durée, jamais sur disque. Chaque lecture est journalisée (qui, quel secret, quand), sans la valeur. Seuls les services autorisés peuvent le demander. | Les secrets ne voyagent ni par événement ni par snapshot. |
| I6 | **Résultat d'un appel = 5 issues** : `SUCCESS`, `PENDING`, `FAILED` (échec certain), `REJECTED`, `UNKNOWN`. **Tout ce qui n'est pas explicitement reconnu devient `UNKNOWN`**, jamais un succès. Délai dépassé, coupure réseau, réponse illisible : `UNKNOWN`. | Applique le principe « un timeout n'est ni un succès ni un échec » (référentiel §2, RP-02). |
| I7 | **Aucun réessai automatique** d'un appel qui modifie de l'argent dans le moteur. Le moteur dit ce qui s'est passé ; le cœur 5 décide de la suite (RP-02, RP-03). | Évite les doubles collectes. |
| I8 | **Protection contre les appels détournés (SSRF)** : l'adresse de base d'un partenaire vient uniquement de la fiche d'environnement saisie par l'administration, en HTTPS ; les chemins de la configuration sont relatifs ; adresses privées ou locales refusées ; redirections non suivies. | Une configuration ne doit pas pouvoir faire appeler n'importe quoi. |

## 3. Qui fait quoi

```mermaid
flowchart LR
    A[Admin staff-portal] --> P[partner-service]
    P -->|config sans secret, versionnee| K[payment-service]
    K -->|demande de secret signee| P
    K -->|appel HTTPS| X[Partenaire]
    P -->|test sandbox| X
```

## 4. Conséquences

- Les secrets restent dans un seul service et un seul stockage.
- `payment-service` peut fonctionner avec la configuration en cache si `partner-service` est indisponible ; seule la **demande de secret** nécessite un appel (et un secret déjà en mémoire continue de servir pendant sa durée de vie courte).
- Une clé maîtresse perdue rend les secrets illisibles : sauvegarde séparée obligatoire avant la production.
- Le moteur partagé doit être très bien testé : c'est le point où une erreur coûte de l'argent.

## 5. Points ouverts

1. Durée de vie en mémoire d'un secret côté `payment-service`.
2. Besoin d'un coffre-fort externe plus tard (le port `SecretStore` le permettra sans changer le reste).
3. Adresse IP de sortie : de nombreux partenaires n'acceptent que des IP fixes déclarées ; l'hébergement mutualisé peut ne pas en offrir (voir CDC-04 §10).

## 6. Mises à jour induites

| Document | Mise à jour |
| --- | --- |
| ADR-001 §4 | Ajouter `@kgpay/integration-kit` aux packages partagés techniques. |
| ADR-001 §5 | Ajouter la clé maîtresse des secrets à `runtimeOnlyKeys` de `partner-service`. |
| ADR-006 | Préciser que le compteur `catalogVersion` couvre aussi les publications de configuration. |
| ADR-003 | Ajouter la lecture de secret aux appels internes signés (autorisation par service, journalisée). |
