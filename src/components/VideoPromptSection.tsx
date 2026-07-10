import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Loader2, Copy, Sparkles, Flame, Wand2 } from "lucide-react";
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
  title: string;
  description: string;
  prompt: string;
  negativePrompt: string;
  tags: string[];
  hookText: string;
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
  const [loading, setLoading] = useState<false | "base" | "viral">(false);
  const [result, setResult] = useState<Result | null>(null);

  const generate = async (viral: boolean) => {
    setLoading(viral ? "viral" : "base");
    try {
      const { data, error } = await supabase.functions.invoke("video-prompt", {
        body: {
          analysisId,
          tool,
          viral,
          hasSpeech,
          speechLanguage: speechLang,
          speechText: hasSpeech ? speechText : "",
          durationSec,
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
        <span className="text-[11px] uppercase tracking-wider px-2 py-1 rounded-full bg-primary/15 text-primary font-semibold">
          Grátis
        </span>
      </div>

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
          type="range"
          min={6}
          max={15}
          step={1}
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
              <label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1.5 block">
                Idioma da fala
              </label>
              <Select value={speechLang} onValueChange={(v) => setSpeechLang(v as SpeechLang)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {SPEECH_LANGS.map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-xs uppercase tracking-wider text-muted-foreground font-semibold mb-1.5 block">
                Texto da fala (opcional — se vazio, a IA cria)
              </label>
              <Textarea
                value={speechText}
                onChange={(e) => setSpeechText(e.target.value)}
                placeholder="Ex: Todo mundo pergunta como consegui em 30 dias..."
                rows={3}
              />
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="grid sm:grid-cols-2 gap-3">
        <Button
          onClick={() => generate(false)}
          disabled={!!loading}
          variant="outline"
          className="h-12"
        >
          {loading === "base" ? (
            <><Loader2 className="size-5 animate-spin mr-2" /> Gerando…</>
          ) : (
            <><Sparkles className="size-5 mr-2" /> Gerar prompt</>
          )}
        </Button>
        <Button
          onClick={() => generate(true)}
          disabled={!!loading}
          className="h-12 bg-gradient-to-r from-orange-500 to-pink-600 text-white border-0 font-semibold"
        >
          {loading === "viral" ? (
            <><Loader2 className="size-5 animate-spin mr-2" /> Gerando…</>
          ) : (
            <><Flame className="size-5 mr-2" /> Make Viral</>
          )}
        </Button>
      </div>

      {result && (
        <div className="mt-6 space-y-4">
          {result.title && (
            <div>
              <div className="text-lg font-bold">{result.title}</div>
              {result.description && (
                <div className="text-sm text-muted-foreground mt-1">{result.description}</div>
              )}
            </div>
          )}
          {result.viral && result.hookText && (
            <div className="p-3 rounded-xl border border-orange-500/40 bg-orange-500/5 text-sm">
              <span className="font-bold text-orange-500">Hook (0-3s): </span>
              {result.hookText}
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
        </div>
      )}
    </div>
  );
}
