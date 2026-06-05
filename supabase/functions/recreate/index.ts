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

    const { analysisId, mode } = await req.json();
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

    const promptStyle =
      mode === "influencer"
        ? `O campo prompt_geracao_video deve ser um prompt UGC para Heygen/Arcads/Captions: uma pessoa real falando direto para a câmera. Descreva look, ambiente, expressão, tom de voz, ritmo, cortes e enquadramento. NÃO descreva cenas de B-roll sem pessoa.`
        : `O campo prompt_geracao_video deve ser um prompt CRIATIVO para Sora/Kling/Runway/Veo: somente cenas visuais, B-roll, animação e movimento de câmera, SEM pessoa falando. Descreva paleta, mood, cortes, transições, texto em tela.`;

    const sys = `Você é diretor criativo de vídeos virais. Responda APENAS com JSON válido em português, sem markdown.`;
    const user = `Com base nesta análise de vídeo viral, crie um NOVO modelo de vídeo no mesmo nicho e com a mesma estrutura que viralizou, porém original.

Análise original:
${JSON.stringify(analysisRow.analysis, null, 2)}

Retorne um JSON com as chaves exatas:
novo_hook (string), novo_roteiro (string), cta (string), descricao (string),
hashtags (array de strings), prompt_geracao_video (string).

${promptStyle}`;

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
    const result = JSON.parse(data.choices?.[0]?.message?.content ?? "{}");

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
