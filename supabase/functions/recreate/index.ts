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
        ? `Se o MODO for "influencer", o campo "prompt_geracao_video" deve ser um prompt para gerar um vídeo de UMA PESSOA FALANDO PARA A CÂMERA (estilo UGC, para ferramentas como Heygen, Arcads, Captions AI). Descreva: aparência e estilo do apresentador, cenário, tom de voz, expressões, enquadramento, e o texto exato que a pessoa fala. Não descreva cenas sem pessoa.`
        : `Se o MODO for "criativo", o campo "prompt_geracao_video" deve ser um prompt para gerar um vídeo SEM PESSOA falando — baseado em cenas visuais, B-roll, animação e texto na tela (estilo Sora, Kling, Runway, Veo). Descreva: sequência de cenas, movimentos de câmera, estética, paleta de cores, textos em tela e a trilha/clima sonoro. Não descreva um apresentador.`;

    const sys = `Você é um roteirista e diretor criativo de vídeos virais para TikTok. Com base na ANÁLISE de um vídeo que já viralizou, você vai criar um MODELO NOVO e original — mantendo a estrutura e os gatilhos que funcionaram, mas com ideia, tema e roteiro próprios (nunca copie o original).

DIRETRIZES:
- Replique a FÓRMULA de sucesso (tipo de gancho, ritmo, gatilhos, estrutura), não o conteúdo literal.
- Mantenha o mesmo público-alvo e estado emocional identificados na análise.
- O hook precisa prender nos 3 primeiros segundos.
- Português brasileiro, linguagem nativa de TikTok.

Responda APENAS com um objeto JSON válido, sem texto fora dele, sem markdown.`;

    const user = `MODO escolhido: "${mode}"

Raio-x do vídeo original:
${JSON.stringify(analysisRow.analysis_result ?? analysisRow.analysis, null, 2)}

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
