import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Language = "pt" | "en" | "es";

const STORAGE_KEY = "viralraiox.language";

type Ctx = {
  language: Language;
  setLanguage: (l: Language) => void;
};

const LanguageContext = createContext<Ctx | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>("pt");

  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY) as Language | null;
      if (stored === "pt" || stored === "en" || stored === "es") {
        setLanguageState(stored);
      }
    } catch (_) { /* ignore */ }
  }, []);

  const setLanguage = (l: Language) => {
    setLanguageState(l);
    try { localStorage.setItem(STORAGE_KEY, l); } catch (_) { /* ignore */ }
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): Ctx {
  const ctx = useContext(LanguageContext);
  if (!ctx) return { language: "pt", setLanguage: () => {} };
  return ctx;
}

export function languageLabel(l: Language): string {
  return l === "pt" ? "PT" : l === "en" ? "EN" : "ES";
}

export function languageFlag(l: Language): string {
  return l === "pt" ? "🇧🇷" : l === "en" ? "🇺🇸" : "🇪🇸";
}
