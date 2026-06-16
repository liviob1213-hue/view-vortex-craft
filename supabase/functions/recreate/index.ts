// Edge Function: recreate
// Generates multiple new viral video scripts (with multiple hooks each) from an analysis.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const MAX_SCRIPTS_PER_ANALYSIS = 10;
const MAX_HOOKS_PER_SCRIPT = 10;

function safeJsonParse(content: string): any {
  try { return JSON.parse(content); } catch (_) {
    const match = content.match(/\{[\s\S]*\}/);
    if (match) { try { return JSON.parse(match[0]); } catch (_) {} }
    console.error("Falha ao parsear JSON do recreate:", content.slice(0, 800));
    return null;
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Faça login para continuar." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await userClient.auth.getUser();
    if (!userData?.user) {
      return new Response(JSON.stringify({ error: "Sessão inválida." }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    const body = await req.json();
    const { analysisId, mode, language: langInput } = body;
    const language: "pt" | "en" | "es" = langInput === "en" || langInput === "es" ? langInput : "pt";
    const scriptsRequested = Math.max(1, Math.min(MAX_SCRIPTS_PER_ANALYSIS, Number(body.scripts ?? 1)));
    const hooksPerScript = Math.max(1, Math.min(MAX_HOOKS_PER_SCRIPT, Number(body.hooks ?? 10)));
    const targetDuration = Math.max(5, Math.min(300, Number(body.duration ?? 30)));


    if (!analysisId || !["influencer", "criativo"].includes(mode)) {
      return new Response(JSON.stringify({ error: "Parâmetros inválidos." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Block free plan from generating models
    const { data: creditsRow } = await admin
      .from("user_credits").select("plan_status").eq("user_id", userId).maybeSingle();
    if (!creditsRow || creditsRow.plan_status !== "active") {
      return new Response(JSON.stringify({
        error: "Geração de modelos é exclusiva do plano pago. Adquira o plano para desbloquear.",
      }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }

    const { data: analysisRow, error: aErr } = await admin
      .from("analyses").select("*").eq("id", analysisId).eq("user_id", userId).single();
    if (aErr || !analysisRow) throw new Error("Análise não encontrada.");

    const { count: usedCount } = await admin
      .from("recreations").select("*", { count: "exact", head: true })
      .eq("analysis_id", analysisId).eq("user_id", userId);
    const used = usedCount ?? 0;
    const remaining = MAX_SCRIPTS_PER_ANALYSIS - used;
    if (remaining <= 0) {
      return new Response(JSON.stringify({
        error: `Você já gerou os ${MAX_SCRIPTS_PER_ANALYSIS} roteiros desta análise. Faça uma nova análise para gerar mais.`,
      }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    }
    const scriptsToGenerate = Math.min(scriptsRequested, remaining);

    const { data: previousRecreations } = await admin
      .from("recreations").select("result")
      .eq("analysis_id", analysisId).eq("user_id", userId).eq("mode", mode)
      .order("created_at", { ascending: false }).limit(20);

    const previousIdeas = (previousRecreations ?? [])
      .map((r: any, i: number) => {
        const result = r?.result ?? {};
        return `${i + 1}. ${result?.titulo_da_ideia ?? "sem título"} — ${result?.novo_hook ?? (Array.isArray(result?.hooks) ? result.hooks[0] : "sem hook")}`;
      })
      .join("\n");

    const sourceAnalysis = analysisRow.analysis_result ?? analysisRow.analysis ?? {};
    const sourceMeta = analysisRow.raw_scrape ?? {};
    const sourceTranscript = analysisRow.transcript ?? "";
    const variationNonce = crypto.randomUUID();

    const langName = language === "pt" ? "Brazilian Portuguese" : language === "es" ? "Spanish (neutral Latin American)" : "English";
    const quotedLineLang = language === "pt" ? "Brazilian Portuguese" : language === "es" ? "Spanish" : "English";
    const promptLanguageRule = language === "pt"
      ? `The "prompt_geracao_video" field MUST be written in ENGLISH, but EVERY spoken line, narration, on-screen text or caption inside the prompt MUST stay in Brazilian Portuguese inside quotation marks.`
      : language === "es"
      ? `The "prompt_geracao_video" field MUST be written entirely in Spanish, including every spoken line, narration, on-screen text and caption.`
      : `The "prompt_geracao_video" field MUST be written entirely in English, including every spoken line, narration, on-screen text and caption.`;

    const promptStyle = mode === "influencer"
      ? `For "influencer" mode, "prompt_geracao_video" describes a ONE-PERSON UGC VIDEO SPEAKING TO CAMERA for tools like Heygen/Arcads where THE USER WILL USE THEIR OWN AVATAR.

CRITICAL — DO NOT INVENT A PRESENTER:
- DO NOT describe physical appearance (age, gender, ethnicity, hair, beard, glasses, clothing brand, body type).
- Always refer to the presenter as "[SEU AVATAR]" / "[YOUR AVATAR]" / "[TU AVATAR]" — a placeholder the user replaces.
- You MAY describe: setting/background, lighting, framing, tone of voice, energy, pacing, facial expression beats, gestures, on-screen text and EXACT spoken lines.
- Quoted spoken lines must be in ${quotedLineLang}.
- Setting and tone MUST match the niche of the original video.`
      : `For "criativo" mode, "prompt_geracao_video" describes a NO-PERSON visual video (scenes, B-roll, animation, on-screen text) for Sora/Kling/Runway/Veo. Describe scene sequence, camera, visual style, palette, on-screen text, audio mood. No presenter. Quoted lines in ${quotedLineLang}. Visual style MUST match the niche of the original video.`;

    const sys = `You are a scriptwriter and creative director for viral short videos (TikTok/Reels). Based on the ANALYSIS of an already-viral video, create ${scriptsToGenerate} BRAND NEW original script(s). Each script must include ${hooksPerScript} alternative HOOKS (first 1-2 sentences) so the user can pick the best one.

TARGET VIDEO DURATION: ${targetDuration} seconds (HARD CONSTRAINT).
- Calibrate the script length, number of beats, pacing and on-screen text density so the final video lasts ~${targetDuration}s when read at natural pace (~2.5 words/sec in Portuguese/Spanish, ~2.7 words/sec in English).
- Target word count for spoken lines: ~${Math.round(targetDuration * 2.5)} words total.
- The "novo_roteiro" MUST include explicit time blocks summing to ~${targetDuration}s (e.g. "0-3s Hook", "3-${Math.min(targetDuration, 8)}s ...", ..., final block ending at ${targetDuration}s).
- The "prompt_geracao_video" MUST clearly state the total duration is ${targetDuration} seconds and describe scene/beat timing within that duration.

RULES:
- Understand the CENTRAL TOPIC, NICHE, promise, pain, audience from the transcript and analysis.
- EVERY new idea MUST STAY IN THE EXACT SAME NICHE / TOPIC / UNIVERSE as the analyzed video. Non-negotiable.
  • Faith/Christian/prayer → stay in faith. Never pivot to productivity/business/generic tips.
  • Money/offer → stay in that subject.
- Replicate the SUCCESS FORMULA (hook type, pacing, triggers, structure), not the literal content.
- Each of the ${scriptsToGenerate} scripts must be a DIFFERENT angle/idea. Do not repeat each other or previously generated ideas.
- The ${hooksPerScript} hooks within a single script must be ${hooksPerScript} DIFFERENT openings for the SAME script idea — varied angles (curiosity, controversy, question, bold claim, story, stat, pain, promise, callout, mistake) — each grabbing attention in the first 3 seconds.
- TARGET-MARKET ADAPTATION: adapt to a ${langName}-speaking audience (currency, references, idioms).


LANGUAGE RULES:
- All textual fields in ${langName}.
- ${promptLanguageRule}

${promptStyle}

Respond ONLY with a valid JSON object, no text outside it, no markdown.`;

    const userPrompt = `MODO: "${mode}"
Variação única: ${variationNonce}
Gerar: ${scriptsToGenerate} roteiro(s), cada um com ${hooksPerScript} hooks alternativos.

Dados do vídeo original:
- Plataforma: ${analysisRow.platform ?? "tiktok"}
- Legenda: ${sourceMeta?.legenda ?? ""}
- Autor: ${sourceMeta?.autor ?? ""}
- Métricas: views ${sourceMeta?.views ?? 0} | likes ${sourceMeta?.likes ?? 0} | coments ${sourceMeta?.comentarios ?? 0} | shares ${sourceMeta?.shares ?? 0} | duração ${sourceMeta?.duracao ?? 0}s
- Hashtags: ${(sourceMeta?.hashtags ?? []).map((h: any) => h?.name ?? h).join(", ")}

Transcrição:
"""
${sourceTranscript}
"""

Análise:
${JSON.stringify(sourceAnalysis, null, 2)}

Ideias JÁ geradas — NÃO REPITA:
${previousIdeas || "Nenhuma ainda."}

Retorne EXATAMENTE este JSON:
{
  "roteiros": [
    {
      "titulo_da_ideia": "nome curto",
      "hooks": ["hook 1", "hook 2", "... ${hooksPerScript} hooks no total"],
      "novo_roteiro": "roteiro completo em blocos com marcação de tempo",
      "cta": "chamada para ação final",
      "descricao": "legenda pronta para TikTok",
      "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
      "prompt_geracao_video": "prompt detalhado conforme o modo",
      "sugestao_de_audio": "tipo de música/som ou trend"
    }
  ]
}

O array "roteiros" DEVE ter exatamente ${scriptsToGenerate} item(ns). O array "hooks" de cada roteiro DEVE ter exatamente ${hooksPerScript} item(ns).`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${LOVABLE_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: sys },
          { role: "user", content: userPrompt },
        ],
      }),
    });
    if (!res.ok) {
      const t = await res.text();
      if (res.status === 429) throw new Error("Limite de requisições atingido. Tente novamente em instantes.");
      if (res.status === 402) throw new Error("Créditos de IA esgotados no workspace Lovable.");
      throw new Error(`IA erro: ${t.slice(0, 300)}`);
    }
    const data = await res.json();
    const parsed = safeJsonParse(data.choices?.[0]?.message?.content ?? "{}") ?? {};
    let roteiros: any[] = Array.isArray(parsed.roteiros) ? parsed.roteiros : [];
    if (roteiros.length === 0 && parsed.novo_roteiro) {
      // backward-compat fallback
      roteiros = [{ ...parsed, hooks: parsed.hooks ?? [parsed.novo_hook].filter(Boolean) }];
    }
    roteiros = roteiros.slice(0, scriptsToGenerate);

    // Persist each script as a separate recreation row (so the 10-cap counts correctly).
    const rows = roteiros.map((r) => ({
      analysis_id: analysisId,
      user_id: userId,
      mode,
      result: { ...r, novo_hook: Array.isArray(r.hooks) ? r.hooks[0] : r.novo_hook },
    }));
    if (rows.length > 0) {
      await admin.from("recreations").insert(rows);
    }

    return new Response(JSON.stringify({
      results: roteiros,
      remaining: remaining - roteiros.length,
      used: used + roteiros.length,
      max: MAX_SCRIPTS_PER_ANALYSIS,
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("recreate error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
