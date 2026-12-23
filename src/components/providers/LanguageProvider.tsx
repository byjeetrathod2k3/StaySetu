"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { DICTIONARY, type SupportedLocale } from "@/lib/i18n";
import { useConsent } from "@/components/providers/ConsentProvider";

interface LanguageContextValue {
  locale: SupportedLocale;
  setLocale: (loc: SupportedLocale) => void;
  t: (typeof DICTIONARY)["en"];
}

const LanguageContext = createContext<LanguageContextValue>({
  locale: "en",
  setLocale: () => {},
  t: DICTIONARY.en,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const { consent } = useConsent();
  const functionalAllowed = Boolean(consent?.categories.functional);
  const [locale, setLocaleState] = useState<SupportedLocale>("en");

  useEffect(() => {
    queueMicrotask(() => {
      if (!functionalAllowed) return;
      try {
        const stored = localStorage.getItem("staysetu_locale") as SupportedLocale | null;
        if (stored && (stored === "en" || stored === "gu" || stored === "hi")) {
          setLocaleState(stored);
        }
      } catch {
        // ignore
      }
    });
  }, [functionalAllowed]);

  const setLocale = (loc: SupportedLocale) => {
    setLocaleState(loc);
    if (!functionalAllowed) return;
    try {
      localStorage.setItem("staysetu_locale", loc);
    } catch {
      // ignore
    }
  };

  return (
    <LanguageContext.Provider
      value={{ locale, setLocale, t: DICTIONARY[locale] }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
