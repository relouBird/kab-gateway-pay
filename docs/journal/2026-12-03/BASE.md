# Journal — Déploiement PlanetHoster de `partner-service`

- **Date :** 2026-12-03
- **Statut :** terminé côté automatisation et documentation; aucun déploiement
  réel exécuté.
- **Objectif :** intégrer le runtime backend de `partner-service` au processus
  PlanetHoster existant, comme `auth-service` et `customer-service`.

## Changements

- Ajout du build/paquet runtime de `partner-service`, du transfert et de
  l'installation privée de son environnement filtré, puis du redémarrage de
  son application CloudLinux lors des déploiements normaux.
- Ajout des vérifications du runtime, de Prisma, des migrations et de
  `sharp`; le test de compatibilité PlanetHoster vérifie aussi `sharp` sous
  GLIBC 2.28.
- Ajout de contrôles exigeant un chemin média absolu et distinct des releases
  dans le profil applicatif.
- Mise à jour des instructions de secrets de déploiement, de migration
  manuelle et d'initialisation des applications.

## Fichiers concernés

- `.github/workflows/deploy-planet-host.yml`
- `deploy-tools/upload-release.sh`
- `deploy-tools/deploy-release.sh`
- `deploy-tools/planet-host-deploy.sh`
- `deploy-tools/release-manager.cjs`
- `deploy-tools/release-manager.test.cjs`
- `deploy-tools/build-argon2-for-planethoster.sh`
- `README.md`
- `docs/README.md`
- `docs/CONFIGURATION-ENVIRONNEMENT.md`
- `docs/deployment/planethoster-manual-migrations.md`
- `docs/deployment/PLANETHOSTER-MIGRATION-TEST.md`

## Portée et configuration attendue

- Les environnements GitHub `test` et `production` doivent chacun recevoir les
  secrets `SERVER_PARTNER_SERVICE_NODE_ENV_ACTIVATE` et
  `SERVER_PARTNER_SERVICE_APP_ROOT`, avec des chemins CloudLinux propres à
  l'environnement.
- Le `KG_PAY_APP_ENV` de chaque environnement doit inclure les variables
  requises par `services/partner-service/env.schema.json`, notamment la base
  dédiée et le chemin média persistant absolu.
- Les fichiers d'environnement restent hors de l'archive et sont installés
  sous l'APP_ROOT privé. Les migrations restent manuelles; le workflow
  `initialize` ne démarre pas les services.
- La persistance réelle du volume média, le DNS/TLS et le routage public de
  `/media/{uuid}` restent à vérifier sur PlanetHoster. G1 et RECETTE-03 ne sont
  pas déclarées franchies.

## Validations

- `node --test scripts/generate-env.test.cjs scripts/bump-version.test.cjs deploy-tools/release-manager.test.cjs deploy-tools/publish-portals.test.cjs`
  — réussi, 25 tests.
- `bash -n` via `C:\Program Files\Git\bin\bash.exe` sur les quatre scripts de
  déploiement modifiés — réussi.
- Prettier `--check` sur les workflows, scripts, README développeur et guides
  de migration modifiés — réussi.
- `git diff --check` et `git diff --cached --check` — réussis.
- Build complet d'artefact, test natif AlmaLinux 8.10/GLIBC 2.28,
  déploiement, migrations et démarrage sur PlanetHoster — non exécutés; ils
  nécessitent les profils GitHub et l'environnement serveur ciblés.

## Suite attendue

Créer les deux applications CloudLinux dédiées et configurer leurs secrets
dans les environnements GitHub correspondants; vérifier le volume média et
l'origine publique avant d'exécuter une première release. Appliquer ensuite la
migration manuellement sur la base dédiée avant le démarrage initial.
