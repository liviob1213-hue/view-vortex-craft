import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

export type Language = "pt" | "en" | "es";

const MESSAGES = {
  pt: {
    navHistory: "Histórico",
    navLogout: "Sair",
    navLogin: "Entrar",
    newAnalysis: "Nova análise",
    homeBadge: "Análise viral com IA",
    homeTitlePrefix: "O",
    homeTitleHighlight: "raio-x",
    homeTitleSuffix: "do que faz",
    homeTitleLine2: "um vídeo viralizar.",
    homeSubtitle: "Cole um link do TikTok e descubra o hook, o roteiro, os gatilhos e a nota viral em segundos.",
    videoUrlPlaceholder: "Cole o link do TikTok aqui...",
    analyzing: "Analisando…",
    generateRaiox: "⚡ GERAR RAIOX",
    freeTrial: "Grátis para testar",
    instantResult: "Resultado instantâneo",
    analyzeFailTitle: "Não consegui analisar",
    genericError: "Algo deu errado.",
    seePreviousAnalyses: "Ver análises anteriores",
    stepScraping: "Raspando o vídeo...",
    stepTranscribing: "Transcrevendo o áudio...",
    stepAnalyzing: "Analisando...",
    authTitleLogin: "Bem-vindo de volta",
    authTitleSignup: "Crie sua conta",
    authSubtitle: "Acesse seus raio-x e recriações",
    password: "Senha",
    createAccount: "Criar conta",
    noAccount: "Ainda não tem conta?",
    hasAccount: "Já tem conta?",
    back: "← Voltar",
    authCreated: "Conta criada! Verifique seu e-mail para confirmar.",
    authFail: "Falha na autenticação.",
    historyTitle: "Seu histórico",
    noAnalyses: "Nenhuma análise ainda.",
    analysisOpenFailTitle: "Algo deu errado ao abrir esta análise",
    unexpectedError: "Erro inesperado.",
    backHome: "Voltar para o início",
    copied: "Copiado!",
    analysisNotFound: "Análise não encontrada.",
    recreateError: "Erro ao recriar.",
    incompleteTitle: "Esta análise está incompleta",
    incompleteText: "Gere novamente para ver o raio-x completo.",
    makeNewAnalysis: "Fazer nova análise",
    whyViralized: "Por que viralizou",
    viralScore: "Nota Viral",
    initialHook: "Hook inicial",
    identifiedCta: "CTA identificado",
    narrativeStructure: "Estrutura narrativa",
    targetAudience: "Público-alvo (ICP)",
    emotionalState: "Estado emocional",
    psychologicalTriggers: "Gatilhos psicológicos",
    paceRetention: "Ritmo e retenção",
    fullScript: "Roteiro completo",
    strengths: "Pontos fortes",
    improvements: "O que poderia melhorar",
    recreateTitle: "🎬 Recriar modelo de vídeo",
    recreateSubtitle: "Use a estrutura vencedora para criar um novo vídeo original.",
    creative: "Criativo",
    recreating: "Recriando…",
    generateNewModel: "Gerar novo modelo",
    ideaTitle: "Título da ideia",
    newHook: "Novo hook",
    newScript: "Novo roteiro",
    description: "Descrição",
    audioSuggestion: "Sugestão de áudio",
    promptInfluencer: "Prompt — UGC pessoa real",
    promptCreative: "Prompt — Cenas + B-roll",
    copy: "Copiar",
  },
  en: {
    navHistory: "History",
    navLogout: "Log out",
    navLogin: "Log in",
    newAnalysis: "New analysis",
    homeBadge: "AI viral analysis",
    homeTitlePrefix: "The",
    homeTitleHighlight: "x-ray",
    homeTitleSuffix: "of what makes",
    homeTitleLine2: "a video go viral.",
    homeSubtitle: "Paste a TikTok link and uncover the hook, script, triggers, and viral score in seconds.",
    videoUrlPlaceholder: "Paste the TikTok link here...",
    analyzing: "Analyzing…",
    generateRaiox: "⚡ GENERATE X-RAY",
    freeTrial: "Free to test",
    instantResult: "Instant result",
    analyzeFailTitle: "I couldn’t analyze it",
    genericError: "Something went wrong.",
    seePreviousAnalyses: "View previous analyses",
    stepScraping: "Scraping the video...",
    stepTranscribing: "Transcribing audio...",
    stepAnalyzing: "Analyzing...",
    authTitleLogin: "Welcome back",
    authTitleSignup: "Create your account",
    authSubtitle: "Access your x-rays and recreations",
    password: "Password",
    createAccount: "Create account",
    noAccount: "Don’t have an account?",
    hasAccount: "Already have an account?",
    back: "← Back",
    authCreated: "Account created! Check your email to confirm it.",
    authFail: "Authentication failed.",
    historyTitle: "Your history",
    noAnalyses: "No analyses yet.",
    analysisOpenFailTitle: "Something went wrong while opening this analysis",
    unexpectedError: "Unexpected error.",
    backHome: "Back to home",
    copied: "Copied!",
    analysisNotFound: "Analysis not found.",
    recreateError: "Error while recreating.",
    incompleteTitle: "This analysis is incomplete",
    incompleteText: "Generate it again to see the full x-ray.",
    makeNewAnalysis: "Start a new analysis",
    whyViralized: "Why it went viral",
    viralScore: "Viral Score",
    initialHook: "Initial hook",
    identifiedCta: "Identified CTA",
    narrativeStructure: "Narrative structure",
    targetAudience: "Target audience (ICP)",
    emotionalState: "Emotional state",
    psychologicalTriggers: "Psychological triggers",
    paceRetention: "Pace and retention",
    fullScript: "Full script",
    strengths: "Strengths",
    improvements: "What could improve",
    recreateTitle: "🎬 Recreate video model",
    recreateSubtitle: "Use the winning structure to create a new original video.",
    creative: "Creative",
    recreating: "Recreating…",
    generateNewModel: "Generate new model",
    ideaTitle: "Idea title",
    newHook: "New hook",
    newScript: "New script",
    description: "Description",
    audioSuggestion: "Audio suggestion",
    promptInfluencer: "Prompt — real-person UGC",
    promptCreative: "Prompt — scenes + B-roll",
    copy: "Copy",
  },
  es: {
    navHistory: "Historial",
    navLogout: "Salir",
    navLogin: "Entrar",
    newAnalysis: "Nuevo análisis",
    homeBadge: "Análisis viral con IA",
    homeTitlePrefix: "La",
    homeTitleHighlight: "radiografía",
    homeTitleSuffix: "de lo que hace",
    homeTitleLine2: "viral a un video.",
    homeSubtitle: "Pega un enlace de TikTok y descubre el hook, el guion, los disparadores y la nota viral en segundos.",
    videoUrlPlaceholder: "Pega el enlace de TikTok aquí...",
    analyzing: "Analizando…",
    generateRaiox: "⚡ GENERAR RADIOGRAFÍA",
    freeTrial: "Gratis para probar",
    instantResult: "Resultado instantáneo",
    analyzeFailTitle: "No pude analizarlo",
    genericError: "Algo salió mal.",
    seePreviousAnalyses: "Ver análisis anteriores",
    stepScraping: "Extrayendo el video...",
    stepTranscribing: "Transcribiendo el audio...",
    stepAnalyzing: "Analizando...",
    authTitleLogin: "Bienvenido de vuelta",
    authTitleSignup: "Crea tu cuenta",
    authSubtitle: "Accede a tus radiografías y recreaciones",
    password: "Contraseña",
    createAccount: "Crear cuenta",
    noAccount: "¿Aún no tienes cuenta?",
    hasAccount: "¿Ya tienes cuenta?",
    back: "← Volver",
    authCreated: "¡Cuenta creada! Revisa tu correo para confirmarla.",
    authFail: "Error de autenticación.",
    historyTitle: "Tu historial",
    noAnalyses: "Aún no hay análisis.",
    analysisOpenFailTitle: "Algo salió mal al abrir este análisis",
    unexpectedError: "Error inesperado.",
    backHome: "Volver al inicio",
    copied: "¡Copiado!",
    analysisNotFound: "Análisis no encontrado.",
    recreateError: "Error al recrear.",
    incompleteTitle: "Este análisis está incompleto",
    incompleteText: "Genera nuevamente para ver la radiografía completa.",
    makeNewAnalysis: "Hacer nuevo análisis",
    whyViralized: "Por qué se hizo viral",
    viralScore: "Nota Viral",
    initialHook: "Hook inicial",
    identifiedCta: "CTA identificado",
    narrativeStructure: "Estructura narrativa",
    targetAudience: "Público objetivo (ICP)",
    emotionalState: "Estado emocional",
    psychologicalTriggers: "Disparadores psicológicos",
    paceRetention: "Ritmo y retención",
    fullScript: "Guion completo",
    strengths: "Puntos fuertes",
    improvements: "Qué podría mejorar",
    recreateTitle: "🎬 Recrear modelo de video",
    recreateSubtitle: "Usa la estructura ganadora para crear un nuevo video original.",
    creative: "Creativo",
    recreating: "Recreando…",
    generateNewModel: "Generar nuevo modelo",
    ideaTitle: "Título de la idea",
    newHook: "Nuevo hook",
    newScript: "Nuevo guion",
    description: "Descripción",
    audioSuggestion: "Sugerencia de audio",
    promptInfluencer: "Prompt — UGC persona real",
    promptCreative: "Prompt — escenas + B-roll",
    copy: "Copiar",
  },
} as const;

export type TranslationKey = keyof typeof MESSAGES.pt;

const STORAGE_KEY = "viralraiox.language";
const EVENT = "viralraiox:language-change";

type Ctx = {
  language: Language;
  setLanguage: (l: Language) => void;
  t: (key: TranslationKey) => string;
  locale: string;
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

  const t = useCallback((key: TranslationKey) => MESSAGES[language][key], [language]);
  const locale = language === "pt" ? "pt-BR" : language === "es" ? "es-ES" : "en-US";

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, locale }}>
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
    t: (key: TranslationKey) => MESSAGES[readStored()][key],
    locale: readStored() === "pt" ? "pt-BR" : readStored() === "es" ? "es-ES" : "en-US",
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
