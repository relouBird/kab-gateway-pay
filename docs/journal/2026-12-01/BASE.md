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

## Diagnostic du run GitHub Actions `46587564872`

- **Statut :** correction locale appliquée ; une nouvelle exécution GitHub Actions reste nécessaire.
- Le log montre que les builds auth et customer réussissent, puis que le job s'arrête pendant l'empaquetage. La ligne `tar` est imprimée avec le script de l'étape, mais aucune sortie ne prouve que cette commande a été exécutée. Des vérifications `test -f`, silencieuses et exécutées avant `tar` sous `set -e`, peuvent interrompre l'étape.
- Le dépôt ignore `dist/` et `pnpm deploy` peut ne pas inclure ces sorties générées dans le paquet. Le workflow recopie maintenant explicitement le `dist` compilé des deux services dans leurs répertoires de release avant les contrôles, avec une erreur explicite si le build n'a pas produit `dist/main.js`.
- **Validations après correction :** les 22 tests ciblés de packaging/configuration passent ; les scripts shell concernés passent `bash -n` ; `git diff --check` passe. Le workflow distant et le déploiement n'ont pas été relancés.

## Complément après le run `46590644727`

- Le nouveau log identifie l'échec exact : la vérification du build source échoue sur `services/customer-service/dist/main.js`, avant la copie vers le paquet et avant `tar`. La précédente hypothèse d'un `dist` omis uniquement par `pnpm deploy` n'expliquait donc pas cet échec.
- La comparaison avec `auth-service` a révélé que `customer-service/tsconfig.build.json` n'avait ni `rootDir: ./src` ni `include: ["src"]`. La sortie attendue par `start:prod` et le workflow n'était donc pas définie comme pour le service auth.
- Le tsconfig customer est maintenant aligné sur auth. Vérification avec TypeScript en sortie temporaire : émission effective de `dist/main.js`; typecheck ciblé et 8 tests du release-manager réussis. Les changements ne sont pas déployés et le workflow doit être relancé.

## Prisma manuel sur PlanetHoster

- **Statut :** documentation corrigée ; aucune commande de migration distante exécutée.
- **Diagnostic :** `prisma.config.ts` importe `src/config/environment.ts`, qui importe `@kgpay/runtime`. La commande utilisateur chargeait la config depuis `repository/services/auth-service`, un clone source sans `node_modules`; `KG_PAY_ENV_FILE` fournit le chemin du fichier d'environnement, mais ne rend pas les dépendances Node résolubles.
- **Correction :** les procédures utilisent maintenant le runtime empaqueté de la release (`local-builds/<release>/services/auth-service`) ou le runtime promu sous l'APP_ROOT, puis y lancent `npx prisma`. Les dépendances `@kgpay/runtime` sont présentes à cet emplacement. Le clone source sert à vérifier le commit, pas à exécuter Prisma Config.
- **Fichiers :** `README.md`, `services/auth-service/README.md`, `docs/deployment/planethoster-manual-migrations.md`, `docs/deployment/PLANETHOSTER-MIGRATION-TEST.md`, `docs/architecture/ADR-001-monorepo-microservices.md`, `docs/architecture/ADR-002-applications-frontend-et-routage-mutualise.md`, `deploy-tools/release-manager.cjs` et son test.
- **Validations :** inspection du loader/config et du packaging runtime ; recherche des anciennes commandes Prisma depuis le clone source ; `node --test deploy-tools/release-manager.test.cjs` — 8 tests réussis, dont le rejet d'une release sans runtime partagé ; `git diff --check` — réussi. Aucune commande Prisma distante n'a été exécutée.
- **Suite :** relancer `migrate status` depuis le runtime de test, vérifier la cible et l'état des migrations, puis appliquer `migrate deploy` seulement après confirmation de sauvegarde et de base.

## Pièce jointe CID pour les e-mails

- **Date :** 2026-12-01
- **Statut :** terminé localement ; envoi réel sur Gmail non vérifié.
- **Objectif :** permettre au transport SMTP partagé d'envoyer un logo raster intégré aux e-mails, sans dépendre du rendu SVG du client mail.
- **Changements :** `MailMessage` accepte désormais des pièces jointes CID inline. Le build Nest copie l'asset PNG du service auth et le gestionnaire de release vérifie sa présence avant promotion.
- **Fichiers concernés :** [mailer.ts](../../../packages/runtime/src/mailer.ts), [index.ts](../../../packages/runtime/src/index.ts), [nest-cli.json](../../../services/auth-service/nest-cli.json), [release-manager.cjs](../../../deploy-tools/release-manager.cjs) et son test.
- **Validations :** `pnpm --filter @kgpay/runtime build` — réussi ; `pnpm --filter auth-service exec nest build` — réussi, avec présence vérifiée de `dist/main.js` et du PNG ; `node --test deploy-tools/release-manager.test.cjs` — 8 tests réussis ; `git diff --check` — réussi après ajout du journal.
- **Points ouverts et suite :** envoyer un OTP et une invitation de test vers Gmail afin de confirmer le rendu CID dans la boîte réelle.
