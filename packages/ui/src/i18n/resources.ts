/** Textes des composants partagés, enregistrés par chaque portail dans l'espace de noms `ui`. */
export const uiResources = {
  fr: {
    ui: {
      confirmationEyebrow: "Confirmation",
      common: {
        loading: "Chargement…",
        cancel: "Annuler",
        retry: "Réessayer",
        language: "Langue",
        showPassword: "Afficher le mot de passe",
        hidePassword: "Masquer le mot de passe",
        reference: "Référence :",
        theme: {
          label: "Thème",
          dark: "A · Sombre — Fleur de fils",
          light: "B · Clair — Clair doux",
          darkMode: "Sombre",
          lightMode: "Clair",
        },
      },
      otp: { digitPosition: "{{label}} — chiffre {{current}} sur {{total}}" },
      connection: {
        "not-found": {
          eyebrow: "Erreur 404",
          title: "Cette page est introuvable.",
          message:
            "Cette adresse n’existe plus ou a été déplacée. Revenez à votre espace KG Pay.",
          action: "Retour à la connexion",
        },
        error: {
          eyebrow: "Erreur inattendue",
          title: "Une erreur est survenue.",
          message:
            "Un problème est survenu dans l’application. Rechargez la page ou revenez à l’accueil ; si le problème persiste, contactez le support.",
          reload: "Recharger la page",
          home: "Retour à l’accueil",
        },
        offline: {
          eyebrow: "Hors connexion",
          title: "Plus de réseau pour le moment.",
          message:
            "Votre appareil n’est plus connecté à Internet. Rétablissez le réseau pour continuer.",
        },
        restored: {
          eyebrow: "Connexion rétablie",
          title: "De retour. Tout est en place.",
          message:
            "La connexion est rétablie. Rechargez la page pour continuer ; aucune requête n’est relancée automatiquement.",
          action: "Recharger la page",
        },
        waiting: "En attente du réseau…",
      },
    },
  },
  en: {
    ui: {
      confirmationEyebrow: "Confirmation",
      common: {
        loading: "Loading…",
        cancel: "Cancel",
        retry: "Try again",
        language: "Language",
        showPassword: "Show password",
        hidePassword: "Hide password",
        reference: "Reference:",
        theme: {
          label: "Theme",
          dark: "A · Dark — Thread bloom",
          light: "B · Light — Soft light",
          darkMode: "Dark",
          lightMode: "Light",
        },
      },
      otp: { digitPosition: "{{label}} — digit {{current}} of {{total}}" },
      connection: {
        "not-found": {
          eyebrow: "Error 404",
          title: "This page cannot be found.",
          message:
            "This address no longer exists or has moved. Return to your KG Pay space.",
          action: "Back to sign in",
        },
        error: {
          eyebrow: "Unexpected error",
          title: "Something went wrong.",
          message:
            "A problem occurred in the application. Reload the page or go back home; if it persists, contact support.",
          reload: "Reload the page",
          home: "Back to home",
        },
        offline: {
          eyebrow: "Offline",
          title: "No network for now.",
          message:
            "Your device is no longer connected to the internet. Reconnect to continue.",
        },
        restored: {
          eyebrow: "Connection restored",
          title: "You’re back. Everything is in place.",
          message:
            "Your connection is back. Reload the page to continue; no request is replayed automatically.",
          action: "Reload the page",
        },
        waiting: "Waiting for a network…",
      },
    },
  },
};
