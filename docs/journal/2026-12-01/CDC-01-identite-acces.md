# CDC-01 — Logo compatible avec les clients e-mail

- **Date :** 2026-12-01
- **Statut :** implémentation et validations locales terminées ; rendu Gmail réel non vérifié.
- **Objectif :** remplacer le SVG inline que Gmail n'affichait pas de manière fiable par une image PNG intégrée au message.

## Changements

- Les e-mails OTP et invitation référencent maintenant une image `cid:` et joignent le PNG KG Pay existant comme pièce jointe MIME inline.
- Le PNG fourni dans `apps/assets/` est repris sans modification ; aucune nouvelle identité graphique n'est créée ni approuvée par ce changement technique.
- Le transport partagé prend en charge les pièces jointes CID ; Nest copie l'image dans `dist` et le gestionnaire de release refuse un paquet auth sans cet asset.

## Fichiers concernés

- [email-templates.ts](../../../services/auth-service/src/email-otp/email-templates.ts), [email-template-logo.ts](../../../services/auth-service/src/email-otp/email-template-logo.ts) et [email-template-logo.png](../../../services/auth-service/src/email-otp/email-template-logo.png).
- [email-otp.service.spec.ts](../../../services/auth-service/src/email-otp/email-otp.service.spec.ts), [invitation-email.service.spec.ts](../../../services/auth-service/src/email-otp/invitation-email.service.spec.ts), [mailer.ts](../../../packages/runtime/src/mailer.ts) et [nest-cli.json](../../../services/auth-service/nest-cli.json).

## Validation

- `pnpm --filter @kgpay/runtime build` — réussi.
- `pnpm --filter auth-service exec node --experimental-vm-modules ./node_modules/jest/bin/jest.js --runInBand src/email-otp/email-otp.service.spec.ts src/email-otp/invitation-email.service.spec.ts` — 2 suites, 5 tests réussis.
- `pnpm --filter auth-service exec tsc --noEmit` — réussi.
- `pnpm --filter auth-service exec nest build` — réussi ; `dist/main.js` et `dist/email-otp/email-template-logo.png` présents.
- `node --test deploy-tools/release-manager.test.cjs` — 8 tests réussis.

## Points ouverts et suite

- Envoyer un OTP puis une invitation à une boîte Gmail de test et confirmer le rendu final. Le test Maildev ou le build local ne valide pas à lui seul le comportement du client Gmail.
- Le choix technique ne clôt pas le point ouvert CDC-01 sur la conception visuelle globale des e-mails.
