import React, { createContext, useContext, useState } from "react";
import { LanguageCode, TRANSLATIONS } from "@/i18n/translations";

interface I18nContextValue {
  lang: LanguageCode;
  setLang: (code: LanguageCode) => void;
  t: (key: string, fallback?: string) => string;
}

const I18nContext = createContext<I18nContextValue>({
  lang: "en",
  setLang: () => undefined,
  t: (k) => k,
});

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<LanguageCode>(() => {
    const saved = localStorage.getItem("poshanpulse_lang") as LanguageCode | null;
    return saved && saved in TRANSLATIONS ? saved : "en";
  });

  const setLang = (code: LanguageCode) => {
    setLangState(code);
    localStorage.setItem("poshanpulse_lang", code);
  };

  const t = (key: string, fallback?: string) => {
    return TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.en[key] ?? fallback ?? key;
  };

  return <I18nContext.Provider value={{ lang, setLang, t }}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  return useContext(I18nContext);
}
