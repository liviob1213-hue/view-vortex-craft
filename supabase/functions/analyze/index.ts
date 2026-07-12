// Edge Function: analyze (TikTok-only)
// Receives { videoUrl } and returns a "raio-x" of why the video went viral.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const APIFY_TOKEN = Deno.env.get("APIFY_TOKEN")!;
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function isTikTokUrl(url: string): boolean {
  try {
    const u = new URL(url);
    return u.hostname.includes("tiktok.com");
  } catch {
    return false;
  }
}

async function runApify(videoUrl: string) {
  const endpoint = `https://api.apify.com/v2/acts/clockworks~tiktok-scraper/run-sync-get-dataset-items?token=${APIFY_TOKEN}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      postURLs: [videoUrl],
      downloadSubtitlesOptions: "TRANSCRIBE_ALL_VIDEOS",
      resultsPerPage: 1,
      shouldDownloadVideos: false,
      shouldDownloadCovers: true,
      commentsPerPost: 0,
      proxyCountryCode: "None",
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Apify erro (${res.status}): ${text.slice(0, 300)}`);
  }
  const items = await res.json();
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Vídeo privado, removido ou indisponível.");
  }
  return items[0];
}

async function analyzeWithAI(transcript: string, meta: any, language: "pt" | "en" | "es") {
  const views = Number(meta.views) || 0;
  const likes = Number(meta.likes) || 0;
  const comments = Number(meta.comentarios) || 0;
  const shares = Number(meta.shares) || 0;
  const engajamento = views > 0 ? (((likes + comments + shares) / views) * 100).toFixed(2) + "%" : "n/d";

  const langName = language === "pt" ? "Brazilian Portuguese" : language === "es" ? "Spanish (neutral Latin American)" : "English";
  const langInstruction = language === "pt"
    ? "Escreva TODA a análise em português brasileiro, tom direto e profissional. Se a transcrição estiver em outro idioma (vídeo gringo), TRADUZA e adapte para o público brasileiro — a pessoa quer modelar este conteúdo para o Brasil, então a análise inteira sai em PT-BR."
    : language === "es"
    ? "Escribe TODO el análisis en español (neutral latinoamericano), tono directo y profesional. Si la transcripción está en otro idioma, tradúcela y adáptala para audiencia hispanohablante."
    : "Write the ENTIRE analysis in English, direct and professional tone. If the transcript is in another language, translate and adapt it for an English-speaking audience.";

  const sys = `You are a senior viral content and neuromarketing analyst, specialized in short TikTok videos. Your job is to dissect exactly why a video performed and how, with the depth of someone who studies audience psychology, copywriting and retention.

ANALYSIS RULES:
- Base everything ONLY on the provided data. Do not invent lines that are not in the transcript.
- Be specific and actionable, never generic. Instead of "has a good hook", explain WHAT the hook is and WHY it holds attention in the first 3 seconds.
- Use the approximate engagement rate ((likes+comments+shares)/views) to support the viral score.
- Identify the real psychological triggers used (curiosity, controversy, identification, social proof, urgency, contrast, pattern interrupt, etc).

LANGUAGE: ${langInstruction}

Respond ONLY with a valid JSON object, no text outside it, no markdown. All STRING VALUES inside the JSON must be in ${langName}.`;

  const user = `Video data (TikTok):

- Author: @${meta.autor}
- Views: ${views} | Likes: ${likes} | Comments: ${comments} | Shares: ${shares}
- Approx. engagement rate: ${engajamento}
- Duration: ${meta.duracao}s
- Caption: ${meta.legenda}
- Hashtags: ${(meta.hashtags || []).map((h: any) => h?.name ?? h).join(", ")}

Audio transcript (may be in any language — translate as needed for the analysis):
"""
${transcript}
"""

Return EXACTLY this JSON shape (keys stay in this exact form; values in ${langName}):
{
  "hook_inicial": "first 3 seconds + why it hooks",
  "roteiro_completo": "reconstructed script in blocks (opening, development, climax, closing)",
  "estrutura_narrativa": "narrative formula used (e.g. problem-agitation-solution, list, storytelling, before-after)",
  "gatilhos_psicologicos": ["trigger 1 + where it appears", "trigger 2 + where it appears"],
  "cta_identificado": "what the call to action is and how effective",
  "icp_publico_alvo": "detailed target audience profile",
  "estado_emocional_do_publico": "emotional state of the audience and how the video connects with it",
  "ritmo_e_retencao": "pacing, cuts and what keeps viewers until the end",
  "motivo_da_viralizacao": "central reason why this video went viral",
  "nota_viral": 0,
  "pontos_fortes": ["point 1", "point 2"],
  "o_que_poderia_melhorar": ["point 1", "point 2"]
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
  const content = data.choices?.[0]?.message?.content ?? "{}";
  try {
    return JSON.parse(content);
  } catch (e) {
    console.error("Falha ao parsear JSON da IA:", content.slice(0, 500));
    return { erro_parse: "A IA retornou um JSON inválido.", raw: content };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Faça login para analisar." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData.user) {
      return new Response(JSON.stringify({ error: "Sessão inválida." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const userId = userData.user.id;
    const userEmail = (userData.user.email ?? "").toLowerCase();
    const UNLIMITED_EMAILS = new Set(["victor.faridoff@gmail.com"]);
    const isUnlimited = UNLIMITED_EMAILS.has(userEmail);

    const { videoUrl, language: langInput } = await req.json();
    const language: "pt" | "en" | "es" = langInput === "en" || langInput === "es" ? langInput : "pt";
    if (!videoUrl || !isTikTokUrl(videoUrl)) {
      return new Response(
        JSON.stringify({ error: "Por favor, cole um link válido do TikTok" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Consume 1 credit (creates row with 1 free credit on first use). Unlimited email bypasses.
    if (!isUnlimited) {
      const { data: consumed, error: consumeErr } = await admin.rpc("try_consume_analysis_credit", { _uid: userId });
      if (consumeErr) throw consumeErr;
      if (!consumed) {
        return new Response(
          JSON.stringify({ error: "Você está sem créditos. Recarregue seus créditos comprando um pacote na página de planos para continuar analisando vídeos." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } },
        );
      }
    }

    const item = await runApify(videoUrl);
    console.log("Apify item[0]:", JSON.stringify(item, null, 2));

    if (item?.errorCode) {
      throw new Error("Vídeo privado, removido ou indisponível.");
    }

    const meta = {
      legenda: item.text ?? "",
      views: item.playCount ?? 0,
      likes: item.diggCount ?? 0,
      shares: item.shareCount ?? 0,
      comentarios: item.commentCount ?? 0,
      duracao: item.videoMeta?.duration ?? null,
      autor: item.authorMeta?.name ?? "desconhecido",
      hashtags: item.hashtags ?? [],
      linkVideo: item.webVideoUrl ?? videoUrl,
      thumbnail: item.videoMeta?.coverUrl ?? null,
    };

    // Transcript: use Apify-generated subtitles, fallback to caption.
    let transcript = "";
    const subs = item.videoMeta?.subtitleLinks;
    if (Array.isArray(subs) && subs.length > 0 && subs[0]?.downloadLink) {
      try {
        const subRes = await fetch(subs[0].downloadLink);
        if (subRes.ok) transcript = (await subRes.text()).trim();
      } catch (_) { /* fallback below */ }
    }
    if (!transcript) transcript = meta.legenda;

    const analysisResult = await analyzeWithAI(transcript, meta, language);

    // Only save if we got a valid analysis — never persist a broken row.
    if (!analysisResult || analysisResult.erro_parse || !analysisResult.hook_inicial) {
      throw new Error("A IA não retornou uma análise válida. Tente novamente.");
    }

    const { data: inserted, error: insErr } = await admin
      .from("analyses")
      .insert({
        user_id: userId,
        input_url: videoUrl,
        video_url: videoUrl,
        platform: "tiktok",
        status: "done",
        raw_scrape: meta,
        transcript,
        analysis: analysisResult,
        analysis_result: analysisResult,
        nota_viral: Number(analysisResult.nota_viral) || null,
      })
      .select()
      .single();
    if (insErr) throw insErr;

    return new Response(
      JSON.stringify({ id: inserted.id, meta, transcript, analysis: analysisResult }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } },
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("analyze error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
