import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useLanguage } from "@/hooks/use-language";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sparkles, Zap, Gift, Loader2, AlertCircle, History } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ViralRaiox — Descubra por que um vídeo viralizou" },
      { name: "description", content: "Cole um link do TikTok e gere o raio-x do que fez o vídeo viralizar. Recrie um novo modelo com IA." },
      { property: "og:title", content: "ViralRaiox — Raio-X de vídeos virais do TikTok" },
      { property: "og:description", content: "Análise instantânea de vídeos virais do TikTok com IA." },
    ],
  }),
  component: IndexPage,
});

const STEP_KEYS = ["stepScraping", "stepTranscribing", "stepAnalyzing"] as const;

function IndexPage() {
  const { user, loading } = useAuth();
  const { language, t } = useLanguage();
  const navigate = useNavigate();
  const [url, setUrl] = useState("");
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!running) return;
    setStep(0);
    const i1 = setTimeout(() => setStep(1), 2200);
    const i2 = setTimeout(() => setStep(2), 5200);
    return () => { clearTimeout(i1); clearTimeout(i2); };
  }, [running]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!url.trim()) return;
    if (!user) {
      navigate({ to: "/auth", search: { redirect: "/" } as any });
      return;
    }
    setRunning(true);
    try {
      const { data, error: fnErr } = await supabase.functions.invoke("analyze", {
        body: { videoUrl: url.trim(), language },
      });
      if (fnErr) throw new Error(fnErr.message);
      if (data?.error) throw new Error(data.error);
      navigate({ to: "/analysis/$id", params: { id: data.id } });
    } catch (e) {
      const msg = e instanceof Error ? e.message : t("genericError");
      setError(msg);
      toast.error(msg);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-3xl mx-auto px-6 pt-20 pb-32">
        <div className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/15 border border-primary/40 text-xs font-semibold text-primary mb-6">
            <Gift className="size-3.5" /> Ganhe 3 análises grátis ao criar sua conta
          </div>
          <h1 className="text-5xl md:text-6xl font-bold tracking-tight mb-4">
            {t("homeTitlePrefix")} <span className="gradient-text">{t("homeTitleHighlight")}</span> {t("homeTitleSuffix")}<br/>{t("homeTitleLine2")}
          </h1>
          <p className="text-lg text-muted-foreground max-w-xl mx-auto mb-6">
            {t("homeSubtitle")}
          </p>
          {!loading && !user && (
            <Link to="/auth">
              <Button className="h-12 px-8 gradient-primary text-white border-0 font-semibold glow text-base">
                <Gift className="size-5 mr-2" /> Começar grátis — 3 análises liberadas
              </Button>
            </Link>
          )}
        </div>

        <form onSubmit={handleSubmit} className="bg-card/60 backdrop-blur border border-border rounded-2xl p-6 card-shadow">
          <Input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder={t("videoUrlPlaceholder")}
            className="h-14 text-base bg-background/60 border-border"
            disabled={running}
          />
          <Button
            type="submit"
            disabled={running || !url.trim()}
            className="w-full mt-4 h-14 text-base font-semibold gradient-primary text-white border-0 glow hover:opacity-90"
          >
            {running ? <><Loader2 className="size-5 animate-spin mr-2" /> {t("analyzing")}</> : <>{t("generateRaiox")}</>}
          </Button>
          <div className="flex justify-center gap-6 mt-5 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5"><Gift className="size-3.5 text-primary" /> {t("freeTrial")}</span>
            <span className="inline-flex items-center gap-1.5"><Zap className="size-3.5 text-primary" /> {t("instantResult")}</span>
          </div>
        </form>

        {running && (
          <div className="mt-8 space-y-3">
            {STEP_KEYS.map((key, i) => (
              <div
                key={key}
                className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${
                  i < step
                    ? "bg-card/40 border-border text-muted-foreground"
                    : i === step
                    ? "bg-card border-primary/40 glow"
                    : "bg-card/30 border-border opacity-40"
                }`}
              >
                {i < step ? (
                  <div className="size-5 rounded-full gradient-primary grid place-items-center text-[10px] text-white">✓</div>
                ) : i === step ? (
                  <Loader2 className="size-5 animate-spin text-primary" />
                ) : (
                  <div className="size-5 rounded-full border border-border" />
                )}
                <span className={i === step ? "font-medium" : ""}>{t(key)}</span>
              </div>
            ))}
          </div>
        )}

        {error && !running && (
          <div className="mt-6 flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive-foreground">
            <AlertCircle className="size-5 mt-0.5 shrink-0" />
            <div>
              <p className="font-medium">{t("analyzeFailTitle")}</p>
              <p className="text-sm text-muted-foreground">{error}</p>
            </div>
          </div>
        )}

        {!loading && user && (
          <div className="mt-10 text-center">
            <Link to="/history" className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-2">
              <History className="size-4" /> {t("seePreviousAnalyses")}
            </Link>
          </div>
        )}
      </main>
    </div>
  );
}
