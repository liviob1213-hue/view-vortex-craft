// Edge Function: analyze
// Receives a TikTok or Instagram Reel URL, scrapes via Apify, transcribes via OpenAI Whisper,
// then asks GPT-4o for a structured "raio-x" of why it went viral.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const APIFY_TOKEN = Deno.env.get("APIFY_TOKEN")!;
const OPENAI_API_KEY = Deno.env.get("OPENAI_API_KEY")!;
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function detectPlatform(url: string): "tiktok" | "instagram" | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("tiktok.com")) return "tiktok";
    if (u.hostname.includes("instagram.com")) return "instagram";
    return null;
  } catch {
    return null;
  }
}

async function runApify(platform: "tiktok" | "instagram", url: string) {
  const actor =
    platform === "tiktok"
      ? "clockworks~tiktok-scraper"
      : "apify~instagram-scraper";

  const body =
    platform === "tiktok"
      ? { postURLs: [url], shouldDownloadVideos: false, resultsPerPage: 1 }
      : { directUrls: [url], resultsType: "posts", resultsLimit: 1, addParentData: false };

  const endpoint = `https://api.apify.com/v2/acts/${actor}/run-sync-get-dataset-items?token=${APIFY_TOKEN}`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Apify error (${res.status}): ${text.slice(0, 300)}`);
  }
  const items = await res.json();
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Vídeo não encontrado ou privado.");
  }
  return items[0];
}

function normalizeScrape(platform: "tiktok" | "instagram", raw: any) {
  if (platform === "tiktok") {
    return {
      caption: raw.text ?? "",
      hashtags: (raw.hashtags ?? []).map((h: any) => h?.name ?? h).filter(Boolean),
      views: raw.playCount ?? 0,
      likes: raw.diggCount ?? 0,
      comments: raw.commentCount ?? 0,
      shares: raw.shareCount ?? 0,
      duration: raw.videoMeta?.duration ?? null,
      author: raw.authorMeta?.name ?? raw["authorMeta.name"] ?? "desconhecido",
      videoUrl:
        raw.videoMeta?.downloadAddr ??
        raw.mediaUrls?.[0] ??
        raw.videoUrl ??
        null,
      thumbnail: raw.videoMeta?.coverUrl ?? raw.covers?.[0] ?? null,
    };
  }
  // instagram
  return {
    caption: raw.caption ?? "",
    hashtags: raw.hashtags ?? [],
    views: raw.videoPlayCount ?? raw.videoViewCount ?? 0,
    likes: raw.likesCount ?? 0,
    comments: raw.commentsCount ?? 0,
    shares: 0,
    duration: raw.videoDuration ?? null,
    author: raw.ownerUsername ?? "desconhecido",
    videoUrl: raw.videoUrl ?? null,
    thumbnail: raw.displayUrl ?? null,
  };
}

async function transcribe(videoUrl: string): Promise<string> {
  // Download the mp4 (works for direct video files; some platforms return blob)
  const videoRes = await fetch(videoUrl);
  if (!videoRes.ok) throw new Error("Não consegui baixar o vídeo para transcrição.");
  const blob = await videoRes.blob();

  const form = new FormData();
  form.append("file", blob, "audio.mp4");
  form.append("model", "whisper-1");
  form.append("response_format", "text");

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${OPENAI_API_KEY}` },
    body: form,
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Whisper erro: ${t.slice(0, 300)}`);
  }
  return (await res.text()).trim();
}

async function analyzeWithGPT(transcript: string, meta: any) {
  const sys = `Você é especialista em vídeos virais (TikTok/Reels). Responda APENAS com JSON válido em português, sem markdown.`;
  const user = `Analise este vídeo viral e retorne um JSON com as chaves exatas:
hook_inicial (string), roteiro_completo (string), estrutura_narrativa (string),
gatilhos_psicologicos (array de strings), cta_identificado (string),
icp_publico_alvo (string), estado_emocional_do_publico (string),
motivo_da_viralizacao (string), nota_viral (número 0-100).

Métricas:
- Plataforma: ${meta.platform}
- Autor: ${meta.author}
- Views: ${meta.views} | Likes: ${meta.likes} | Comentários: ${meta.comments} | Shares: ${meta.shares}
- Duração: ${meta.duration}s
- Legenda: ${meta.caption}
- Hashtags: ${(meta.hashtags || []).join(", ")}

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

    const { url } = await req.json();
    const platform = detectPlatform(url);
    if (!platform) {
      return new Response(
        JSON.stringify({ error: "Cole um link válido do TikTok ou Instagram." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } },
      );
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Create a row right away so the UI can poll/show progress if needed
    const { data: inserted, error: insErr } = await admin
      .from("analyses")
      .insert({ user_id: userId, input_url: url, platform, status: "scraping" })
      .select()
      .single();
    if (insErr) throw insErr;
    const analysisId = inserted.id;

    try {
      const raw = await runApify(platform, url);
      const meta = normalizeScrape(platform, raw);
      if (!meta.videoUrl) throw new Error("Vídeo sem URL acessível (talvez privado).");

      await admin
        .from("analyses")
        .update({ status: "transcribing", raw_scrape: meta })
        .eq("id", analysisId);

      const transcript = await transcribe(meta.videoUrl);

      await admin
        .from("analyses")
        .update({ status: "analyzing", transcript })
        .eq("id", analysisId);

      const analysis = await analyzeWithGPT(transcript, { ...meta, platform });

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
