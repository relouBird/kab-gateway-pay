import { initI18n } from "@kgpay/common";
import { uiResources } from "@kgpay/ui";
import { en } from "./locales/en";
import { fr } from "./locales/fr";

const i18n = initI18n({
  fr: { translation: fr, ...uiResources.fr },
  en: { translation: en, ...uiResources.en },
});

export default i18n;
