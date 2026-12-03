# ADR-007 — Montants, devises et pays : représentation et transport

**Projet :** KG Pay (Kab Gateway Payment)
**Date :** 30 novembre 2026
**Statut :** Proposé, à valider avant le code du CDC-03
**Portée :** backend et frontend, tous les cœurs. Le cœur 3 est le premier à transporter des montants (plafonds de capacité par devise). Répond à ADR-002 §8 point 6 (source de la liste des devises, unités mineures).
**Prolonge :** ADR-001 D10 (montants en entiers, unité mineure, code devise), ADR-002 D8.

**Légende :** **[DÉCISION]** du porteur · **[PROPOSITION]** à valider · **[POINT OUVERT]**.

---

## 1. Contexte

L'argent est manipulé par presque tous les cœurs suivants (opérations, ledger, frais, versements). Une représentation ambiguë (nombre à virgule, arrondi implicite, devise absente) produit des erreurs silencieuses et irréparables. Le choix doit être fait **avant** le premier montant, côté base, API, contrats et interface.

Devises envisagées : XAF, EUR, USD (ADR-002 §6). Zone envisagée : CEMAC, couverture exacte à fixer (référentiel v0.3 §10).

## 2. Décisions proposées

| # | Décision | Statut |
| --- | --- | --- |
| M1 | Un montant est toujours un couple **`{ "amountMinor": "<entier en chaîne>", "currency": "<code ISO 4217>" }`**. Jamais un nombre seul, jamais un nombre à virgule. | [PROPOSITION] |
| M2 | Dans l'API, `amountMinor` est une **chaîne d'entiers** (pas un nombre JSON) pour éviter toute perte de précision et toute ambiguïté entre systèmes. | [PROPOSITION] |
| M3 | En base : entier 64 bits (ou numérique sans décimales), avec le code devise dans la même ligne. Aucun type flottant. | [PROPOSITION] |
| M4 | En code : calcul et comparaison avec des entiers de précision arbitraire (`BigInt`), jamais avec `number` pour des montants. | [PROPOSITION] |
| M5 | **Exposant de la devise** (nombre de décimales de l'unité mineure) tiré d'une table ISO 4217 versionnée dans `@kgpay/contracts` : XAF = 0, EUR = 2, USD = 2. Le **service** décide quelles devises sont **ouvertes** à l'activité (données du cœur 3) ; le package n'en décide pas. | [PROPOSITION] |
| M6 | XAF est la devise de référence demandée par le porteur, sans remplacer la devise réellement communiquée par un partenaire. Dans le CDC-03, les plafonds et montants restent dans leur devise native; aucune équivalence vers XAF n'est calculée avant validation d'une politique de change. Aucune somme ni comparaison entre devises n'est implicite. | [DÉCISION] pour XAF comme référence et l'absence de conversion dans le CDC-03; politique de change inter-cœurs à définir |
| M7 | Les règles d'**arrondi** (frais proportionnels, etc.) appartiennent au cœur 8 ; un montant déjà arrondi à l'unité mineure est la seule forme échangée. | [PROPOSITION] |
| M8 | **Frontend** : un seul module de formatage et d'analyse dans `@kgpay/common` ou `@kgpay/contracts` (utilisable par les portails) : formatage localisé à partir de `amountMinor`, `currency` et de la langue ; analyse d'une saisie utilisateur vers une chaîne d'entiers par calcul sur chaînes, sans passer par un flottant. | [PROPOSITION] |
| M9 | **Pays** : codes ISO 3166-1 alpha-2. Le service tient la liste des pays **ouverts** ; les contrats n'embarquent que la liste ISO pour validation de format. | [PROPOSITION] |
| M10 | Les schémas de transport (Yup côté navigateur, schéma OpenAPI côté service) partagent la même définition de `Money` dans `@kgpay/contracts/transport`. | [PROPOSITION] |
| M11 | Les montants n'apparaissent pas dans les journaux applicatifs au-delà du nécessaire ; les événements d'audit les portent en entier et avec la devise. | [PROPOSITION] |

## 3. Exemple

```json
{
  "minAmount": { "amountMinor": "100", "currency": "XAF" },
  "maxAmount": { "amountMinor": "1000000", "currency": "XAF" }
}
```

Affichage FR : « 100 FCFA » à « 1 000 000 FCFA » ; le texte affiché vient du formatage localisé, jamais d'une concaténation.

## 4. Conséquences

- Aucune erreur d'arrondi flottant possible ; la devise accompagne toujours le montant.
- Le surcoût (chaînes dans l'API, `BigInt` dans le code) est faible et évite une migration coûteuse plus tard.
- Les tests unitaires de `Money` (parse, format, comparaison, devise différente) sont un livrable du cœur 3, réutilisé ensuite.
- L'interface de saisie doit gérer l'exposant par devise (pas de décimales pour XAF).
- Une conversion future devra préciser au minimum le taux et sa source, l'horodatage, le sens de conversion, la précision et la règle d'arrondi. Le montant source dans la devise native reste conservé; l'équivalent XAF ne doit pas le remplacer.

## 5. Points ouverts

1. Liste exacte des devises et pays ouverts (cœur 3, saisie par l'administration).
2. Symboles et libellés de devise par langue (FR/EN).
3. Plafond de taille d'un montant (nombre de chiffres) : à fixer avec le cœur 6.
4. Montants négatifs : interdits dans `Money` ; les contre-passations se modélisent par sens d'écriture (cœur 6).
5. Politique de change : taux, source, date d'application, arrondis, frais éventuels et statut indicatif ou contractuel de l'équivalent. À cadrer dans le cœur financier approprié avant toute conversion opérationnelle.

## 6. Mises à jour induites

| Document | Mise à jour |
| --- | --- |
| ADR-002 §8 point 6 | Renvoyer vers M5, M8, M9. |
| `@kgpay/contracts` | Ajouter `Money`, table des devises, schémas de transport. |
| `@kgpay/common` | Helpers `Money` (parse, format, comparaison). |
| README §6 | Reprendre M1 à M4 dans les conventions. |
