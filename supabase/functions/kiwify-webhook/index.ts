// Edge Function: kiwify-webhook
// Receives Kiwify webhooks and manages user access (credits + plan status).
// Validates ?token= against KIWIFY_WEBHOOK_TOKEN.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const WEBHOOK_TOKEN = Deno.env.get("KIWIFY_WEBHOOK_TOKEN") ?? "";

// Kiwify checkout slug -> { credits, kind }
// Annual plan (one-time R$29,90): https://pay.kiwify.com.br/l7YOdII -> 5 créditos, activates plan
// Credit pack 5  (R$11,97):       https://pay.kiwify.com.br/4MB5oFc -> +5 créditos (top-up)
// Credit pack 10 (R$20,94):       https://pay.kiwify.com.br/4A6h3rq -> +10 créditos (top-up)
type SlugKind = "plan" | "pack";
const SLUG_MAP: Record<string, { credits: number; kind: SlugKind }> = {
  l7YOdII: { credits: 5, kind: "plan" },
  "4MB5oFc": { credits: 5, kind: "pack" },
  "4A6h3rq": { credits: 10, kind: "pack" },
};
const DEFAULT_CREDITS = 5;

function extractEmail(p: any): string | null {
  const e =
    p?.Customer?.email ?? p?.customer?.email ?? p?.buyer?.email ??
    p?.email ?? p?.customer_email ?? null;
  return typeof e === "string" ? e.trim().toLowerCase() : null;
}

function extractSlug(p: any): { credits: number; kind: SlugKind } {
  const candidates: string[] = [
    p?.checkout_link, p?.Product?.checkout_link, p?.product?.checkout_link,
    p?.Product?.product_name, p?.product?.product_name, p?.product_name,
    p?.Product?.name, p?.product?.name,
  ].filter((x) => typeof x === "string");
  for (const s of candidates) {
    for (const slug of Object.keys(SLUG_MAP)) {
      if (s.includes(slug)) return SLUG_MAP[slug];
    }
  }
  return { credits: DEFAULT_CREDITS, kind: "plan" };
}

function nextYear(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const url = new URL(req.url);
    const token = url.searchParams.get("token") ?? req.headers.get("x-kiwify-token") ?? "";
    if (!WEBHOOK_TOKEN || token !== WEBHOOK_TOKEN) {
      return new Response(JSON.stringify({ error: "invalid_token" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const payload = await req.json().catch(() => ({} as any));
    const email = extractEmail(payload);
    const eventRaw: string = String(
      payload?.webhook_event_type ?? payload?.event ?? payload?.order_status ?? "",
    ).toLowerCase();

    console.log("[kiwify-webhook]", eventRaw, email, JSON.stringify(payload).slice(0, 500));

    if (!email) {
      return new Response(JSON.stringify({ ok: false, error: "no_email" }), {
        status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    const isApproved = /approved|paid|completed|subscription_renewed|renewed/.test(eventRaw);
    const isCancel = /refund|chargeback/.test(eventRaw);

    if (isApproved) {
      const { credits, kind } = extractSlug(payload);
      if (kind === "pack") {
        // Credit pack top-up: only adds credits, does not change plan.
        const { data, error } = await admin.rpc("add_credits_by_email", {
          _email: email, _amount: credits, _plan_status: null, _renews_at: null,
        });
        if (error) throw error;
        return new Response(JSON.stringify({ ok: true, action: "pack_added", credits, data }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      // Annual plan: activate + set credits + renews in 1 year.
      const { data, error } = await admin.rpc("set_plan_by_email", {
        _email: email, _credits: credits, _plan_status: "active", _renews_at: nextYear(),
      });
      if (error) throw error;
      return new Response(JSON.stringify({ ok: true, action: "plan_activated", credits, data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (isCancel) {
      const { data, error } = await admin.rpc("set_plan_by_email", {
        _email: email, _credits: 0, _plan_status: "expired", _renews_at: null,
      });
      if (error) throw error;
      return new Response(JSON.stringify({ ok: true, action: "expired", data }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ ok: true, action: "ignored", event: eventRaw }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("kiwify-webhook error:", msg);
    return new Response(JSON.stringify({ error: msg }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
