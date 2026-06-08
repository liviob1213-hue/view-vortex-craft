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

    const promptStyle =
      mode === "influencer"
        ? `For "influencer" mode, the "prompt_geracao_video" field must be written in English and describe a ONE-PERSON UGC VIDEO SPEAKING TO CAMERA for tools like Heygen, Arcads or Captions AI. Describe the presenter's appearance, wardrobe, setting, tone of voice, facial expressions, framing, pacing, and exact spoken lines. Every spoken line must remain in Brazilian Portuguese inside quotation marks. Do not describe a no-person B-roll video.`
        : `For "criativo" mode, the "prompt_geracao_video" field must be written in English and describe a NO-PERSON visual video based on scenes, B-roll, animation and on-screen text for tools like Sora, Kling, Runway or Veo. Describe the scene sequence, camera movement, visual style, color palette, on-screen text and audio mood. Every on-screen text or narration line must remain in Brazilian Portuguese inside quotation marks. Do not describe a presenter.`;

    const sys = `Você é um roteirista e diretor criativo de vídeos virais para TikTok. Com base na ANÁLISE de um vídeo que já viralizou, você vai criar um MODELO NOVO e original — mantendo a estrutura e os gatilhos que funcionaram, mas com ideia, tema e roteiro próprios (nunca copie o original).

DIRETRIZES:
- Primeiro entenda o TEMA CENTRAL, promessa, produto/oportunidade, dor, público e contexto do vídeo original a partir da transcrição, legenda e análise.
- A nova ideia DEVE ficar no mesmo universo do vídeo analisado. Se o vídeo fala sobre ganhar R$250, renda extra, oferta, produto ou oportunidade, a nova ideia deve continuar nesse assunto. NÃO transforme em dicas de engajamento, Instagram, TikTok, psicologia genérica ou outro nicho.
- A plataforma de origem é apenas o CANAL onde o vídeo foi postado, não é o tema. Não crie ideias sobre TikTok/Instagram/engajamento/redes sociais a menos que esse seja claramente o assunto da transcrição original.
- Replique a FÓRMULA de sucesso (tipo de gancho, ritmo, gatilhos, estrutura), não o conteúdo literal.
- Mantenha o mesmo público-alvo, estado emocional, promessa e mecanismo central identificados na análise.
- Gere uma ideia REALMENTE NOVA a cada chamada. Não repita títulos, hooks, ângulos ou exemplos já gerados anteriormente.
- O hook precisa prender nos 3 primeiros segundos.
- Português brasileiro, linguagem nativa de TikTok.
- O campo "prompt_geracao_video" deve ser escrito em INGLÊS, mas qualquer fala do vídeo, narração, diálogo, legenda na tela ou texto que apareça no vídeo deve estar em PORTUGUÊS BRASILEIRO entre aspas.

Responda APENAS com um objeto JSON válido, sem texto fora dele, sem markdown.`;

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

Antes de responder, valide internamente:
1. A nova ideia está no mesmo nicho/promessa/contexto do vídeo original?
2. Ela usa os mesmos gatilhos e estrutura, sem copiar as frases?
3. Ela é diferente das ideias anteriores?
4. O prompt está em inglês, mantendo falas/textos do vídeo em PT-BR?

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
