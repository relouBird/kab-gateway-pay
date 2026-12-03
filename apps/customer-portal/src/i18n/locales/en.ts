import type { Translation } from "./fr";

export const en: Translation = {
  common: {
    loading: "Loading…",
    sending: "Sending…",
    verifying: "Verifying…",
    cancel: "Cancel",
    retry: "Try again",
    language: "Language",
    skipToContent: "Skip to content",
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
  brand: { tagline: "Many sources. One access." },
  connected: {
    greeting: "Welcome",
    customerLabel: "Customer space",
    accountDescription: "Secure access",
  },
  fields: {
    email: "Email address",
    phone: "Phone",
    password: "Password",
    newPassword: "New password",
    currentPassword: "Current password",
    newEmail: "New email address",
  },
  validation: {
    email: {
      required: "Enter your email address.",
      invalid: "Enter a valid email address.",
    },
    phone: {
      required: "Enter your phone number.",
      invalid: "Enter a valid number (3 to 32 characters, digits and +).",
    },
    otp: {
      required: "Enter the code you received by email.",
      invalid: "The code must contain exactly 6 digits.",
    },
    password: {
      required: "Enter a password.",
      tooShort: "The password must be at least {{min}} characters long.",
      tooLong: "The password is too long.",
      same: "The new password must be different from the current one.",
    },
  },
  errors: {
    network:
      "The server cannot be reached. Check your connection and try again.",
    validation: "Some information is invalid. Check the form.",
    badRequest:
      "The request could not be processed. Check the information you entered.",
    invalidCredentials: "Incorrect email address or password.",
    currentPasswordIncorrect: "The current password is incorrect.",
    codeInvalid:
      "The code is invalid or has expired. Check it or request a new one.",
    resetFailed:
      "The code is invalid or has expired, or the password is not accepted.",
    sessionExpired: "Your session has expired. Sign in again.",
    forbidden: "This action is not allowed or requires a new confirmation.",
    sessionLimit:
      "The maximum number of simultaneous sessions has been reached. Sign out from another device and try again.",
    emailUnavailable: "This email address cannot be used.",
    conflict:
      "This action conflicts with the state of your account. Refresh the page and try again.",
    tooManyRequests:
      "Too many attempts. Please wait a moment before trying again.",
    emailNotSent: "The code could not be sent by email. Try again in a moment.",
    server: "Something went wrong on our side. Please try again later.",
  },
  otp: {
    code: "Verification code",
    codeHint: "Enter the 6 digits sent by email, or paste the code.",
    digitPosition: "{{label}} — digit {{current}} of {{total}}",
    resend: "Resend the code",
    resendIn_one: "Resend the code ({{count}} second)",
    resendIn_other: "Resend the code ({{count}} seconds)",
    resent: "A new code has just been sent.",
  },
  register: {
    title: "Create your access",
    subtitle:
      "Create your KG Pay identity. A verification code will be sent to your email.",
    phoneHint: "Unverified contact: it is not used to recover your account.",
    passwordHint: "At least {{min}} characters.",
    submit: "Create my access",
    haveAccount: "Already have access?",
    login: "Sign in",
  },
  verifyContact: {
    title: "Confirm your email",
    subtitle:
      "If {{email}} can be used, a code has just been sent to it. Enter it to confirm your email.",
    submit: "Confirm my email",
    back: "Edit my information",
  },
  login: {
    title: "Sign in",
    subtitle:
      "Enter your email and password. A code will then be sent to you by email.",
    submit: "Continue",
    forgot: "Forgot your password?",
    noAccount: "No access yet?",
    register: "Create an access",
  },
  mfa: {
    title: "Sign-in code",
    subtitle: "A code was sent to {{email}}. Enter it to open your session.",
    submit: "Open my session",
    back: "Back to sign in",
  },
  forgot: {
    title: "Forgot your password",
    subtitle:
      "Enter the email of your account. If the address can be used, a recovery code will be sent to you.",
    submit: "Receive a code",
    back: "Back to sign in",
    lostEmail:
      "No longer have access to your email? Contact KG Pay support: a code sent to a phone cannot be used to recover your account.",
  },
  reset: {
    title: "New password",
    subtitle:
      "Enter the code received at {{email}}, then choose a new password.",
    submit: "Save the password",
    back: "Request a new code",
  },
  flash: {
    registered: "Your email is confirmed. You can now sign in.",
    passwordReset: "Password updated. Sign in with your new password.",
    passwordChanged:
      "Password changed. For your security, all your sessions were closed: sign in again.",
  },
  nav: {
    label: "Main navigation",
    home: "Home",
    file: "My file",
    account: "My account",
    sessions: "Sessions",
    logout: "Sign out",
  },
  home: {
    title: "Welcome",
    subtitle: "Your KG Pay space.",
    identity: {
      title: "Your identity",
      active: "Active identity",
      description:
        "You are signed in with a KG Pay identity confirmed by email and by a code at each sign-in.",
    },
    customerFile:
      "Your file is separate from your identity. Review its status and any information to complete.",
    tiles: {
      account: {
        title: "My account",
        description: "Password, email and phone.",
      },
      sessions: {
        title: "Sessions",
        description: "Devices signed in to your account.",
      },
    },
  },
  account: {
    title: "My account",
    subtitle: "Manage the information that protects your access.",
    password: {
      title: "Password",
      description: "Choose a password you do not use anywhere else.",
      warning:
        "After this change, all your sessions are closed and you must sign in again.",
      submit: "Change the password",
    },
    email: {
      title: "Email address",
      description:
        "A code is first sent to your current email, then a second one to the new address.",
      submit: "Change the email address",
      codeSent:
        "A code has just been sent to {{email}}. Enter it to confirm the change.",
      confirm: "Confirm the new address",
      done: "Your email address has been updated.",
    },
    phone: {
      title: "Phone",
      description:
        "The phone is an unverified contact. A confirmation by a code sent to your current email is required.",
      submit: "Change the phone",
      done: "Your phone number has been updated.",
    },
  },
  stepUp: {
    title: "Confirm your identity",
    intro: "For this sensitive action, we send a code to your current email.",
    send: "Send the code",
    codeHint: "Code received at your current email.",
    confirm: "Confirm",
  },
  sessions: {
    title: "Active sessions",
    subtitle:
      "Devices signed in to your account. Close the ones you do not recognize.",
    current: "Current session",
    unknownDevice: "Unknown device",
    ip: "IP address",
    createdAt: "Opened on",
    lastActivity: "Last activity",
    expiresAt: "Expires on",
    revoke: "Close this session",
    signOutCurrent: "Close this session (sign me out)",
    confirmTitle: "Confirm closing",
    confirmRevoke: "Confirm closing",
    confirmCurrent: "Confirm sign out",
    logoutAll: {
      title: "All devices",
      description:
        "Closes all your sessions, including this one. You will need to sign in again.",
      submit: "Sign me out everywhere",
      confirm: "Confirm: close everything",
    },
  },
  notFound: {
    title: "Page not found",
    subtitle: "This page does not exist or has been moved.",
    back: "Back to home",
  },
  connection: {
    "not-found": {
      eyebrow: "Error 404",
      title: "This page cannot be found.",
      message:
        "This address no longer exists or has moved. Return to your KG Pay space.",
      action: "Back to sign in",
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
  file: {
    title: "My file",
    subtitle: "Follow the review steps for your customer file.",
    statesLabel: "Status of your identity, file, and activation",
    identity: "Identity",
    identityActive: "Identity active",
    identityUnavailable: "Identity unavailable",
    dossier: "File",
    activation: "Activation",
    activationUnavailable: "Currently unavailable",
    activationSummary:
      "{{status}} — {{active}} of {{configured}} method(s) active",
    activationStatus: {
      EN_PREPARATION: "In preparation",
      VALIDE_SANS_ACTIVATION: "File validated, no active method",
      ACTIF: "Active",
      SUSPENDU: "Suspended",
      CLOTURE: "Closed",
      REJETE: "File rejected",
    },
    navigation: "File steps",
    views: {
      overview: "Overview",
      profile: "Profile",
      documents: "Documents",
      review: "Review",
    },
    preparing: "Preparing",
    preparingTitle: "Your file is being prepared",
    preparingDescription:
      "Your registration is confirmed. File creation may take a moment; try again. This page never creates the file.",
    repairTitle: "Your file needs a check",
    repairDescription:
      "Your file cannot be displayed right now. Nothing was changed; please contact support so they can check it.",
    loadFailed: "The file could not be loaded.",
    noCatalogTitle: "Form is being prepared",
    noCatalogDescription:
      "There is no published form yet. Your file remains unchanged; try again later.",
    overviewTitle: "Progress",
    overviewDescription:
      "Your file status is separate from your identity status and any activation.",
    missingTitle: "Items to complete",
    rejectionTitle: "Decision about your file",
    reapply: "Create a new application",
    confirmReapplyTitle: "Create a new application?",
    reapplyConfirmation:
      "A new application will be created from the information in your file. Do you want to continue?",
    confirmationEyebrow: "Confirmation",
    readOnly: {
      SUSPENDU:
        "Your file is suspended. You can view its information, but cannot make changes.",
      CLOTURE: "Your file is closed and available as read-only.",
    },
    editProfile: "Complete profile",
    manageDocuments: "Manage documents",
    history: "History",
    profileTitle: "Your profile",
    profileDescription:
      "Fields and requirements come from the published form. The server validates all information.",
    saved: "Changes saved.",
    save: "Save changes",
    selectOption: "Choose an option",
    countryCodeHint: "Two-letter ISO 3166 country code",
    documentsTitle: "Your documents",
    syntheticOnly:
      "Uploads in this version are restricted to synthetic development and test files.",
    required: "Required",
    optional: "Optional",
    noDocument: "No document added",
    preview: "Preview",
    chooseFile: "Choose a file",
    removeDocument: "Remove document",
    undoDelete: "Undo removal",
    closePreview: "Close preview",
    uploading: "Uploading: {{percent}}%",
    documentUploaded: "Document received by the server.",
    reviewTitle: "Review and history",
    reviewDescription: "Review requests and changes visible in your file.",
    submitConfirmation:
      "Submitting starts a completeness check. You cannot edit the file again until an action is requested.",
    confirmSubmitTitle: "Submit your file?",
    unsavedChanges: "Save your changes before submitting your file.",
    submit: "Submit my file",
    submitted: "Your file was submitted to the server.",
    reapplied: "A new application was created.",
    noHistory: "No events yet.",
    errors: {
      conflict:
        "The file changed or no longer accepts this update. Reload it before trying again.",
      uploadUnavailable:
        "Uploads are disabled in this environment. Do not send real documents.",
      uploadRefused:
        "This file is not an accepted type or exceeds the 5 MB interface limit.",
      invalid: "Some information or documents are invalid.",
      network: "The service is temporarily unavailable. Try again.",
      generic: "An error occurred. Try again.",
    },
    status: {
      BROUILLON: "Draft",
      SOUMIS: "Submitted",
      A_VERIFIER: "Under review",
      INCOMPLET: "Needs information",
      VALIDE: "Validated, not activated",
      REJETE: "Rejected",
      SUSPENDU: "Suspended",
      CLOTURE: "Closed",
    },
    events: {
      CUSTOMER_FILE_CREATED: "File created",
      CUSTOMER_FILE_SUBMITTED: "File submitted",
      COMPLEMENT_REQUESTED: "Additional information requested",
      CUSTOMER_FILE_REAPPLIED: "New application created",
      CUSTOMER_DOCUMENT_UPLOADED: "Document added",
      CUSTOMER_DOCUMENT_REMOVED: "Document removed",
      PROFILE_UPDATED: "Profile updated",
      CUSTOMER_FILE_VALIDATED: "File validated",
      CUSTOMER_FILE_REJECTED: "File rejected",
    },
  },
};
