// Edge Function: recreate
// Takes an existing analysis and rewrites it as a new viral video template.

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

function safeJsonParse(content: string) {
  try {
    return JSON.parse(content);
  } catch (_) {
    const match = content.match(/\{[\s\S]*\}/);
    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch (_) {
        // fall through
      }
    }
    console.error("Falha ao parsear JSON do recreate:", content.slice(0, 800));
    return {
      titulo_da_ideia: "Nova variação baseada no vídeo",
      novo_hook: "Não foi possível estruturar a resposta da IA. Gere novamente.",
      novo_roteiro: "Resposta incompleta da IA.",
      cta: "Gere novamente para receber uma nova versão.",
      descricao: "",
      hashtags: [],
      prompt_geracao_video: "",
      sugestao_de_audio: "",
    };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Faça login para continuar." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData } = await userClient.auth.getUser();
    if (!userData?.user) {
      return new Response(JSON.stringify({ error: "Sessão inválida." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;

    const { analysisId, mode, language: langInput } = await req.json();
    const language: "pt" | "en" | "es" = langInput === "en" || langInput === "es" ? langInput : "pt";
    if (!analysisId || !["influencer", "criativo"].includes(mode)) {
      return new Response(JSON.stringify({ error: "Parâmetros inválidos." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: analysisRow, error: aErr } = await admin
      .from("analyses")
      .select("*")
      .eq("id", analysisId)
      .eq("user_id", userId)
      .single();
    if (aErr || !analysisRow) throw new Error("Análise não encontrada.");

    // Enforce per-analysis recreation limit (3 modelagens por análise / por crédito consumido).
    const { count: usedCount } = await admin
      .from("recreations")
      .select("*", { count: "exact", head: true })
      .eq("analysis_id", analysisId)
      .eq("user_id", userId);
    if ((usedCount ?? 0) >= 3) {
      return new Response(
        JSON.stringify({ error: "Você já gerou as 3 modelagens dessa análise. Faça uma nova análise para gerar mais 3." }),
        { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const { data: previousRecreations } = await admin
      .from("recreations")
      .select("result")
      .eq("analysis_id", analysisId)
      .eq("user_id", userId)
      .eq("mode", mode)
      .order("created_at", { ascending: false })
      .limit(8);

    const previousIdeas = (previousRecreations ?? [])
      .map((r: any, i: number) => {
        const result = r?.result ?? {};
        return `${i + 1}. ${result?.titulo_da_ideia ?? "sem título"} — ${result?.novo_hook ?? "sem hook"}`;
      })
      .join("\n");

    const sourceAnalysis = analysisRow.analysis_result ?? analysisRow.analysis ?? {};
    const sourceMeta = analysisRow.raw_scrape ?? {};
    const sourceTranscript = analysisRow.transcript ?? "";
    const variationNonce = crypto.randomUUID();

    const langName = language === "pt" ? "Brazilian Portuguese" : language === "es" ? "Spanish (neutral Latin American)" : "English";

    // Language rules:
    // - pt: all output fields in PT-BR; prompt_geracao_video in ENGLISH but quoted spoken/on-screen lines in PT-BR.
    // - en: everything (including prompt and quoted lines) in English.
    // - es: everything (including prompt and quoted lines) in Spanish.
    const quotedLineLang =
      language === "pt" ? "Brazilian Portuguese" : language === "es" ? "Spanish" : "English";
    const promptLanguageRule =
      language === "pt"
        ? `The "prompt_geracao_video" field MUST be written in ENGLISH, but EVERY spoken line, narration, on-screen text or caption inside the prompt MUST stay in Brazilian Portuguese inside quotation marks.`
        : language === "es"
        ? `The "prompt_geracao_video" field MUST be written entirely in Spanish, including every spoken line, narration, on-screen text and caption.`
        : `The "prompt_geracao_video" field MUST be written entirely in English, including every spoken line, narration, on-screen text and caption.`;

    const promptStyle =
      mode === "influencer"
        ? `For "influencer" mode, "prompt_geracao_video" describes a ONE-PERSON UGC VIDEO SPEAKING TO CAMERA for tools like Heygen, Arcads or Captions AI where THE USER WILL USE THEIR OWN AVATAR / THEIR OWN FACE.

CRITICAL — DO NOT INVENT A PRESENTER:
- DO NOT describe physical appearance (age, gender, ethnicity, hair, beard, glasses, clothing brand, body type).
- DO NOT invent a fictional character or persona.
- Always refer to the presenter as "[SEU AVATAR]" (or "[YOUR AVATAR]" in English / "[TU AVATAR]" in Spanish) — this is a placeholder the user will replace with their own avatar.
- You MAY describe: setting/background, lighting, framing/camera angle, tone of voice, energy, pacing, facial expression beats (e.g. "starts serious, ends warm"), gestures, on-screen text and the EXACT spoken lines.
- Quoted spoken lines must be in ${quotedLineLang}.
- The setting and tone MUST match the niche of the original analyzed video (e.g. if the original video is a faith/Christian/prayer video with a biblical setting, keep a coherent faith-aligned setting and tone, not a generic home office).`
        : `For "criativo" mode, "prompt_geracao_video" describes a NO-PERSON visual video based on scenes, B-roll, animation and on-screen text for tools like Sora, Kling, Runway or Veo. Describe the scene sequence, camera movement, visual style, color palette, on-screen text and audio mood. Do not describe a presenter. Quoted on-screen text / narration lines must be in ${quotedLineLang}. The visual style and scenes MUST match the niche of the original analyzed video.`;

    const sys = `You are a scriptwriter and creative director for viral short videos (TikTok / Reels). Based on the ANALYSIS of a video that already went viral, you will create a BRAND NEW original model — keeping the structure and triggers that worked, but with your own idea, theme and script (never copy the original).

RULES:
- First understand the CENTRAL TOPIC, NICHE, promise, product/opportunity, pain, audience and context of the original video from the transcript, caption and analysis.
- THE NEW IDEA MUST STAY IN THE EXACT SAME NICHE / TOPIC / UNIVERSE as the analyzed video. This is non-negotiable.
  • Faith / Christian / prayer / Jesus / biblical content → stay in faith/Christian content. NEVER pivot to productivity, creativity, business or generic social-media tips.
  • Money / offer / opportunity → stay in that subject.
  • Fitness, beauty, cooking, etc. → stay in that subject.
- If the source transcript mentions God, Jesus, faith, prayer, the Bible, spiritual struggle, etc., the new idea MUST also be a faith-based piece in the same spiritual register and audience.
- The source platform is just the CHANNEL where the video was posted, not the topic.
- Replicate the SUCCESS FORMULA (hook type, pacing, triggers, structure), not the literal content.
- Keep the same target audience, emotional state, promise and core mechanism from the analysis.
- Generate a TRULY NEW idea every call. Do not repeat titles, hooks, angles or examples that were already generated before.
- The hook must grab attention in the first 3 seconds.
- IMPORTANT — TARGET-MARKET ADAPTATION: The new idea must be adapted to a ${langName}-speaking audience. If the original video is in another language/market, transpose the formula to a ${langName}-speaking audience so it is 100% relatable and viralizable there (currency, references, idioms, cultural cues) — BUT keep the same niche.

LANGUAGE RULES:
- All textual output fields (titulo_da_ideia, novo_hook, novo_roteiro, cta, descricao, hashtags, sugestao_de_audio) MUST be in ${langName}.
- ${promptLanguageRule}

Respond ONLY with a valid JSON object, no text outside it, no markdown.`;


    const user = `MODO escolhido: "${mode}"

Variação única desta geração: ${variationNonce}

Dados reais do vídeo original:
- Plataforma de origem: ${analysisRow.platform ?? "tiktok"}
- Legenda/descrição: ${sourceMeta?.legenda ?? ""}
- Autor: ${sourceMeta?.autor ?? ""}
- Views: ${sourceMeta?.views ?? 0} | Likes: ${sourceMeta?.likes ?? 0} | Comentários: ${sourceMeta?.comentarios ?? 0} | Shares: ${sourceMeta?.shares ?? 0}
- Duração: ${sourceMeta?.duracao ?? 0}s
- Hashtags: ${(sourceMeta?.hashtags ?? []).map((h: any) => h?.name ?? h).join(", ")}

Transcrição do vídeo original:
"""
${sourceTranscript}
"""

Raio-x/análise do vídeo original:
${JSON.stringify(sourceAnalysis, null, 2)}

Ideias já geradas para este mesmo vídeo e modo — NÃO REPITA NENHUMA:
${previousIdeas || "Nenhuma ainda."}

Before answering, validate internally:
1. Is the new idea in the same niche/promise/context as the original video?
2. Does it use the same triggers and structure without copying the literal lines?
3. Is it different from the previously generated ideas listed above?
4. Are the textual fields in ${langName}, and is the prompt language rule respected?
5. Is the idea adapted to a ${langName}-speaking audience (currency, references, idioms)?

${promptStyle}

Retorne EXATAMENTE este JSON:
{
  "titulo_da_ideia": "nome curto do novo vídeo",
  "novo_hook": "as primeiras 1-2 frases que abrem o vídeo",
  "novo_roteiro": "roteiro completo em blocos com marcação de tempo aproximada",
  "cta": "a chamada para ação final",
  "descricao": "legenda pronta para postar no TikTok",
  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"],
  "prompt_geracao_video": "o prompt detalhado conforme o MODO escolhido",
  "sugestao_de_audio": "tipo de música/som ou trend de áudio recomendado"
}`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: sys },
          { role: "user", content: user },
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
    const result = safeJsonParse(data.choices?.[0]?.message?.content ?? "{}");

    await admin.from("recreations").insert({
      analysis_id: analysisId,
      user_id: userId,
      mode,
      result,
    });

    return new Response(JSON.stringify({ result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("recreate error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
