# BASE — Déploiement PlanetHoster de `customer-service`

- **Date :** 2026-12-01
- **Statut :** terminé pour les scripts et la documentation ; déploiement réel non exécuté.
- **Objectif :** déployer `customer-service` sur PlanetHoster dans les environnements `test` et `production`, sur le même flux que `auth-service`, tout en gardant les uploads désactivés.

## Changements

- Le workflow génère et transfère le fichier d'environnement privé de `customer-service` dans les deux environnements, empaquette son runtime et ses migrations, puis effectue son redémarrage CloudLinux avec son propre APP_ROOT et environnement Node.
- Les scripts runner et serveur valident les chemins distincts, transfèrent le profil séparément et installent le runtime hors de l'archive web.
- Le build exige `NODE_ENV=production` et `CUSTOMER_SYNTHETIC_DOCUMENT_UPLOADS_ENABLED=false`. Le gestionnaire de release exige les artefacts compilés, les dépendances et les migrations customer pour `main` comme `test`.
- La documentation décrit les secrets requis dans chaque GitHub Environment, les URLs API/relais par profil, le rôle DNS/TLS du domaine et les migrations manuelles distinctes pour les deux bases.
- Aucun secret, workflow distant ou migration de base n'a été exécuté.

## Fichiers concernés

- [deploy-planet-host.yml](../../../.github/workflows/deploy-planet-host.yml)
- [upload-release.sh](../../../deploy-tools/upload-release.sh), [deploy-release.sh](../../../deploy-tools/deploy-release.sh), [planet-host-deploy.sh](../../../deploy-tools/planet-host-deploy.sh)
- [release-manager.cjs](../../../deploy-tools/release-manager.cjs), [release-manager.test.cjs](../../../deploy-tools/release-manager.test.cjs)
- [README.md](../../../README.md), [CONFIGURATION-ENVIRONNEMENT.md](../../CONFIGURATION-ENVIRONNEMENT.md)
- [planethoster-manual-migrations.md](../../deployment/planethoster-manual-migrations.md), [PLANETHOSTER-MIGRATION-TEST.md](../../deployment/PLANETHOSTER-MIGRATION-TEST.md)

## Validations exécutées

- `node --test scripts/generate-env.test.cjs scripts/bump-version.test.cjs deploy-tools/release-manager.test.cjs deploy-tools/publish-portals.test.cjs` — 22 tests réussis, notamment releases `main` et `test` contenant customer-service.
- `bash -n` sur les scripts upload, deploy, remote deploy et build Argon2 via Git Bash — réussi.
- `git diff --check` — réussi.
- Inspection ciblée de `pnpm --filter customer-service deploy --prod --legacy` dans un répertoire temporaire : `prisma.config.ts`, le schéma, `src/config/environment.ts`, `@kgpay/runtime` et `@prisma/client` sont présents. Vérification du runtime compilé non concluante car `dist/main.js` n'était pas généré dans ce worktree ; le répertoire temporaire a été supprimé.

## Points ouverts et suite

- Le build complet et le déploiement SSH n'ont pas été exécutés : ils nécessitent les profils `KG_PAY_APP_ENV` autorisés et les secrets des GitHub Environments `test` et `production`.
- Configurer `SERVER_CUSTOMER_SERVICE_APP_ROOT` et `SERVER_CUSTOMER_SERVICE_NODE_ENV_ACTIVATE` dans chacun des deux environnements avec leurs chemins CloudLinux respectifs.
- Associer `kgcustomers.alfyns-group.com` à l'application correspondante. Si test et production doivent être accessibles simultanément, fournir une origine distincte pour test et régler chaque `KG_PAY_APP_ENV` sur l'URL de son application.
- Appliquer manuellement les migrations sur les deux bases dédiées après vérification de leur cible et d'une sauvegarde restaurable.
