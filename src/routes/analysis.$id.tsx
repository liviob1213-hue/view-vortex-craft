import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useCredits } from "@/hooks/use-credits";
import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Copy, ArrowLeft, Flame, Target, Brain, Megaphone, Users, Heart, Sparkles, Film, User, Wand2, Gauge, ThumbsUp, AlertTriangle, Lock } from "lucide-react";
import { toast } from "sonner";
import { SafeContent, safeToString } from "@/components/SafeContent";
import { VideoPromptSection } from "@/components/VideoPromptSection";
import { useLanguage, type Language } from "@/hooks/use-language";


export const Route = createFileRoute("/analysis/$id")({
  head: () => ({ meta: [{ title: "Raio-X do vídeo — ViralRaiox" }] }),
  component: AnalysisPage,
  errorComponent: AnalysisError,
});

function AnalysisError({ error }: { error: unknown }) {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-3xl mx-auto px-6 py-16 text-center">
        <h1 className="text-2xl font-bold mb-3">{t("analysisOpenFailTitle")}</h1>
        <p className="text-muted-foreground mb-6">{error instanceof Error ? error.message : t("unexpectedError")}</p>
        <Link to="/" className="text-primary underline">{t("backHome")}</Link>
      </main>
    </div>
  );
}

type Analysis = {
  hook_inicial: unknown;
  roteiro_completo: unknown;
  estrutura_narrativa: unknown;
  gatilhos_psicologicos: any;
  cta_identificado: unknown;
  icp_publico_alvo: unknown;
  estado_emocional_do_publico: unknown;
  ritmo_e_retencao?: unknown;
  motivo_da_viralizacao: unknown;
  nota_viral: number;
  pontos_fortes?: unknown;
  o_que_poderia_melhorar?: unknown;
};

type Row = {
  id: string;
  input_url: string;
  video_url?: string | null;
  platform: string | null;
  raw_scrape: any;
  analysis: Analysis | null;
  analysis_result: Analysis | null;
  status: string;
  error: string | null;
};

function copy(text: string, message: string) {
  navigator.clipboard.writeText(text);
  toast.success(message);
}

function AnalysisPage() {
  const { id } = Route.useParams();
  const { user, loading: authLoading } = useAuth();
  const isFree = false;
  const { language, t, locale } = useLanguage();
  const navigate = useNavigate();

  const [row, setRow] = useState<Row | null>(null);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<"influencer" | "criativo">("influencer");
  const [recreating, setRecreating] = useState(false);
  const [results, setResults] = useState<any[] | null>(null);
  const [scriptsCount, setScriptsCount] = useState<number>(1);
  const [hooksCount, setHooksCount] = useState<number>(10);
  const [duration, setDuration] = useState<number>(30);
  const [genLanguage, setGenLanguage] = useState<Language>(language);


  useEffect(() => { setGenLanguage(language); }, [language]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate({ to: "/auth" }); return; }
    (async () => {
      const { data, error } = await supabase.from("analyses").select("*").eq("id", id).maybeSingle();
      if (error || !data) { toast.error(t("analysisNotFound")); navigate({ to: "/" }); return; }
      setRow(data as Row);
      setLoading(false);
    })();
  }, [id, user, authLoading, navigate, t]);

  const handleRecreate = async () => {
    setRecreating(true);
    setResults(null);
    try {
      const { data, error } = await supabase.functions.invoke("recreate", {
        body: { analysisId: id, mode, language: genLanguage, scripts: scriptsCount, hooks: hooksCount, duration },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      setResults(Array.isArray(data?.results) ? data.results : []);
      if (typeof data?.remaining === "number") {
        toast.success(`${data.results?.length ?? 0} roteiro(s) gerado(s). Restam ${data.remaining} de ${data.max}.`);
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("recreateError"));
    } finally {
      setRecreating(false);
    }
  };

  if (loading || !row) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="grid place-items-center py-32">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  const a = row.analysis_result ?? row.analysis;
  const meta = row.raw_scrape;
  const isIncomplete = !a || !a.hook_inicial;

  return (
    <div className="min-h-screen">
      <Header />
      <main className="max-w-5xl mx-auto px-6 py-10">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="size-4" /> {t("newAnalysis")}
        </Link>

        {isIncomplete ? (
          <div className="p-8 rounded-2xl bg-card border border-border text-center">
            <h2 className="text-lg font-semibold mb-2">{t("incompleteTitle")}</h2>
            <p className="text-muted-foreground mb-4">{t("incompleteText")}</p>
            {row.error && <p className="text-destructive text-sm mb-4">{row.error}</p>}
            <Link to="/" className="text-primary underline text-sm">{t("makeNewAnalysis")}</Link>
          </div>
        ) : (
          <>
            {/* Hero */}
            <div className="grid md:grid-cols-3 gap-4 mb-8">
              <div className="md:col-span-2 p-6 rounded-2xl bg-card border border-border card-shadow">
                <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{t("whyViralized")}</div>
                <div className="text-lg leading-relaxed"><SafeContent value={a?.motivo_da_viralizacao} /></div>
                {meta && (
                  <div className="flex flex-wrap gap-4 mt-5 text-xs text-muted-foreground">
                    <span>👁 {Number(meta?.views ?? 0).toLocaleString(locale)} views</span>
                    <span>❤ {Number(meta?.likes ?? 0).toLocaleString(locale)} likes</span>
                    <span>💬 {Number(meta?.comentarios ?? 0).toLocaleString(locale)}</span>
                    <span>↗ {Number(meta?.shares ?? 0).toLocaleString(locale)}</span>
                    {meta?.autor && <span>@{meta.autor}</span>}
                  </div>
                )}
              </div>
              <div className="p-6 rounded-2xl gradient-primary text-white grid place-items-center glow">
                <div className="text-center">
                  <div className="text-xs uppercase tracking-widest opacity-80">{t("viralScore")}</div>
                  <div className="text-6xl font-bold mt-2">{a?.nota_viral ?? "—"}</div>
                  <div className="text-sm opacity-80 mt-1">/ 100</div>
                </div>
              </div>
            </div>

            {/* Cards grid */}
            <div className="grid md:grid-cols-2 gap-4">
              <Card icon={<Flame className="size-5" />} title={t("initialHook")} locked={isFree}>
                <SafeContent value={a?.hook_inicial} />
              </Card>
              <Card icon={<Megaphone className="size-5" />} title={t("identifiedCta")} locked={isFree}>
                <SafeContent value={a?.cta_identificado} />
              </Card>
              <Card icon={<Film className="size-5" />} title={t("narrativeStructure")}><SafeContent value={a?.estrutura_narrativa} /></Card>
              <Card icon={<Users className="size-5" />} title={t("targetAudience")}><SafeContent value={a?.icp_publico_alvo} /></Card>
              <Card icon={<Heart className="size-5" />} title={t("emotionalState")}><SafeContent value={a?.estado_emocional_do_publico} /></Card>
              <Card icon={<Brain className="size-5" />} title={t("psychologicalTriggers")} locked={isFree}>
                {Array.isArray(a?.gatilhos_psicologicos) ? (
                  <div className="flex flex-wrap gap-2 mt-1">
                    {a!.gatilhos_psicologicos.map((g, i) => (
                      <span key={i} className="px-2.5 py-1 rounded-full bg-primary/15 text-primary text-xs font-medium">
                        {typeof g === "string" ? g : safeToString(g)}
                      </span>
                    ))}
                  </div>
                ) : (
                  <SafeContent value={a?.gatilhos_psicologicos} />
                )}
              </Card>
              {a?.ritmo_e_retencao != null && (
                <Card icon={<Gauge className="size-5" />} title={t("paceRetention")}><SafeContent value={a.ritmo_e_retencao} /></Card>
              )}
              <div className="md:col-span-2">
                <Card icon={<Target className="size-5" />} title={t("fullScript")} locked={isFree}>
                  <SafeContent value={a?.roteiro_completo} />
                </Card>
              </div>
              {a?.pontos_fortes != null && (
                <Card icon={<ThumbsUp className="size-5" />} title={t("strengths")} locked={isFree}>
                  <SafeContent value={a.pontos_fortes} />
                </Card>
              )}
              {a?.o_que_poderia_melhorar != null && (
                <Card icon={<AlertTriangle className="size-5" />} title={t("improvements")} locked={isFree}>
                  <SafeContent value={a.o_que_poderia_melhorar} />
                </Card>
              )}
            </div>

            {isFree && (
              <div className="mt-8 p-6 rounded-2xl border border-primary/40 bg-primary/5 text-center">
                <div className="inline-flex items-center gap-2 text-primary font-semibold mb-2">
                  <Lock className="size-4" /> Conteúdo bloqueado
                </div>
                <h3 className="text-xl font-bold mb-2">Desbloqueie a análise completa + geração de modelos</h3>
                <p className="text-sm text-muted-foreground mb-4 max-w-xl mx-auto">
                  Veja hook, roteiro completo, CTA, gatilhos psicológicos e gere até 10 roteiros prontos com IA por crédito.
                </p>
                <Link to="/vendas">
                  <Button className="h-12 px-6 gradient-primary text-white border-0 font-semibold glow">
                    Adquirir acesso completo
                  </Button>
                </Link>
              </div>
            )}

            {/* Video prompt (free, all users) */}
            <VideoPromptSection analysisId={row.id} />

            {/* Recreate */}
            {isFree ? (
              <div className="mt-10 p-8 rounded-2xl border border-primary/40 bg-gradient-to-br from-primary/10 to-transparent text-center">
                <div className="size-14 mx-auto rounded-full gradient-primary grid place-items-center text-white glow mb-4">
                  <Lock className="size-6" />
                </div>
                <h2 className="text-2xl font-bold mb-2">Geração de modelos é exclusiva para assinantes</h2>
                <p className="text-sm text-muted-foreground mb-5 max-w-xl mx-auto">
                  No plano grátis você só faz a análise. Para gerar até 10 roteiros prontos com hooks alternativos, CTA, descrição, hashtags e prompt de vídeo, adquira o plano.
                </p>
                <Link to="/vendas">
                  <Button className="h-12 px-8 gradient-primary text-white border-0 font-semibold glow">
                    Quero gerar modelos
                  </Button>
                </Link>
              </div>
            ) : (
            <div className="mt-10 p-6 rounded-2xl bg-card border border-border card-shadow">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-xl font-bold">{t("recreateTitle")}</h2>
                  <p className="text-sm text-muted-foreground">{t("recreateSubtitle")}</p>
                </div>
                <div className="inline-flex p-1 rounded-full bg-background border border-border">
                  <button
                    onClick={() => setMode("influencer")}
                    className={`px-4 py-2 rounded-full text-sm font-medium inline-flex items-center gap-2 transition ${mode === "influencer" ? "gradient-primary text-white" : "text-muted-foreground"}`}
                  >
                    <User className="size-4" /> Influencer
                  </button>
                  <button
                    onClick={() => setMode("criativo")}
                    className={`px-4 py-2 rounded-full text-sm font-medium inline-flex items-center gap-2 transition ${mode === "criativo" ? "gradient-primary text-white" : "text-muted-foreground"}`}
                  >
                    <Wand2 className="size-4" /> {t("creative")}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                <div>
                  <label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1.5 block">Idioma</label>
                  <Select value={genLanguage} onValueChange={(v) => setGenLanguage(v as Language)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pt">🇧🇷 Português</SelectItem>
                      <SelectItem value="en">🇺🇸 English</SelectItem>
                      <SelectItem value="es">🇪🇸 Español</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1.5 block">Duração do vídeo</label>
                  <Select value={String(duration)} onValueChange={(v) => setDuration(Number(v))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {[10, 15, 20, 30, 45, 60, 75, 90, 120, 150, 180].map((s) => (
                        <SelectItem key={s} value={String(s)}>{s} segundos</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1.5 block">Roteiros (máx. 10/crédito)</label>
                  <Select value={String(scriptsCount)} onValueChange={(v) => setScriptsCount(Number(v))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                        <SelectItem key={n} value={String(n)}>{n} {n === 1 ? "roteiro" : "roteiros"}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1.5 block">Hooks por roteiro</label>
                  <Select value={String(hooksCount)} onValueChange={(v) => setHooksCount(Number(v))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                        <SelectItem key={n} value={String(n)}>{n} {n === 1 ? "hook" : "hooks"}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>


              <Button
                onClick={handleRecreate}
                disabled={recreating}
                className="w-full h-12 gradient-primary text-white border-0 font-semibold glow"
              >
                {recreating ? <><Loader2 className="size-5 animate-spin mr-2" /> {t("recreating")}</> : <><Sparkles className="size-5 mr-2" /> {t("generateNewModel")}</>}
              </Button>

              {results && results.length > 0 && (
                <div className="mt-6 space-y-6">
                  {results.map((r, idx) => (
                    <div key={idx} className="p-4 rounded-2xl border border-border bg-background/40 space-y-3">
                      <div className="text-xs uppercase tracking-wider text-primary font-bold">Roteiro {idx + 1} de {results.length}</div>
                      {r.titulo_da_ideia != null && <Block label={t("ideaTitle")} value={r.titulo_da_ideia} />}
                      {Array.isArray(r.hooks) && r.hooks.length > 0 && (
                        <div className="p-4 rounded-xl border border-primary/40 bg-primary/5">
                          <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">{r.hooks.length} Hooks alternativos</div>
                          <ol className="space-y-2 list-decimal list-inside text-sm">
                            {r.hooks.map((h: string, i: number) => (
                              <li key={i} className="flex items-start gap-2">
                                <span className="flex-1 whitespace-pre-wrap">{h}</span>
                                <Button size="sm" variant="ghost" onClick={() => copy(safeToString(h), t("copied"))} className="h-6 w-6 p-0 shrink-0">
                                  <Copy className="size-3" />
                                </Button>
                              </li>
                            ))}
                          </ol>
                        </div>
                      )}
                      <Block label={t("newScript")} value={r.novo_roteiro} multiline />
                      <Block label="CTA" value={r.cta} />
                      <Block label={t("description")} value={r.descricao} multiline />
                      <Block label="Hashtags" value={r.hashtags} />
                      {r.sugestao_de_audio != null && <Block label={t("audioSuggestion")} value={r.sugestao_de_audio} />}
                      <Block label={mode === "influencer" ? t("promptInfluencer") : t("promptCreative")} value={r.prompt_geracao_video} multiline highlight />
                    </div>
                  ))}
                </div>
              )}
            </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}

function Card({ icon, title, children, locked }: { icon: React.ReactNode; title: string; children: React.ReactNode; locked?: boolean }) {
  return (
    <div className="relative p-5 rounded-2xl bg-card border border-border card-shadow overflow-hidden">
      <div className="flex items-center gap-2 text-primary mb-2">
        {icon}
        <span className="text-xs uppercase tracking-wider font-semibold">{title}</span>
      </div>
      <div className={`text-sm leading-relaxed ${locked ? "blur-md select-none pointer-events-none" : ""}`}>{children}</div>
      {locked && (
        <Link to="/vendas" className="absolute inset-0 grid place-items-center bg-card/60 backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-2 text-center px-4">
            <div className="size-10 rounded-full gradient-primary grid place-items-center text-white glow">
              <Lock className="size-4" />
            </div>
            <span className="text-xs font-semibold text-foreground">Desbloquear no plano</span>
            <span className="text-[11px] text-primary underline">Adquirir acesso</span>
          </div>
        </Link>
      )}
    </div>
  );
}


function Block({ label, value, multiline, highlight }: { label: string; value: unknown; multiline?: boolean; highlight?: boolean }) {
  const { t } = useLanguage();
  const copyValue = safeToString(value);

  return (
    <div className={`p-4 rounded-xl border ${highlight ? "border-primary/40 bg-primary/5" : "border-border bg-background/40"}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{label}</span>
        <Button size="sm" variant="ghost" onClick={() => copy(copyValue, t("copied"))} className="h-7 gap-1.5 text-xs">
          <Copy className="size-3" /> {t("copy")}
        </Button>
      </div>
      <div className={`text-sm ${multiline ? "whitespace-pre-wrap leading-relaxed" : ""}`}>
        <SafeContent value={value} />
      </div>
    </div>
  );
}
