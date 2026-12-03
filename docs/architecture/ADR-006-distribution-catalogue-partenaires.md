# ADR-006 — Distribution du catalogue partenaires aux autres services

**Projet :** KG Pay (Kab Gateway Payment)
**Date :** 30 novembre 2026
**Statut :** Proposé, à valider avant le code du CDC-03
**Portée :** backend, `partner-service` (cœurs 3 puis 4) et ses consommateurs (cœurs 2B, 5, 7, 8, 9, 11).
**Dépend de :** ADR-001 (D2, D4, D7), ADR-003 (transport, enveloppe, inbox).

**Légende :** **[DÉCISION]** du porteur · **[PROPOSITION]** à valider · **[POINT OUVERT]**.

---

## 1. Contexte

Le catalogue (partenaires, méthodes, capacités, pays, devises) est consulté par presque tous les cœurs financiers à chaque opération : « cette méthode est-elle sélectionnable maintenant ? ». ADR-001 D4 interdit la lecture de la base d'un autre service ; D7 réserve les appels synchrones aux cas justifiés. Un appel HTTP vers `partner-service` à chaque opération créerait un couplage de disponibilité : une panne du catalogue bloquerait les paiements.

Sur l'hébergement mutualisé (ADR-003), un service qui tombe ou redémarre est un cas courant, pas exceptionnel.

## 2. Décisions proposées

| # | Décision | Statut |
| --- | --- | --- |
| C1 | `partner-service` est l'**unique autorité** du catalogue. Il n'y a qu'une version publiée et active à la fois; les consommateurs gardent une **projection locale en lecture seule**, alimentée par événements. | [PROPOSITION] |
| C2 | Chaque modification persistée de l'état publié qui affecte la disponibilité produit un numéro de **`catalogVersion`** strictement croissant, porté par les événements concernés. Les modifications de brouillons non publiés n'incrémentent pas cette version. | [PROPOSITION] |
| C3 | Un point **`GET /internal/catalog/snapshot`** retourne l'état complet de l'unique version publiée à la `catalogVersion` courante (protégé comme `/internal/events`, ADR-003 E5). Il sert à l'initialisation d'un consommateur et à la **resynchronisation**. | [PROPOSITION] |
| C4 | Le consommateur mémorise `lastAppliedVersion`. Version suivante attendue → application ; version déjà vue → ignorée (idempotence) ; **saut de version** → resynchronisation par snapshot. | [PROPOSITION] |
| C5 | **Échec fermé** : si la projection n'a jamais été initialisée, ou est plus ancienne que `CATALOG_MAX_STALENESS` (paramètre), les **nouvelles** opérations utilisant ce catalogue sont refusées comme « méthode indisponible ». Les opérations déjà engagées se poursuivent (RP-06). | [PROPOSITION] |
| C6 | Les identifiants stables partagés sont le **`code`** (partenaire, méthode, devise, pays) et l'`id` UUIDv7. Un `code` est **immuable** une fois la fiche sortie de `BROUILLON`. | [PROPOSITION] |
| C7 | Les conditions contractuelles et les plafonds de capacité sont **datés** (`validFrom`, `validTo`) et ne sont jamais écrasés : une modification ajoute une nouvelle période. La projection expose les conditions **en vigueur à la date demandée**. | [PROPOSITION] |
| C8 | Aucune fiche du catalogue n'est supprimée physiquement. `DESACTIVEE` est terminal. | [PROPOSITION] (ADR-002 D10) |
| C9 | Le catalogue ne contient **aucun secret** et aucun détail d'appel HTTP (cœur 4). Les contacts opérationnels d'un partenaire sont des données personnelles minimales, absentes des événements et du snapshot. | [PROPOSITION] |
| C10 | La publication d'un brouillon suit deux validations liées par OTP e-mail : le demandeur confirme la demande, puis une identité distincte l'approuve avec son propre OTP; la seconde validation publie (RP-10). `GLOBAL_SUPER_ADMIN` approuve normalement; si le demandeur est l'unique super-admin, un `CONFIGURATION_ADMIN` distinct peut approuver. La suspension reste immédiate (un acteur, step-up). Le mécanisme (`ApprovalRequest`) reste local à `partner-service` en V1; le cœur 10 pourra le reprendre. | [DÉCISION] du porteur, 2 déc. 2026 |
| C11 | Aucune donnée réelle de partenaire dans les migrations ni dans le code : le catalogue réel se saisit par l'interface ; les jeux de test utilisent des partenaires fictifs identifiés. | [PROPOSITION] |
| C12 | Un brouillon peut être créé vide ou copié depuis une version publiée antérieure. La copie reste modifiable et la source immuable; sa publication crée une nouvelle `catalogVersion` monotone. Un brouillon vide n'est pas publiable. | [DÉCISION] du porteur, 2 déc. 2026 |
| C13 | Un catalogue ne porte pas de cycle de vie indépendant avec plusieurs catalogues actifs : une seule version publiée est active à la fois, et aucune ne l'est avant la première publication. La version d'un catalogue n'est pas une version de documentation client/API. | [DÉCISION] du porteur, 2 déc. 2026 |
| C14 | Créer ou modifier un brouillon ne requiert pas de validation à deux personnes. Seule sa publication est soumise au parcours C10. Une suspension d'urgence demeure immédiate. | [DÉCISION] du porteur, 2 déc. 2026 |

## 3. Cycle d'un changement

```mermaid
sequenceDiagram
    actor R as Demandeur
    actor A as Approbateur distinct
    participant P as partner-service
    participant K as Consommateur
    R->>P: Demande de publication du brouillon
    P-->>R: OTP e-mail
    R->>P: Confirmation avec OTP
    P->>P: ApprovalRequest en attente
    P-->>A: Notification d'approbation
    A->>P: Approbation avec son OTP e-mail
    P->>P: Vérifie l'identité distincte et publie
    P->>P: Transaction, catalogVersion N+1, outbox
    P-->>K: Evenement avec catalogVersion N+1
    K->>K: Version attendue puis application
    K->>P: GET snapshot si saut de version
    P-->>K: Etat complet a la version courante
```

## 4. Conséquences

**Positives**

- Une panne de `partner-service` ne bloque pas la lecture du catalogue par les autres services (dans la limite de `CATALOG_MAX_STALENESS`).
- Les consommateurs sont testables seuls avec un snapshot de test.
- La resynchronisation est un mécanisme unique, utilisé aussi après un événement `DEAD` (ADR-003 E8).

**Coûts assumés**

- Cohérence à terme : une suspension met un délai borné à se propager. Ce délai se mesure en recette (RECETTE-03) ; la suspension d'urgence n'est donc pas « instantanée » à l'échelle du système.
- Chaque consommateur implémente la projection ; le code commun (gestion de version, snapshot, échec fermé) est fourni par un helper technique de `@kgpay/common`.
- Le snapshot grossit avec le catalogue : acceptable pour quelques partenaires ; à reconsidérer si le volume change d'ordre de grandeur.

## 5. Points ouverts

1. Valeur de `CATALOG_MAX_STALENESS` et fréquence d'une resynchronisation périodique de sécurité.
2. Délai de propagation maximal acceptable pour une suspension (objectif à fixer avec le métier).
3. Reprise du mécanisme d'approbation par le cœur 10, ou conservation locale.
4. Exposition du snapshot sur l'hébergeur mutualisé : accessible publiquement par construction, protégé par la signature (ADR-003 E5) ; confirmer qu'un filtrage supplémentaire par adresse est possible.

Les décisions C12 et C13 clarifient le cycle des brouillons et des versions publiées; elles ne valident pas encore l'ensemble de cet ADR ni ses points ouverts.

## 6. Mises à jour induites

| Document | Mise à jour |
| --- | --- |
| ADR-003 | Ajouter le snapshot aux points internes signés ; préciser que `/internal/*` n'est pas masquable sur l'hébergeur mutualisé et que la signature est la seule garantie. |
| CDC-01 §8.6 | Catégories de step-up `catalog-publication` et `catalog-suspension`. |
| CDC-02 §8.3 | `MethodSuspended` et suivants consommés par le cœur 2 (affichage uniquement, RP-06). |
| `@kgpay/common` | Helper de projection versionnée. |
