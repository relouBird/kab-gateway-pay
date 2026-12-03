import { initI18n } from "@kgpay/common";
import { uiResources } from "@kgpay/ui";
import { catalogEn } from "./locales/catalog.en";
import { catalogFr } from "./locales/catalog.fr";
import { en } from "./locales/en";
import { fr } from "./locales/fr";

const i18n = initI18n({
  fr: { translation: fr, catalog: catalogFr, ...uiResources.fr },
  en: { translation: en, catalog: catalogEn, ...uiResources.en },
});

export default i18n;
