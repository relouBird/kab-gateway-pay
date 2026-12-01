# CDC-01 — Logo compatible avec les clients e-mail

- **Date :** 2026-12-01
- **Statut :** implémentation et validations locales terminées ; rendu Gmail réel non vérifié.
- **Objectif :** remplacer le SVG inline que Gmail n'affichait pas de manière fiable par une image PNG intégrée au message.

## Changements

- Les e-mails OTP et invitation référencent maintenant une image `cid:` et joignent le PNG KG Pay existant comme pièce jointe MIME inline.
- Le PNG fourni dans `apps/assets/` est repris sans modification ; aucune nouvelle identité graphique n'est créée ni approuvée par ce changement technique.
- Le transport partagé prend en charge les pièces jointes CID ; Nest copie l'image dans `dist` et le gestionnaire de release refuse un paquet auth sans cet asset.

## Fichiers concernés

- [email-templates.ts](../../../services/auth-service/src/email-otp/email-templates.ts), [email-template-logo.ts](../../../services/auth-service/src/email-otp/email-template-logo.ts)
- [email-otp.service.spec.ts](../../../services/auth-service/src/email-otp/email-otp.service.spec.ts), [invitation-email.service.spec.ts](../../../services/auth-service/src/email-otp/invitation-email.service.spec.ts), [mailer.ts](../../../packages/runtime/src/mailer.ts) et [nest-cli.json](../../../services/auth-service/nest-cli.json).

## Validation

- `pnpm --filter @kgpay/runtime build` — réussi.
- `pnpm --filter auth-service exec node --experimental-vm-modules ./node_modules/jest/bin/jest.js --runInBand src/email-otp/email-otp.service.spec.ts src/email-otp/invitation-email.service.spec.ts` — 2 suites, 5 tests réussis.
- `pnpm --filter auth-service exec tsc --noEmit` — réussi.
- `pnpm --filter auth-service exec nest build` — réussi ; `dist/main.js` présents.
- `node --test deploy-tools/release-manager.test.cjs` — 8 tests réussis.

## Points ouverts et suite

- Envoyer un OTP puis une invitation à une boîte Gmail de test et confirmer le rendu final. Le test Maildev ou le build local ne valide pas à lui seul le comportement du client Gmail.
- Le choix technique ne clôt pas le point ouvert CDC-01 sur la conception visuelle globale des e-mails.

---

# CDC-01 — Logo e-mail sans pièce jointe et génération Prisma au bootstrap

- **Date :** 2026-12-01
- **Statut :** correction locale terminée ; rendu Gmail réel non vérifié.
- **Objectif :** éviter que le logo ressemble à une pièce jointe dans les e-mails OTP/invitation et corriger le bootstrap après une réinitialisation de base.

## Changements

- Retirer l'image CID de la liste des pièces jointes. Le HTML référence maintenant le PNG public du portail client avec `EMAIL_LOGO_URL`; sans URL configurée, le gabarit affiche simplement « KG Pay ».
- Publier sans modification le PNG `kgpay-logotype-clair.png` déjà présent dans `apps/assets/` sous `apps/customer-portal/public/brand/`.
- En développement, utiliser l'URL locale du portail client. En production, une URL publique HTTPS est nécessaire ; le client e-mail charge l'image à distance, qui n'est pas envoyée avec le code OTP.
- Faire exécuter le build complet avant `auth:bootstrap`, puis lancer le JavaScript compilé. Cela génère le client Prisma et évite que l'exécution directe de TypeScript échoue sur les imports `.js` du client généré.

## Chemins concernés

- `.env.example`, `services/auth-service/env.schema.json`, `services/auth-service/package.json`
- `services/auth-service/src/email-otp/`, `services/auth-service/src/email-otp/email-otp.service.spec.ts`, `services/auth-service/src/email-otp/invitation-email.service.spec.ts`
- `services/auth-service/nest-cli.json`, `services/auth-service/src/assets/email-template-logo.png` (suppression de l'ancienne copie jointe)
- `apps/customer-portal/public/brand/kgpay-logotype-clair.png`
- `deploy-tools/release-manager.cjs`, `deploy-tools/release-manager.test.cjs` (retrait du PNG auth des artefacts runtime obligatoires)
- `services/auth-service/README.md`, `docs/CONFIGURATION-ENVIRONNEMENT.md`

## Exigences concernées

- CDC-01 IAM-F-20 (bootstrap CLI), IAM-F-27 (langue des communications) et §8/point ouvert 16 (courriels d'identité).

## Validation

- `pnpm db:auth-service:generate` — réussi ; le client Prisma 7.8.0 a été généré sans migration ni modification de données.
- `pnpm build:auth-service` — réussi après le changement de cible CLI ; l'import compilé d'`AuthService` avec Prisma généré a aussi réussi.
- Tests email ciblés — 2 suites, 5 tests passés.
- `pnpm --filter auth-service typecheck` — réussi.
- `pnpm --filter auth-service lint` — réussi.
- `pnpm build:auth-service` — réussi.
- `pnpm build:customer-portal` — réussi ; le PNG est présent au chemin public attendu dans le build.
- Prettier ciblé et `git diff --check` — réussis.
- `pnpm auth:bootstrap` non exécutée jusqu'au parcours interactif : les tentatives de saisie dans le terminal VS Code ont été interrompues par une utilisation active de l'application. Aucun administrateur n'a été créé par cette tâche ; ne pas saisir de mot de passe/OTP sans l'opérateur.
- Envoi SMTP/Gmail réel non exécuté ; la disponibilité de l'URL publique de logo dépend de la configuration de l'environnement.

## Points ouverts et suite

- Renseigner `EMAIL_LOGO_URL__AUTH_SERVICE` avec l'URL HTTPS publique effectivement déployée dans chaque environnement ; ne pas utiliser l'URL localhost dans un mail envoyé depuis le serveur de test/production.
- Vérifier le chargement du logo dans Gmail et confirmer que l'e-mail OTP n'affiche plus de pièce jointe.
- Après `migrate reset`, relancer `pnpm auth:bootstrap`; le script génère désormais le client Prisma avant de charger le CLI.
