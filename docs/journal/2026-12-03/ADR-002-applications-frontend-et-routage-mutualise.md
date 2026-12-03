# Journal — ADR-002 : configuration frontend

**Statut : terminé.**

Objectif : signaler dans `docs/architecture/ADR-002-applications-frontend-et-routage-mutualise.md`
que les noms de variables des sections historiques 11 et 12 ont été remplacés
par `GLOBAL__VITE_*`, conformément à ADR-001 §5.

Validation : `node --test scripts/generate-env.test.cjs` — 9 tests réussis.
Suite : migrer les profils selon le guide de configuration ; aucune modification
du statut global de l'ADR ni déploiement effectué.
