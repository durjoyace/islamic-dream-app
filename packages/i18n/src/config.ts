import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import enCommon from "./locales/en/common.json";
import enAuth from "./locales/en/auth.json";
import enDictionary from "./locales/en/dictionary.json";
import enDreams from "./locales/en/dreams.json";

import arCommon from "./locales/ar/common.json";
import arAuth from "./locales/ar/auth.json";
import arDictionary from "./locales/ar/dictionary.json";
import arDreams from "./locales/ar/dreams.json";

import urCommon from "./locales/ur/common.json";
import urAuth from "./locales/ur/auth.json";
import urDictionary from "./locales/ur/dictionary.json";
import urDreams from "./locales/ur/dreams.json";

export const defaultNS = "common";
export const resources = {
  en: {
    common: enCommon,
    auth: enAuth,
    dictionary: enDictionary,
    dreams: enDreams,
  },
  ar: {
    common: arCommon,
    auth: arAuth,
    dictionary: arDictionary,
    dreams: arDreams,
  },
  ur: {
    common: urCommon,
    auth: urAuth,
    dictionary: urDictionary,
    dreams: urDreams,
  },
} as const;

export const supportedLanguages = ["en", "ar", "ur"] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];

export const languageConfig: Record<
  SupportedLanguage,
  { name: string; nativeName: string; dir: "ltr" | "rtl" }
> = {
  en: { name: "English", nativeName: "English", dir: "ltr" },
  ar: { name: "Arabic", nativeName: "العربية", dir: "rtl" },
  ur: { name: "Urdu", nativeName: "اردو", dir: "rtl" },
};

export function initI18n(defaultLanguage: SupportedLanguage = "en") {
  i18n.use(initReactI18next).init({
    resources,
    lng: defaultLanguage,
    fallbackLng: "en",
    defaultNS,
    interpolation: {
      escapeValue: false,
    },
  });

  return i18n;
}

export { i18n };
