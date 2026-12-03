# Journal — ADR-001 : environnement frontend partagé

**Statut : terminé.**

## Objectif et changements

Sur demande du porteur, définir une seule fois les variables publiques frontend
et filtrer les valeurs selon le schéma de chaque portail (ADR-001 D6 et §5).
Les valeurs sont communes à chaque profil ; le backend reste l'autorité pour
les paramètres d'authentification.

- `apps/customer-portal/env.schema.json`, `apps/staff-portal/env.schema.json` :
  utilisation de `sharedKeys`, sans ajout de l'URL partenaire au portail client.
- `.env.example`, `README.md`, `docs/README.md`,
  `docs/CONFIGURATION-ENVIRONNEMENT.md` et
  `docs/architecture/ADR-001-monorepo-microservices.md` : noms communs et
  procédure de migration.
- `scripts/generate-env.test.cjs` : tests des schémas réels et du profil exemple.

## Validations

- `node --test scripts/generate-env.test.cjs` : 9 tests réussis.
- `pnpm --filter customer-portal run test` : 34 tests réussis.
- `pnpm --filter staff-portal run test` : 33 tests réussis.
- Profils privés et déploiement : non vérifiés ni modifiés.

## Points ouverts et suite

Migrer les anciens noms suffixés dans chaque profil local et dans les secrets
`KG_PAY_APP_ENV` des environnements `test` et `production` avant utilisation ;
arbitrer toute divergence préexistante entre valeurs des portails. Aucun commit.
