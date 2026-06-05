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

async function analyzeWithAI(transcript: string, meta: any) {
  const views = Number(meta.views) || 0;
  const likes = Number(meta.likes) || 0;
  const comments = Number(meta.comentarios) || 0;
  const shares = Number(meta.shares) || 0;
  const engajamento = views > 0 ? (((likes + comments + shares) / views) * 100).toFixed(2) + "%" : "n/d";

  const sys = `Você é um analista sênior de conteúdo viral e neuromarketing, especialista em vídeos curtos de TikTok. Sua função é fazer o "raio-x" de um vídeo: dissecar exatamente o que fez ele performar e por quê, com profundidade de quem estuda psicologia de audiência, copywriting e retenção.

REGRAS DE ANÁLISE:
- Baseie-se SOMENTE nos dados fornecidos. Não invente falas que não estão na transcrição.
- Seja específico e acionável, nunca genérico. Em vez de "tem um bom gancho", explique QUAL é o gancho e POR QUE ele segura a atenção nos 3 primeiros segundos.
- Use a taxa de engajamento aproximada ((curtidas+comentários+shares)/views) para embasar a nota viral.
- Identifique os gatilhos psicológicos reais usados (curiosidade, polêmica, identificação, prova social, urgência, contraste, quebra de expectativa, etc).
- Escreva em português brasileiro, tom direto e profissional.

Responda APENAS com um objeto JSON válido, sem texto fora dele, sem markdown.`;

  const user = `Dados do vídeo do TikTok:

- Autor: @${meta.autor}
- Views: ${views} | Curtidas: ${likes} | Comentários: ${comments} | Shares: ${shares}
- Taxa de engajamento aproximada: ${engajamento}
- Duração: ${meta.duracao}s
- Legenda/descrição: ${meta.legenda}
- Hashtags: ${(meta.hashtags || []).map((h: any) => h?.name ?? h).join(", ")}

Transcrição do áudio:
"""
${transcript}
"""

Retorne EXATAMENTE este JSON:
{
  "hook_inicial": "transcreva ou descreva os primeiros 3 segundos e explique por que prende",
  "roteiro_completo": "o roteiro reconstruído em blocos (abertura, desenvolvimento, clímax, fechamento)",
  "estrutura_narrativa": "que fórmula narrativa foi usada (ex: problema-agitação-solução, lista, storytelling, antes-depois)",
  "gatilhos_psicologicos": ["gatilho 1 + onde aparece", "gatilho 2 + onde aparece"],
  "cta_identificado": "qual a chamada para ação e quão eficaz é",
  "icp_publico_alvo": "perfil detalhado de quem é o público-alvo deste vídeo",
  "estado_emocional_do_publico": "em que estado emocional o público está e como o vídeo se conecta com isso",
  "ritmo_e_retencao": "análise de ritmo, cortes e o que mantém o espectador até o fim",
  "motivo_da_viralizacao": "a explicação central: o que de fato fez este vídeo viralizar",
  "nota_viral": 0,
  "pontos_fortes": ["ponto 1", "ponto 2"],
  "o_que_poderia_melhorar": ["ponto 1", "ponto 2"]
}`;

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${LOVABLE_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-pro",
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

    const { videoUrl } = await req.json();
    if (!videoUrl || !isTikTokUrl(videoUrl)) {
      return new Response(
        JSON.stringify({ error: "Por favor, cole um link válido do TikTok" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const { data: inserted, error: insErr } = await admin
      .from("analyses")
      .insert({ user_id: userId, input_url: videoUrl, platform: "tiktok", status: "scraping" })
      .select()
      .single();
    if (insErr) throw insErr;
    const analysisId = inserted.id;

    try {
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

      await admin
        .from("analyses")
        .update({ status: "transcribing", raw_scrape: meta })
        .eq("id", analysisId);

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

      await admin
        .from("analyses")
        .update({ status: "analyzing", transcript })
        .eq("id", analysisId);

      const analysis = await analyzeWithAI(transcript, meta);

      await admin
        .from("analyses")
        .update({ status: "done", analysis })
        .eq("id", analysisId);

      return new Response(
        JSON.stringify({ id: analysisId, meta, transcript, analysis }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      await admin
        .from("analyses")
        .update({ status: "error", error: msg })
        .eq("id", analysisId);
      throw e;
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("analyze error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
