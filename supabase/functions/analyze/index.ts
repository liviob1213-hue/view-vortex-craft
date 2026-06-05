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

async function analyzeWithGPT(transcript: string, meta: any) {
  const sys = `Você é especialista em vídeos virais do TikTok. Responda APENAS com JSON válido em português, sem markdown.`;
  const user = `Analise este vídeo viral do TikTok e retorne um JSON com as chaves exatas:
hook_inicial (string), roteiro_completo (string), estrutura_narrativa (string),
gatilhos_psicologicos (array de strings), cta_identificado (string),
icp_publico_alvo (string), estado_emocional_do_publico (string),
motivo_da_viralizacao (string), nota_viral (número 0-100).

Métricas:
- Autor: @${meta.autor}
- Views: ${meta.views} | Likes: ${meta.likes} | Comentários: ${meta.comentarios} | Shares: ${meta.shares}
- Duração: ${meta.duracao}s
- Legenda: ${meta.legenda}
- Hashtags: ${(meta.hashtags || []).map((h: any) => h?.name ?? h).join(", ")}

Transcrição:
"""
${transcript}
"""`;

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${OPENAI_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      temperature: 0.6,
      messages: [
        { role: "system", content: sys },
        { role: "user", content: user },
      ],
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`GPT erro: ${t.slice(0, 300)}`);
  }
  const data = await res.json();
  return JSON.parse(data.choices[0].message.content);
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

      const analysis = await analyzeWithGPT(transcript, meta);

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
