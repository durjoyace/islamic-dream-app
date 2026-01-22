import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { I18nextProvider, useTranslation } from "react-i18next";
import { initI18n, languageConfig, type SupportedLanguage } from "./config";

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  direction: "ltr" | "rtl";
  isRTL: boolean;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined
);

interface I18nProviderProps {
  children: React.ReactNode;
  defaultLanguage?: SupportedLanguage;
  onLanguageChange?: (lang: SupportedLanguage) => void;
}

export function I18nProvider({
  children,
  defaultLanguage = "en",
  onLanguageChange,
}: I18nProviderProps) {
  const [i18nInstance] = useState(() => initI18n(defaultLanguage));
  const [language, setLanguageState] = useState<SupportedLanguage>(defaultLanguage);

  const setLanguage = useCallback(
    (lang: SupportedLanguage) => {
      i18nInstance.changeLanguage(lang);
      setLanguageState(lang);

      // Update document direction for RTL support
      if (typeof document !== "undefined") {
        document.documentElement.dir = languageConfig[lang].dir;
        document.documentElement.lang = lang;
      }

      onLanguageChange?.(lang);
    },
    [i18nInstance, onLanguageChange]
  );

  useEffect(() => {
    // Set initial direction
    if (typeof document !== "undefined") {
      document.documentElement.dir = languageConfig[language].dir;
      document.documentElement.lang = language;
    }
  }, [language]);

  const value: LanguageContextValue = {
    language,
    setLanguage,
    direction: languageConfig[language].dir,
    isRTL: languageConfig[language].dir === "rtl",
  };

  return (
    <I18nextProvider i18n={i18nInstance}>
      <LanguageContext.Provider value={value}>
        {children}
      </LanguageContext.Provider>
    </I18nextProvider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within an I18nProvider");
  }
  return context;
}

// Re-export useTranslation for convenience
export { useTranslation };
