import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Loader2, Copy, Sparkles, Flame, Wand2, Save, FolderOpen, Trash2, BookmarkPlus } from "lucide-react";
import { toast } from "sonner";

type Tool = "general" | "midjourney" | "sora" | "veo3" | "kling" | "seedance";
type SpeechLang = "pt" | "en" | "es" | "fr" | "it" | "de";

const TOOLS: { id: Tool; label: string; hint: string }[] = [
  { id: "general", label: "General", hint: "Funciona em qualquer IA" },
  { id: "midjourney", label: "Midjourney", hint: "Descritores, vírgulas" },
  { id: "sora", label: "Sora", hint: "Cinemático, natural" },
  { id: "veo3", label: "Veo 3", hint: "Áudio + diálogo nativo" },
  { id: "kling", label: "Kling", hint: "Movimento realista" },
  { id: "seedance", label: "Seedance", hint: "Multi-shot cenas" },
];

const SPEECH_LANGS: { id: SpeechLang; label: string }[] = [
  { id: "pt", label: "🇧🇷 Português" },
  { id: "en", label: "🇺🇸 English" },
  { id: "es", label: "🇪🇸 Español" },
  { id: "fr", label: "🇫🇷 Français" },
  { id: "it", label: "🇮🇹 Italiano" },
  { id: "de", label: "🇩🇪 Deutsch" },
];

type Result = {
  tool: Tool;
  viral: boolean;
  hasSpeech: boolean;
  speechLanguage: SpeechLang;
  durationSec: number;
  subtitles: boolean;
  title: string;
  description: string;
  prompt: string;
  negativePrompt: string;
  tags: string[];
  hookText: string;
};

type Preset = {
  id: string;
  name: string;
  tool: string;
  viral: boolean;
  has_speech: boolean;
  speech_language: string | null;
  speech_text: string | null;
  duration_sec: number;
  result: Result;
  created_at: string;
};

function copyText(text: string) {
  navigator.clipboard.writeText(text);
  toast.success("Copiado!");
}

export function VideoPromptSection({ analysisId }: { analysisId: string }) {
  const [tool, setTool] = useState<Tool>("general");
  const [hasSpeech, setHasSpeech] = useState(false);
  const [speechLang, setSpeechLang] = useState<SpeechLang>("en");
  const [speechText, setSpeechText] = useState("");
  const [durationSec, setDurationSec] = useState<number>(8);
  const [subtitles, setSubtitles] = useState<boolean>(true);
  const [loading, setLoading] = useState<false | "base" | "viral">(false);
  const [result, setResult] = useState<Result | null>(null);

  const [presets, setPresets] = useState<Preset[]>([]);
  const [showPresets, setShowPresets] = useState(false);
  const [savingName, setSavingName] = useState("");
  const [saving, setSaving] = useState(false);

  const loadPresets = async () => {
    const { data, error } = await supabase
      .from("video_prompt_presets")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) { toast.error("Erro ao carregar presets."); return; }
    setPresets((data as unknown as Preset[]) ?? []);
  };

  useEffect(() => { loadPresets(); }, []);

  const generate = async (viral: boolean) => {
    setLoading(viral ? "viral" : "base");
    try {
      const { data, error } = await supabase.functions.invoke("video-prompt", {
        body: {
          analysisId, tool, viral, hasSpeech,
          speechLanguage: speechLang,
          speechText: hasSpeech ? speechText : "",
          durationSec,
          subtitles,
        },
      });
      if (error) throw new Error(error.message);
      if (data?.error) throw new Error(data.error);
      setResult(data as Result);
      toast.success(viral ? "Prompt viral gerado!" : "Prompt gerado!");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao gerar prompt.");
    } finally {
      setLoading(false);
    }
  };

  const savePreset = async () => {
    if (!result) return;
    const name = savingName.trim() || (result.title || `Preset ${new Date().toLocaleString("pt-BR")}`);
    setSaving(true);
    try {
      const { data: userData } = await supabase.auth.getUser();
      if (!userData.user) { toast.error("Faça login para salvar."); return; }
      const { error } = await supabase.from("video_prompt_presets").insert({
        user_id: userData.user.id,
        user_email: userData.user.email,
        analysis_id: analysisId,
        name,
        tool: result.tool,
        viral: result.viral,
        has_speech: result.hasSpeech,
        speech_language: result.speechLanguage,
        speech_text: hasSpeech ? speechText : null,
        duration_sec: result.durationSec,
        result: result as any,
      });
      if (error) throw new Error(error.message);
      toast.success("Preset salvo!");
      setSavingName("");
      loadPresets();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  const openPreset = (p: Preset) => {
    setTool((p.tool as Tool) ?? "general");
    setHasSpeech(!!p.has_speech);
    setSpeechLang((p.speech_language as SpeechLang) ?? "en");
    setSpeechText(p.speech_text ?? "");
    setDurationSec(p.duration_sec ?? 8);
    setSubtitles(p.result?.subtitles ?? true);
    setResult(p.result);
    setShowPresets(false);
    toast.success(`Preset "${p.name}" carregado!`);
    window.scrollTo({ top: window.scrollY + 200, behavior: "smooth" });
  };

  const deletePreset = async (id: string) => {
    if (!confirm("Excluir este preset?")) return;
    const { error } = await supabase.from("video_prompt_presets").delete().eq("id", id);
    if (error) { toast.error("Erro ao excluir."); return; }
    toast.success("Preset excluído.");
    loadPresets();
  };

  return (
    <div className="mt-10 p-6 rounded-2xl bg-card border border-border card-shadow">
      <div className="flex items-start justify-between gap-4 mb-5 flex-wrap">
        <div>
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Wand2 className="size-5 text-primary" /> Prompt para recriar o vídeo
          </h2>
          <p className="text-sm text-muted-foreground">
            A IA leu o vídeo inteiro. Escolha sua ferramenta e gere o prompt em inglês pronto para colar.
          </p>
        </div>
        <div className="flex gap-2 items-center">
          <Button size="sm" variant="outline" onClick={() => setShowPresets((s) => !s)} className="gap-1.5">
            <FolderOpen className="size-4" /> Meus presets ({presets.length})
          </Button>
          <span className="text-[11px] uppercase tracking-wider px-2 py-1 rounded-full bg-primary/15 text-primary font-semibold">
            Grátis
          </span>
        </div>
      </div>

      {showPresets && (
        <div className="mb-5 p-4 rounded-xl border border-border bg-background/40">
          <div className="text-sm font-semibold mb-3">Presets salvos na sua conta</div>
          {presets.length === 0 ? (
            <div className="text-xs text-muted-foreground">Nenhum preset salvo ainda. Gere um prompt e clique em "Salvar preset".</div>
          ) : (
            <div className="space-y-2 max-h-72 overflow-auto">
              {presets.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-background border border-border">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{p.name}</div>
                    <div className="text-[11px] text-muted-foreground truncate">
                      {p.tool.toUpperCase()} · {p.duration_sec}s {p.viral ? "· viral" : ""} {p.has_speech ? `· fala (${p.speech_language})` : ""} · {new Date(p.created_at).toLocaleDateString("pt-BR")}
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => openPreset(p)} className="h-8 text-xs">Abrir</Button>
                  <Button size="sm" variant="ghost" onClick={() => deletePreset(p.id)} className="h-8 px-2 text-destructive">
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tool picker */}
      <label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2 block">
        Ferramenta de vídeo
      </label>
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 mb-5">
        {TOOLS.map((tt) => (
          <button
            key={tt.id}
            onClick={() => setTool(tt.id)}
            className={`text-left p-3 rounded-xl border transition ${
              tool === tt.id
                ? "border-primary bg-primary/10"
                : "border-border bg-background/40 hover:border-primary/40"
            }`}
          >
            <div className="text-sm font-semibold">{tt.label}</div>
            <div className="text-[11px] text-muted-foreground">{tt.hint}</div>
          </button>
        ))}
      </div>

      {/* Duration */}
      <div className="p-4 rounded-xl border border-border bg-background/40 mb-4">
        <div className="flex items-center justify-between mb-3 gap-3 flex-wrap">
          <div>
            <div className="text-sm font-semibold">Duração do vídeo</div>
            <div className="text-xs text-muted-foreground">Entre 6 e 15 segundos.</div>
          </div>
          <span className="text-lg font-bold text-primary">{durationSec}s</span>
        </div>
        <input
          type="range" min={6} max={15} step={1}
          value={durationSec}
          onChange={(e) => setDurationSec(Number(e.target.value))}
          className="w-full accent-primary"
        />
        <div className="flex justify-between text-[10px] text-muted-foreground mt-1">
          <span>6s</span><span>15s</span>
        </div>
      </div>

      {/* Speech */}
      <div className="p-4 rounded-xl border border-border bg-background/40 mb-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-sm font-semibold">Incluir fala no vídeo</div>
            <div className="text-xs text-muted-foreground">Escreva a frase que o personagem deve falar.</div>
          </div>
          <Switch checked={hasSpeech} onCheckedChange={setHasSpeech} />
        </div>
        {hasSpeech && (
          <div className="space-y-3">
            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1.5 block">Idioma da fala</label>
              <Select value={speechLang} onValueChange={(v) => setSpeechLang(v as SpeechLang)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SPEECH_LANGS.map((l) => (<SelectItem key={l.id} value={l.id}>{l.label}</SelectItem>))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1.5 block">
                Texto da fala (opcional — se vazio, a IA cria)
              </label>
              <Textarea value={speechText} onChange={(e) => setSpeechText(e.target.value)}
                placeholder="Ex: Todo mundo pergunta como consegui em 30 dias..." rows={3} />
            </div>
          </div>
        )}
      </div>

      {/* Subtitles */}
      <div className="p-4 rounded-xl border border-border bg-background/40 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-semibold flex items-center gap-2">
              Legendas criativas <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-pink-500/15 text-pink-500 font-bold">CREATIVE</span>
            </div>
            <div className="text-xs text-muted-foreground">
              Legenda estilo criativo — palavras coloridas (rosa/amarelo/ciano), pop-in kinético, sync com movimento do personagem e efeitos de transição.
            </div>
          </div>
          <Switch checked={subtitles} onCheckedChange={setSubtitles} />
        </div>
      </div>

      {/* Actions */}
      <div className="grid sm:grid-cols-2 gap-3">
        <Button onClick={() => generate(false)} disabled={!!loading} variant="outline" className="h-12">
          {loading === "base" ? (<><Loader2 className="size-5 animate-spin mr-2" /> Gerando…</>) : (<><Sparkles className="size-5 mr-2" /> Gerar prompt</>)}
        </Button>
        <Button onClick={() => generate(true)} disabled={!!loading}
          className="h-12 bg-gradient-to-r from-orange-500 to-pink-600 text-white border-0 font-semibold">
          {loading === "viral" ? (<><Loader2 className="size-5 animate-spin mr-2" /> Gerando…</>) : (<><Flame className="size-5 mr-2" /> Make Viral</>)}
        </Button>
      </div>

      {result && (
        <div className="mt-6 space-y-4">
          {result.title && (
            <div>
              <div className="text-lg font-bold">{result.title}</div>
              {result.description && (<div className="text-sm text-muted-foreground mt-1">{result.description}</div>)}
            </div>
          )}
          {result.viral && result.hookText && (
            <div className="p-3 rounded-xl border border-orange-500/40 bg-orange-500/5 text-sm">
              <span className="font-bold text-orange-500">Hook (0-3s): </span>{result.hookText}
            </div>
          )}
          <div className={`p-4 rounded-xl border ${result.viral ? "border-orange-500/40 bg-orange-500/5" : "border-primary/40 bg-primary/5"}`}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs uppercase tracking-wider font-semibold">
                {result.viral ? "Prompt viral" : "Prompt"} — {result.tool.toUpperCase()}
                {result.hasSpeech && ` · fala em ${SPEECH_LANGS.find(l => l.id === result.speechLanguage)?.label ?? result.speechLanguage}`}
              </span>
              <Button size="sm" variant="ghost" onClick={() => copyText(result.prompt)} className="h-7 gap-1.5 text-xs">
                <Copy className="size-3" /> Copiar
              </Button>
            </div>
            <pre className="text-sm whitespace-pre-wrap font-mono leading-relaxed">{result.prompt}</pre>
          </div>
          {result.negativePrompt && (
            <div className="p-4 rounded-xl border border-border bg-background/40">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Negative prompt</span>
                <Button size="sm" variant="ghost" onClick={() => copyText(result.negativePrompt)} className="h-7 gap-1.5 text-xs">
                  <Copy className="size-3" /> Copiar
                </Button>
              </div>
              <div className="text-sm whitespace-pre-wrap">{result.negativePrompt}</div>
            </div>
          )}
          {result.tags.length > 0 && (
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-2">Tags</div>
              <div className="flex flex-wrap gap-2">
                {result.tags.map((t, i) => (
                  <span key={i} className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">{t}</span>
                ))}
              </div>
            </div>
          )}

          {/* Save preset */}
          <div className="p-4 rounded-xl border border-primary/40 bg-primary/5">
            <div className="flex items-center gap-2 mb-2">
              <BookmarkPlus className="size-4 text-primary" />
              <span className="text-sm font-semibold">Salvar este projeto na sua conta</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Fica salvo no seu email e você pode reabrir tudo (prompt, fala, duração, tags) depois.
            </p>
            <div className="flex gap-2 flex-wrap">
              <Input
                value={savingName}
                onChange={(e) => setSavingName(e.target.value)}
                placeholder={result.title || "Nome do preset"}
                className="flex-1 min-w-[200px]"
              />
              <Button onClick={savePreset} disabled={saving} className="gap-1.5">
                {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
                Salvar preset
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
