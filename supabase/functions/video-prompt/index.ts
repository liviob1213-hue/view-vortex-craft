// Edge Function: video-prompt
// Generates a detailed English prompt to recreate the analyzed video with an
// AI video tool (General / Midjourney / Sora / Veo3 / Kling / Seedance).
// Optionally injects spoken lines (in a chosen language) and/or upgrades the
// prompt with a "viral" playbook (hook, vertical 9:16, kinetic captions...).
// Free: does NOT consume analysis credits. Requires ownership of the analysis.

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

type Tool = "general" | "midjourney" | "sora" | "veo3" | "kling" | "seedance";
type SpeechLang = "pt" | "en" | "es" | "fr" | "it" | "de";

const TOOL_STYLE: Record<Tool, string> = {
  general:
    "Works with any AI video tool. Write a clear, self-contained natural-language prompt. Cover subject, setting, camera, lighting, color, mood, and pacing. No tool-specific syntax.",
  midjourney:
    "Midjourney-style image/video prompt: dense comma-separated descriptors. Include subject, environment, lighting, color palette, camera lens, film stock, style references, mood keywords. End with parameters like --ar 9:16 --style raw --v 6. Keep it concise, no full sentences.",
  sora:
    "Sora-style cinematic prompt: rich natural language, one to three flowing paragraphs. Describe the scene like a director's shot list — subject, action, camera movement (dolly, push-in, handheld), lens, lighting, color grade, atmosphere, and sound cues. Be specific and visual.",
  veo3:
    "Google Veo 3 prompt: structured labeled blocks — SUBJECT, ACTION, SCENE, CAMERA, LIGHTING, COLOR, AUDIO/DIALOGUE, STYLE, DURATION. Veo 3 supports native audio and dialogue, so include exact spoken lines in quotation marks with the speaker language noted.",
  kling:
    "Kling AI prompt: descriptive natural language optimized for realistic motion. Emphasize subject clarity, physical action, camera movement, environment details, lighting, and duration. Keep motion realistic and physics-consistent. Include a short negative prompt.",
  seedance:
    "ByteDance Seedance prompt: cinematic multi-shot description. Break the video into 2-4 explicit shots with SHOT 1, SHOT 2 labels — each with camera angle, action, subject and duration in seconds. Style keywords at the end (e.g. cinematic, natural light, 9:16, high detail).",
};

const SPEECH_LANG_NAME: Record<SpeechLang, string> = {
  pt: "Brazilian Portuguese",
  en: "English",
  es: "Spanish",
  fr: "French",
  it: "Italian",
  de: "German",
};

function safeJsonParse(content: string): any {
  try { return JSON.parse(content); } catch (_) {
    const m = content.match(/\{[\s\S]*\}/);
    if (m) { try { return JSON.parse(m[0]); } catch (_) {} }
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
    const analysisId: string = body.analysisId;
    const tool: Tool = (["general", "midjourney", "sora", "veo3", "kling", "seedance"].includes(body.tool) ? body.tool : "general");
    const viral: boolean = !!body.viral;
    const hasSpeech: boolean = !!body.hasSpeech;
    const speechLang: SpeechLang = (["pt","en","es","fr","it","de"].includes(body.speechLanguage) ? body.speechLanguage : "en");
    const speechText: string = typeof body.speechText === "string" ? body.speechText.slice(0, 2000) : "";
    const subtitlesOn: boolean = body.subtitles === undefined ? true : !!body.subtitles;
    let durationSec: number = Number(body.durationSec ?? 8);
    if (!Number.isFinite(durationSec)) durationSec = 8;
    durationSec = Math.max(6, Math.min(15, Math.round(durationSec)));

    if (!analysisId) {
      return new Response(JSON.stringify({ error: "analysisId é obrigatório." }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
    const { data: analysisRow, error: aErr } = await admin
      .from("analyses").select("*").eq("id", analysisId).eq("user_id", userId).single();
    if (aErr || !analysisRow) throw new Error("Análise não encontrada.");

    const sourceAnalysis = analysisRow.analysis_result ?? analysisRow.analysis ?? {};
    const meta = analysisRow.raw_scrape ?? {};
    const transcript = analysisRow.transcript ?? "";

    const toolInstructions = TOOL_STYLE[tool];
    const speechBlock = hasSpeech && speechText.trim()
      ? `SPEECH: The video MUST include the following spoken line, delivered by the on-screen subject in ${SPEECH_LANG_NAME[speechLang]}. Keep the line EXACTLY as written, inside quotation marks in the prompt. Adapt pacing so the line fits naturally.

SPOKEN LINE (${SPEECH_LANG_NAME[speechLang]}):
"""
${speechText.trim()}
"""

SUBTITLES / CAPTIONS: The video MUST display burned-in on-screen subtitles in ${SPEECH_LANG_NAME[speechLang]} that transcribe the spoken line EXACTLY as written above. Add a dedicated "SUBTITLES" block to the prompt describing: language (${SPEECH_LANG_NAME[speechLang]}), position (lower-third, safe area, ~12% from bottom), style (bold sans-serif — Inter / Montserrat Bold — white text with subtle black stroke or semi-transparent background bar), kinetic word-by-word or phrase-by-phrase pop-in synced to the audio, and mobile-safe 9:16 sizing. Subtitles must remain fully readable through the entire ${durationSec}s.`
      : hasSpeech
      ? `SPEECH: The video should have a short spoken line in ${SPEECH_LANG_NAME[speechLang]}. Invent a single natural line (max 12 words) that fits the scene and hook, and include it in quotation marks inside the prompt.

SUBTITLES / CAPTIONS: The video MUST display burned-in on-screen subtitles in ${SPEECH_LANG_NAME[speechLang]} that transcribe the invented spoken line EXACTLY. Add a dedicated "SUBTITLES" block: language (${SPEECH_LANG_NAME[speechLang]}), lower-third position, bold sans-serif (Inter / Montserrat Bold), white with black stroke, kinetic word-by-word pop-in synced to speech, mobile-safe 9:16.`
      : `SPEECH: No spoken dialogue. Describe visuals, mood and sound design only. No subtitles needed.`;

    const viralBlock = viral
      ? `VIRAL UPGRADE — bake in the 2026 viral reel playbook:
- Vertical 9:16, mobile-first framing.
- Explicit HOOK block covering seconds 0-3 designed to stop the scroll.
- Fast cuts (1-3s each) with clear beats.
- Kinetic on-screen captions (bold sans-serif) landing on the beats.
- Audio choice / music brief that syncs with the cuts.
- Seamless loop: the final frame mirrors the opening.
- Include a HOOK block up top and a LOOP block at the end.`
      : `Keep it clean and generic — no viral overlay, no captions, no forced hooks. Faithful, cinematic recreation.`;

    const sys = `You are a world-class AI-video prompt engineer creating prompts that BEAT competing tools. Given a viral short video's analysis, transcript and metadata, produce ONE self-contained prompt (in ENGLISH) that, when pasted into ${tool.toUpperCase()}, recreates the video with hyper-realistic, cinematic, 8K photographic fidelity — faithfully preserving the ORIGINAL character, wardrobe, and setting.

MANDATORY QUALITY BAR — bake these into the prompt itself:
- Ultra realistic, photorealistic, 8K UHD, ultra-detailed, cinematic color grade, hyper-detailed natural skin texture with visible pores and micro-wrinkles, sharp focus on eyes, subsurface scattering, professional cinematography, shot on ARRI Alexa 65 / RED Komodo, 35mm anamorphic lens feel, high dynamic range, subtle film grain.
- TARGET DURATION: exactly ${durationSec} seconds. State the duration explicitly in the prompt.

SUBJECT LOCK (ABSOLUTE — HIGHEST PRIORITY, DO NOT SUBSTITUTE):
- Identify the EXACT main subject/object shown in the ORIGINAL video from the analysis and metadata (e.g. "pitaya / dragon fruit character", "watermelon", "yellow labrador", "elderly man in Brazil jersey"). Name the species/variety/breed/model with precision — if it's a dragon fruit (pitaya), it is pitaya, NOT watermelon, NOT strawberry, NOT any other fruit. If it's a specific animal breed, product SKU, or plant species, keep that exact identity.
- Reproduce color, shape, texture, size and any distinctive markings of that subject faithfully (e.g. "hot-pink pitaya skin with lime-green leafy scales, oval body, small stem on top").
- If the original subject is stylized (3D cartoon character, anthropomorphic fruit with arms and face, claymation, etc.), keep the SAME stylization — do not swap a stylized 3D pitaya character for a realistic sliced watermelon. Match the medium (3D animation vs live action vs claymation vs mixed media) to the original.
- Any substitution of the main subject is a FAILURE. Add the substitution to the negative prompt (e.g. "watermelon, strawberry, apple, generic fruit, different fruit species, wrong breed").

CHARACTER FIDELITY (CRITICAL — do NOT invent, extract from the analysis/transcript/metadata):
- Full physical description of the on-screen subject: apparent age, ethnicity/skin tone, face shape, hair (color, texture, length, style), facial hair, eye color, distinctive features (wrinkles, scars, tattoos, glasses) — or, for non-human subjects, the equivalent (breed markings, plant variety, product finish).
- WARDROBE / SURFACE: describe every garment / surface detail the subject shows in the ORIGINAL (color, pattern, logo, condition), plus hat/accessories.
- SETTING: describe the ORIGINAL environment faithfully (props, surfaces, background elements, time of day, weather).
- FACIAL EXPRESSION ARC: describe how the expression evolves across the ${durationSec}s, including micro-expressions. Emphasize that the face is CLEARLY visible, sharp, centered, with cinematic close-up framing.
- PACING / TRANSITIONS: describe every cut, dissolve, whip-pan, match-cut, speed-ramp, morph or hard-cut with second-by-second timing that adds up to ${durationSec}s. Break the ${durationSec}s into micro-beats (e.g. "0.0-1.2s / 1.2-2.5s / …") with the exact transition type between beats.
- CAMERA: exact movement per beat (tight tilt-up, parallax push-in, dolly-out, handheld sway, orbit, crane, snap-zoom) plus lens choice (24mm, 35mm, 50mm, 85mm) and framing (extreme close-up, medium, wide).
- LIGHTING & COLOR: specific direction, quality, temperature (warm amber, neon cyan, electric pink rim), practicals, shadow depth, LUT / grade reference.
- VOICE TONE (if speech): timbre (deep / warm / raspy / airy / bright), pitch, tempo, accent (match original — e.g. "northeastern Brazilian Portuguese accent, elderly gravelly voice"), emotion, mic feel. If Veo 3, put the spoken line in "quotation marks" with the language noted.
- SOUND DESIGN / SFX: percussive beat, whooshes on cuts, foley footsteps, ambient birds, gentle acoustic riff — sync every SFX to a beat timestamp.
- ATMOSPHERE / VFX: any visual effect (light flare, lens flare, dust particles, chromatic aberration, film burn, glitch, speed-ramp motion blur).
- MOOD: one-line emotional intention.

STYLE FOR THIS TOOL:
${toolInstructions}

${speechBlock}

${viralBlock}

Also produce:
- title: 3-6 word English title for the scene.
- description: 1-2 sentence English description of what's happening, mentioning the character, wardrobe and setting.
- negativePrompt: strong English negative prompt (avoid: plastic skin, waxy skin, blurry, low-res, distorted hands, extra fingers, watermark, low quality, cartoon-when-original-is-live-action, 3d render look when original is live action, oversaturated, unnatural motion, deformed face, changed wardrobe, wrong outfit, wrong location, generic background, WRONG SUBJECT, different fruit species, different animal breed, substituted object, missing subtitles when speech is present, illegible captions).
- tags: 6-10 short English descriptor tags including "ultra realistic", "8k", "cinematic", plus wardrobe/setting keywords extracted from the original.
- hookText: if VIRAL UPGRADE was requested, a one-line English description of the 0-3s hook; otherwise "".

Respond ONLY with a valid JSON object, no markdown, no text outside it.`;

    const userPrompt = `Original video data:
- Platform: ${analysisRow.platform ?? "tiktok"}
- Author: ${meta?.autor ?? ""}
- Caption: ${meta?.legenda ?? ""}
- Original duration: ${meta?.duracao ?? 0}s
- Target recreation duration: ${durationSec}s (recreate the essence within this window)
- Views: ${meta?.views ?? 0} | Likes: ${meta?.likes ?? 0} | Comments: ${meta?.comentarios ?? 0} | Shares: ${meta?.shares ?? 0}

Transcript (source of voice tone, cadence, emotion):
"""
${transcript}
"""

Full analysis (visuals, transitions, effects, mood):
${JSON.stringify(sourceAnalysis, null, 2)}

Return EXACTLY this JSON:
{
  "title": "...",
  "description": "...",
  "prompt": "the full recreation prompt formatted as required for ${tool.toUpperCase()}, with the mandatory quality bar baked in and second-by-second beats totaling ${durationSec}s",
  "negativePrompt": "...",
  "tags": ["tag1", "tag2", "..."],
  "hookText": "..."
}`;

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
      if (res.status === 402) throw new Error("Créditos de IA esgotados. Tente novamente mais tarde.");
      throw new Error(`IA erro: ${t.slice(0, 300)}`);
    }
    const data = await res.json();
    const parsed = safeJsonParse(data.choices?.[0]?.message?.content ?? "{}") ?? {};

    return new Response(JSON.stringify({
      tool,
      viral,
      hasSpeech,
      speechLanguage: speechLang,
      durationSec,
      title: parsed.title ?? "",
      description: parsed.description ?? "",
      prompt: parsed.prompt ?? "",
      negativePrompt: parsed.negativePrompt ?? "",
      tags: Array.isArray(parsed.tags) ? parsed.tags : [],
      hookText: parsed.hookText ?? "",
    }), { headers: { ...corsHeaders, "Content-Type": "application/json" } });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("video-prompt error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
