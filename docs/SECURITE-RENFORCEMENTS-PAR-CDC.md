# Protections à renforcer par CDC

Ce registre reprend uniquement les gates, risques et points ouverts attestés
dans les CDC et ADR existants. Il ne valide pas les propositions, ne remplace
pas une recette de sécurité et n'invente pas de politiques métier. À mettre à
jour au fil des décisions et des validations.

## Cœur 1 — Identité et accès (CDC-01)

| Sujet | État attesté | À compléter avant |
| --- | --- | --- |
| Livraison des e-mails et SMTP | L'application utilise un transport SMTP commun avec contrôle TLS en production. Le fournisseur de production, ses paramètres d'exploitation et la validation de livraison restent à confirmer selon les points ouverts du CDC-01. | Mise en production et recette d'envoi réelle. |
| Perte d'accès à la boîte e-mail | L'e-mail est le seul identifiant vérifié et le facteur OTP obligatoire. La disponibilité de la boîte est un risque résiduel ; le parcours support de récupération pour un CUSTOMER qui a perdu son accès reste à définir. Aucun OTP de récupération par téléphone n'est autorisé. | Validation du parcours support et de ses contrôles. |
| CORS, cookies et protections navigateur | Les origines exactes sont centralisées et les origines HTTP sont refusées en production. La liste d'origines réelles, les attributs de cookies, CSRF et la validation du déploiement frontend doivent être confirmés pour chaque environnement. CORS ne constitue pas un contrôle d'accès à l'API. | Recette de déploiement frontend/production. |
| Durée de conservation et effacement | Les règles de conservation/effacement qui ne sont pas définies par le CDC ne doivent pas être inventées. Établir la politique approuvée pour les données d'identité et les journaux concernés. | Décision métier/conformité avant toute purge automatisée. |

## Cœur 2 — Cycle de vie client (CDC-02)

| Sujet | État attesté | À compléter avant |
| --- | --- | --- |
| Documents réels | Les téléversements actuels sont limités aux documents synthétiques de développement/test ; aucun accès direct par URL n'est prévu. Le stockage de production et ses protections (chiffrement, contrôle d'accès, analyse, sauvegarde/restauration et conservation lorsque requis) ne sont pas validés. | Toute recette ou activation avec des documents réels. |
| Hébergement des documents | ADR-004 laisse la validation de la cible d'hébergement et des propriétés opérationnelles comme une gate. Le stockage local hors webroot ne constitue pas à lui seul une solution de production. | Approbation de l'hébergement et des protections associées. |
| Clés de données personnelles | AES-256-GCM et une clé HMAC de recherche distincte sont utilisés ; la tranche 2A prévoit une clé active de chaque type sans rotation. Les procédures opérationnelles de protection, sauvegarde et renouvellement restent à valider avant production. | Revue sécurité/opérations de production. |
| Catalogue initial | Le catalogue de formulaires et d'exigences documentaires doit être approuvé par la conformité. Le code ne choisit pas les champs obligatoires à sa place. | Recette métier du cycle client. |
| Détection de doublons | Les critères de comparaison restent un point ouvert ; aucune règle de rapprochement ou décision de doublon ne doit être ajoutée sans arbitrage. | Implémentation de la détection et recette correspondante. |
| Conservation et suppression des données | N'ajouter aucune durée de rétention, purge ou suppression physique de document qui ne soit décidée par le CDC ou la conformité. | Décision explicite avant automatisation. |

## Cœurs non documentés

Les CDC des autres cœurs ne sont pas encore disponibles/validés dans le dépôt.
Ce registre ne leur attribue donc ni contrôle existant ni gap supposé. Ajouter
une section uniquement après validation de leur CDC et examen de leur
implémentation.

## Références

- [CDC-01 — Identité et accès](./cdc/CDC-01-identite-acces.md)
- [CDC-02 — Cycle de vie client](./cdc/CDC-02-cycle-de-vie-client.md)
- [ADR-001 — Monorepo et microservices](./architecture/ADR-001-monorepo-microservices.md)
- [ADR-004 — Stockage des documents client](./architecture/ADR-004-stockage-documents-client.md)
