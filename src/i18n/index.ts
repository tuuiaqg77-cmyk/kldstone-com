import i18n from "i18next";
import { initReactI18next } from "react-i18next";

// English static imports
import enCommon from "./locales/en/common.json";
import enHome from "./locales/en/home.json";
import enAbout from "./locales/en/about.json";
import enCollections from "./locales/en/collections.json";
import enContact from "./locales/en/contact.json";
import enCraftsmanship from "./locales/en/craftsmanship.json";
import enQuality from "./locales/en/quality.json";
import enSpaces from "./locales/en/spaces.json";
import enFaq from "./locales/en/faq.json";
import enCustom from "./locales/en/custom.json";

import ru_common from "./locales/ru/common.json";
import ru_home from "./locales/ru/home.json";
import ru_about from "./locales/ru/about.json";
import ru_collections from "./locales/ru/collections.json";
import ru_contact from "./locales/ru/contact.json";
import ru_craftsmanship from "./locales/ru/craftsmanship.json";
import ru_quality from "./locales/ru/quality.json";
import ru_spaces from "./locales/ru/spaces.json";
import ru_faq from "./locales/ru/faq.json";
import ru_custom from "./locales/ru/custom.json";
import es_common from "./locales/es/common.json";
import es_home from "./locales/es/home.json";
import es_about from "./locales/es/about.json";
import es_collections from "./locales/es/collections.json";
import es_contact from "./locales/es/contact.json";
import es_craftsmanship from "./locales/es/craftsmanship.json";
import es_quality from "./locales/es/quality.json";
import es_spaces from "./locales/es/spaces.json";
import es_faq from "./locales/es/faq.json";
import es_custom from "./locales/es/custom.json";
import ar_common from "./locales/ar/common.json";
import ar_home from "./locales/ar/home.json";
import ar_about from "./locales/ar/about.json";
import ar_collections from "./locales/ar/collections.json";
import ar_contact from "./locales/ar/contact.json";
import ar_craftsmanship from "./locales/ar/craftsmanship.json";
import ar_quality from "./locales/ar/quality.json";
import ar_spaces from "./locales/ar/spaces.json";
import ar_faq from "./locales/ar/faq.json";
import ar_custom from "./locales/ar/custom.json";
const resources = {
  en: { common: enCommon, home: enHome, about: enAbout, collections: enCollections, contact: enContact, craftsmanship: enCraftsmanship, quality: enQuality, spaces: enSpaces, faq: enFaq, custom: enCustom },
  ru: { common: ru_common, home: ru_home, about: ru_about, collections: ru_collections, contact: ru_contact, craftsmanship: ru_craftsmanship, quality: ru_quality, spaces: ru_spaces, faq: ru_faq, custom: ru_custom },
  es: { common: es_common, home: es_home, about: es_about, collections: es_collections, contact: es_contact, craftsmanship: es_craftsmanship, quality: es_quality, spaces: es_spaces, faq: es_faq, custom: es_custom },
  ar: { common: ar_common, home: ar_home, about: ar_about, collections: ar_collections, contact: ar_contact, craftsmanship: ar_craftsmanship, quality: ar_quality, spaces: ar_spaces, faq: ar_faq, custom: ar_custom },
};
const initialLang = window.location.pathname.match(/^\/(ru|es|ar)(?:\/|$)/)?.[1] || "en";
i18n.use(initReactI18next).init({
  resources, lng: initialLang, fallbackLng: "en", defaultNS: "common",
  interpolation: { escapeValue: false }, initAsync: false,
});
document.documentElement.lang = initialLang;
document.documentElement.dir = initialLang === "ar" ? "rtl" : "ltr";

// Supported languages
export const SUPPORTED_LANGS = ["en", "ru", "ar", "es"] as const;
export type SupportedLang = (typeof SUPPORTED_LANGS)[number];

export function isSupportedLang(s: string): s is SupportedLang {
  return SUPPORTED_LANGS.includes(s as SupportedLang);
}

const rtlLangs = new Set(["ar"]);

i18n.on("languageChanged", (lng) => {
  document.documentElement.lang = lng || "en";
  document.documentElement.dir = rtlLangs.has(lng || "") ? "rtl" : "ltr";
});

export default i18n;
