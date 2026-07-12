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
    `Google Veo 3 (OMNIFLASH / Veo 3 Fast) prompt — this is THE flagship engine, so exploit every capability. Use structured labeled blocks in this exact order, each on its own line with the label in ALL-CAPS followed by a colon:

SCENE:  (one-sentence high-concept + medium — live action / 3D animation / claymation / mixed media matching the ORIGINAL)
SUBJECT: (ultra-precise physical description of the SAME subject from the original — species/breed/variant, wardrobe, distinctive marks; keep identity locked)
SETTING: (environment, props, time of day, weather, cultural context, background layers)
ACTION: second-by-second beats totaling ${'${durationSec}'}s (e.g. "0.0-1.5s: …" / "1.5-3.2s: …") with micro-expressions and body language per beat
CAMERA: lens (24/35/50/85mm), movement per beat (push-in, whip-pan, orbit, snap-zoom, parallax, handheld sway), framing (ECU/MCU/wide), 9:16 vertical
LIGHTING: quality, direction, temperature, practicals, rim light, contrast ratio
COLOR: LUT / grade reference (Kodak 2383, teal-and-orange, high-key pastel, moody amber), saturation notes
AUDIO: layered — (a) DIALOGUE in "quotation marks" with exact language noted, (b) VOICE TONE (timbre, pitch, accent, emotion, mic feel), (c) MUSIC brief (genre, BPM, drop timing synced to a beat), (d) SFX list with beat timestamps (whoosh @0.8s, impact @2.1s, foley steps @…), (e) AMBIENCE bed
STYLE: ultra-realistic 8K photographic OR faithful 3D animation matching the original; cinematic, professional cinematography, ARRI Alexa 65 feel, subtle film grain, natural skin texture with pores
DURATION: exactly ${'${durationSec}'} seconds
ASPECT_RATIO: 9:16
NEGATIVE: short comma list of what to avoid

Veo 3 renders native synced audio + dialogue + lip-sync + SFX in one pass — leverage ALL of it. Be aggressive with detail: Veo 3 rewards long, structured, prescriptive prompts.`,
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
    const userEmail = (userData.user.email ?? "").toLowerCase();
    const UNLIMITED_EMAILS = new Set(["victor.faridoff@gmail.com"]);
    const isUnlimited = UNLIMITED_EMAILS.has(userEmail);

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

    // Enforce 1 "Make Viral" usage per credit (per analysis). Unlimited email bypasses.
    if (viral && !isUnlimited) {
      const { count: viralUses } = await admin
        .from("analysis_feature_uses").select("*", { count: "exact", head: true })
        .eq("analysis_id", analysisId).eq("user_id", userId).eq("feature", "viral_prompt");
      if ((viralUses ?? 0) >= 1) {
        return new Response(JSON.stringify({
          error: "Você já usou o Make Viral desta análise (1 uso por crédito). Recarregue seus créditos e faça uma nova análise para gerar outro.",
        }), { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } });
      }
    }

    const sourceAnalysis = analysisRow.analysis_result ?? analysisRow.analysis ?? {};
    const meta = analysisRow.raw_scrape ?? {};
    const transcript = analysisRow.transcript ?? "";

    const subtitleLang = hasSpeech ? SPEECH_LANG_NAME[speechLang] : "the video's dominant language (match the analysis / caption / transcript language — do not translate)";

    let toolInstructions = TOOL_STYLE[tool].replace(/\$\{durationSec\}/g, String(durationSec));

    // VEO3-ONLY: rebuild the tool block so speech/subtitles/scene fidelity
    // are enforced exactly as the user requested. Other tools are untouched.
    if (tool === "veo3") {
      const audioBlock = hasSpeech
        ? `AUDIO: layered — (a) DIALOGUE in "quotation marks" in ${SPEECH_LANG_NAME[speechLang]} (exact line from SPEECH block), (b) VOICE TONE matching the ORIGINAL character (timbre, pitch, accent, emotion, mic feel), (c) MUSIC brief (genre, BPM, synced to a beat), (d) SFX list with beat timestamps (whoosh @0.8s, impact @2.1s, foley @…), (e) AMBIENCE bed from the ORIGINAL setting.`
        : `AUDIO: NO DIALOGUE. NO SPOKEN LINE. NO VOICE-OVER. NO NARRATION. The subject's mouth must NOT lip-sync any words. Only: (a) MUSIC brief (genre, BPM, synced to cuts), (b) SFX list with beat timestamps matching the ORIGINAL video's sound design, (c) AMBIENCE bed from the ORIGINAL setting. Do NOT put any text in quotation marks anywhere in the prompt.`;

      const veo3Subtitle = subtitlesOn
        ? `SUBTITLES: burned-in creative kinetic captions in ${subtitleLang} — see CREATIVE_SUBTITLES block for full styling.`
        : `SUBTITLES: NONE. Do NOT burn any text, captions, subtitles, watermarks or on-screen typography into the frame. Do NOT add a CREATIVE_SUBTITLES block.`;

      toolInstructions = `Google Veo 3 (OMNIFLASH / Veo 3 Fast) prompt. Use structured labeled blocks in this EXACT order, each on its own line, label in ALL-CAPS then colon:

SCENE: one sentence, high-concept + medium (live action / 3D animation / claymation / mixed media) — MUST MATCH the medium of the ORIGINAL video from the analysis. Do NOT switch mediums.
SUBJECT: ultra-precise physical description of the SAME subject shown in the ORIGINAL — name the exact species/variety/breed/model with 100% fidelity. If the analysis says pitaya (dragon fruit), write "pitaya (dragon fruit)" — never "papaya", "mango", "watermelon", "generic fruit". Reproduce color, shape, texture, distinctive marks and any stylization (e.g. anthropomorphic 3D character with face and limbs) EXACTLY as in the original.
SETTING: reproduce the ORIGINAL environment EXACTLY — same location type, same background layers, same props, same time of day, same wall colors and textures. NEVER a plain white studio backdrop unless the original literally is a plain white studio backdrop. NEVER "clean minimal background". NEVER swap outdoor↔indoor. Copy the source scene faithfully.
ACTION: second-by-second beats totaling ${durationSec}s (e.g. "0.0-1.5s: …" / "1.5-3.2s: …") with micro-expressions and body language per beat, reproducing the ORIGINAL edit's cuts and transitions.
CAMERA: lens (24/35/50/85mm), movement per beat, framing (ECU/MCU/wide), 9:16 vertical.
LIGHTING: quality, direction, color temperature, practicals, rim, contrast — matching the ORIGINAL.
COLOR: LUT / grade reference matching the ORIGINAL palette, saturation notes.
${audioBlock}
${veo3Subtitle}
STYLE: ultra-realistic 8K photographic OR faithful 3D/claymation matching the ORIGINAL medium; cinematic, ARRI Alexa 65 feel, subtle film grain, natural skin texture with pores (live action) or physically-plausible 3D shading (animation).
DURATION: exactly ${durationSec} seconds.
ASPECT_RATIO: 9:16.
NEGATIVE: comma list — MUST include: wrong fruit, papaya, mango, watermelon (when original is pitaya), substituted subject, white studio background (unless original is white), plain minimal background, changed scene, invented location, removed props, added props${hasSpeech ? "" : ", any dialogue, any spoken words, any voice-over, any lip-sync, any burned-in text"}${subtitlesOn ? "" : ", subtitles, captions, on-screen text, kinetic typography, watermark, lower-third"}.

Veo 3 renders native synced audio + ${hasSpeech ? "dialogue + lip-sync + " : ""}SFX in one pass. This block is the ONLY source of truth for the shot — do not contradict SCENE / SUBJECT / SETTING elsewhere in the prompt.`;
    }

    const speechBlock = hasSpeech && speechText.trim()
      ? `SPEECH: The video MUST include the following spoken line, delivered by the on-screen subject in ${SPEECH_LANG_NAME[speechLang]}. Keep the line EXACTLY as written, inside quotation marks in the prompt. Adapt pacing so the line fits naturally within ${durationSec}s.

SPOKEN LINE (${SPEECH_LANG_NAME[speechLang]}):
"""
${speechText.trim()}
"""`
      : hasSpeech
      ? `SPEECH: The video should have a short spoken line in ${SPEECH_LANG_NAME[speechLang]}. Invent a single natural line (max 12 words) that fits the scene, matches the character's voice tone from the transcript, and lands the hook. Include it in quotation marks inside the prompt.`
      : `SPEECH: ABSOLUTELY NO spoken dialogue. NO voice-over. NO narration. NO lip-sync. The subject's mouth must NOT be forming words. Describe visuals, mood and sound design (music + SFX + ambience) ONLY. Do NOT include any quoted line anywhere in the prompt.`;

    const subtitleBlock = subtitlesOn
      ? `CREATIVE SUBTITLES (MANDATORY — this video is a SOCIAL CREATIVE, subtitles are the star of the frame):

Add a dedicated "CREATIVE_SUBTITLES" block to the prompt with EVERY detail below — do not summarize, list each line explicitly:
- Language: ${subtitleLang}. Never translate; keep the exact words from ${hasSpeech ? "the spoken line above" : "the on-screen action / caption in the same language as the original video"}.
- Style reference: modern viral reel / TikTok creative caption (think MrBeast, Alex Hormozi, viral pet & food creators) — big, chunky, high-contrast, playful.
- Font: heavy geometric sans-serif — "Sora Extra Bold", "Inter Black", "Montserrat Black" or "Poppins Black", tightly tracked (-2%), 100-140pt equivalent, mobile-safe for 9:16.
- COLOR SYSTEM (MULTI-COLOR PER WORD — critical): rotate word colors between a hot creative palette so consecutive words alternate. Primary palette: #FF2E7E (hot pink), #FFD400 (electric yellow), #22D3EE (cyan). Emphasis / punch words are hot pink. Verbs / hooks are electric yellow. Neutral connectors are cyan or pure white. NEVER all-white subtitles.
- Stroke & depth: 6-10px pure black stroke around every letter + soft black drop shadow (0px 4px 8px rgba(0,0,0,0.5)) so it stays legible over any background.
- Position: dead-center OR lower-third depending on scene composition — always inside the 9:16 mobile safe area, never overlapping the character's face for more than 0.4s.
- Motion (KINETIC, synced to speech / character motion): word-by-word POP-IN using an overshoot spring (scale 0.6 → 1.15 → 1.0, 120ms), rotate ±3-6°, with a tiny bounce settle. Each word replaces or stacks on the previous. Sync every word onset to the exact syllable in the audio (or beat if no speech) — reference the beat timestamps from PACING.
- Reactive to character: when the character moves quickly (jump, turn, gesture), the caption tracks with a subtle parallax offset (5-10px in the movement direction) and settles.
- Transition FX on caption changes: use ONE of — quick radial burst behind the new word (matches the pink/yellow/cyan sunburst rays visible in modern viral reels), 3-frame RGB split glitch, or scale-punch + flash. Cycle these across the ${durationSec}s so it feels edited, not templated.
- Ambient reactive VFX around the character (part of the creative aesthetic): sunburst / starburst radial lines in the same pink/yellow/cyan palette exploding out from the character on hero beats, small confetti sparks, and light glints. These must appear/disappear in ≤4 frames — snappy, editorial, not floaty.
- Legibility guarantee: caption must remain readable through the full ${durationSec}s; never truncate, never below 72pt equivalent.

Explicitly list, inside the prompt, each caption word with its color, its onset second (e.g. "0.4s"), and the transition FX used on that word. Do NOT output a generic 'kinetic captions' one-liner — list them.`
      : `SUBTITLES: ABSOLUTELY NO burned-in subtitles, captions, on-screen text, watermarks, kinetic typography, lower-thirds or any typography. Clean frame, visuals only. Do NOT add a CREATIVE_SUBTITLES block. Add "subtitles, captions, on-screen text, kinetic typography, watermark, lower-third" to the negative prompt.`;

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
- SETTING LOCK (ABSOLUTE — DO NOT CHANGE THE SCENE): reproduce the ORIGINAL environment EXACTLY as shown in the source video's analysis and metadata — same location type (kitchen, farm backyard, street, studio backdrop, forest, etc.), same props on the same surfaces, same background layers, same time of day, same weather, same wall colors / textures / signage / plants. If the original is a solid color studio backdrop, keep the SAME backdrop color. Never invent a new environment, never "upgrade" the setting, never swap indoor↔outdoor, never add or remove props, never change camera position relative to the setting. Any deviation from the original setting is a FAILURE — add generic substitutions to the negative prompt ("different location, changed background, invented set, studio when original is outdoor, outdoor when original is studio, added props, removed props").
- FACIAL EXPRESSION ARC — ALIVE, NOT ROBOTIC (this is the highest fidelity requirement after subject/setting lock): describe the face as a LIVING performance across the ${durationSec}s. Explicitly script, per micro-beat:
  * EYES: gaze direction and gaze shifts (e.g. "eyes dart camera-left at 0.6s, snap back to lens at 0.9s"), pupil dilation on emotional beats, natural blink cadence (a real blink every 2-4s, plus reactive blinks on surprise/emphasis), wet catchlight in the iris, subtle eye squint on smile (Duchenne — orbicularis oculi engaged), lower-lid crinkle.
  * EYEBROWS: independent brow movement — inner-brow raise on concern, single-brow arch on skepticism, both-brow flash on greeting/surprise, brow furrow on focus. Give exact timing per beat.
  * MOUTH & LIPS: micro-smile onset, lip corner asymmetry, lip press, lip part before speech, tongue tip visible on certain phonemes, subtle jaw drop on emphasis, cheek dimple on lopsided smile.
  * NOSE & CHEEKS: nostril flare on inhale/emphasis, cheek raise on genuine smile, nasolabial fold deepening.
  * HEAD & NECK: constant micro-motion — never a frozen head. Small nods, tilts (±3-8°), turns, chin tucks synced to speech beats. Neck tendon flex on emphasis. Never a static "talking head".
  * SKIN LIFE: visible pores, peach fuzz, natural asymmetry, subsurface scattering with warm blood tone under the skin, tiny sweat sheen on the T-zone if the setting warrants it, real expression LINES (crow's feet, forehead creases, nasolabial folds, "elevens" between brows) that DEEPEN and RELAX with the expression — expression marks must be visible, not smoothed away.
  * BREATHING: visible chest/shoulder rise-fall on the correct cadence for speech or silence.
  * MICRO-EXPRESSION FLASHES: at least 2-3 involuntary micro-expressions (¼-second flashes — a fear brow, a contempt lip-corner, a joy cheek-raise) that betray real emotion between the main beats.
  For each micro-beat below, LIST the eye + brow + mouth + head action explicitly. Do NOT write "expressive face" — write "0.4s: right brow raises 4°, left eye squints, lip corner pulls right into a half-smirk, head tilts 6° camera-left".
  Face is CLEARLY visible, sharp, centered, cinematic close-up framing.
- PACING / TRANSITIONS — KEEP THE ORIGINAL EDIT: reproduce every cut, dissolve, whip-pan, match-cut, speed-ramp, morph, jump-cut, zoom-punch or hard-cut from the ORIGINAL video with second-by-second timing totaling ${durationSec}s. Do NOT remove transitions to make it a single continuous take — if the original has 4 cuts, the recreation has 4 cuts at the same relative timing. Break the ${durationSec}s into micro-beats (e.g. "0.0-1.2s / 1.2-2.5s / …") and name the exact transition type BETWEEN beats.
- CAMERA: exact movement per beat (tight tilt-up, parallax push-in, dolly-out, handheld sway, orbit, crane, snap-zoom) plus lens choice (24mm, 35mm, 50mm, 85mm) and framing (extreme close-up, medium, wide).
- LIGHTING & COLOR: specific direction, quality, temperature (warm amber, neon cyan, electric pink rim), practicals, shadow depth, LUT / grade reference.
- VOICE TONE (if speech): timbre (deep / warm / raspy / airy / bright), pitch, tempo, accent (match original — e.g. "northeastern Brazilian Portuguese accent, elderly gravelly voice"), emotion, mic feel. If Veo 3, put the spoken line in "quotation marks" with the language noted.
- SOUND DESIGN / SFX: percussive beat, whooshes on cuts, foley footsteps, ambient birds, gentle acoustic riff — sync every SFX to a beat timestamp.
- ATMOSPHERE / VFX: any visual effect (light flare, lens flare, dust particles, chromatic aberration, film burn, glitch, speed-ramp motion blur).
- MOOD: one-line emotional intention.

STYLE FOR THIS TOOL:
${toolInstructions}

${speechBlock}

${subtitleBlock}

${viralBlock}

Also produce:
- title: 3-6 word English title for the scene.
- description: 1-2 sentence English description of what's happening, mentioning the character, wardrobe and setting.
- negativePrompt: strong English negative prompt (avoid: plastic skin, waxy skin, airbrushed skin, smoothed-out expression lines, missing wrinkles, frozen face, robotic motion, static head, no blinks, dead eyes, no gaze shift, lifeless stare, blurry, low-res, distorted hands, extra fingers, watermark, low quality, cartoon-when-original-is-live-action, 3d render look when original is live action, oversaturated, unnatural motion, deformed face, changed wardrobe, wrong outfit, wrong location, changed background, invented set, different environment, added props, removed transitions, single continuous take when original is cut, generic background, WRONG SUBJECT, different fruit species, different animal breed, substituted object, missing subtitles when speech is present, illegible captions).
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

    if (viral && !isUnlimited) {
      await admin.from("analysis_feature_uses").insert({
        user_id: userId, analysis_id: analysisId, feature: "viral_prompt",
      });
    }


    return new Response(JSON.stringify({
      tool,
      viral,
      hasSpeech,
      speechLanguage: speechLang,
      durationSec,
      subtitles: subtitlesOn,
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
