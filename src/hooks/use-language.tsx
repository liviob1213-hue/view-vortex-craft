import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Language = "pt" | "en" | "es";

const STORAGE_KEY = "viralraiox.language";
const EVENT = "viralraiox:language-change";

type Ctx = {
  language: Language;
  setLanguage: (l: Language) => void;
};

const LanguageContext = createContext<Ctx | null>(null);

function readStored(): Language {
  if (typeof window === "undefined") return "pt";
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "pt" || stored === "en" || stored === "es") return stored;
  } catch (_) { /* ignore */ }
  return "pt";
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  // Always render "pt" on the server to match initial client render (avoids hydration mismatch).
  const [language, setLanguageState] = useState<Language>("pt");

  // Sync from localStorage after mount, and listen for changes from other tabs/components.
  useEffect(() => {
    setLanguageState(readStored());
    const handler = () => setLanguageState(readStored());
    window.addEventListener(EVENT, handler);
    window.addEventListener("storage", handler);
    return () => {
      window.removeEventListener(EVENT, handler);
      window.removeEventListener("storage", handler);
    };
  }, []);

  const setLanguage = useCallback((l: Language) => {
    setLanguageState(l);
    try {
      window.localStorage.setItem(STORAGE_KEY, l);
      window.dispatchEvent(new Event(EVENT));
    } catch (_) { /* ignore */ }
  }, []);

  return (
    <LanguageContext.Provider value={{ language, setLanguage }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): Ctx {
  const ctx = useContext(LanguageContext);
  if (ctx) return ctx;
  // Fallback when used outside provider — still functional via localStorage.
  return {
    language: readStored(),
    setLanguage: (l: Language) => {
      try {
        window.localStorage.setItem(STORAGE_KEY, l);
        window.dispatchEvent(new Event(EVENT));
      } catch (_) { /* ignore */ }
    },
  };
}

export function languageLabel(l: Language): string {
  return l === "pt" ? "PT" : l === "en" ? "EN" : "ES";
}

export function languageFlag(l: Language): string {
  return l === "pt" ? "🇧🇷" : l === "en" ? "🇺🇸" : "🇪🇸";
}
