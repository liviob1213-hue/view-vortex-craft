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

// Kiwify checkout slug -> monthly credits
// Basic: https://pay.kiwify.com.br/l7YOdII -> 4 créditos
// Pro:   https://pay.kiwify.com.br/o6M5OVr -> 8 créditos
const SLUG_CREDITS: Record<string, number> = {
  l7YOdII: 4,
  o6M5OVr: 8,
};
const DEFAULT_CREDITS = 4;

function extractEmail(p: any): string | null {
  const e =
    p?.Customer?.email ?? p?.customer?.email ?? p?.buyer?.email ??
    p?.email ?? p?.customer_email ?? null;
  return typeof e === "string" ? e.trim().toLowerCase() : null;
}

function extractCredits(p: any): number {
  const candidates: string[] = [
    p?.checkout_link, p?.Product?.checkout_link, p?.product?.checkout_link,
    p?.Product?.product_name, p?.product?.product_name, p?.product_name,
    p?.Product?.name, p?.product?.name,
  ].filter((x) => typeof x === "string");
  for (const s of candidates) {
    for (const slug of Object.keys(SLUG_CREDITS)) {
      if (s.includes(slug)) return SLUG_CREDITS[slug];
    }
    if (/\bpro\b/i.test(s) || /\b8\b/.test(s)) return 8;
  }
  return DEFAULT_CREDITS;
}

function nextMonth(): string {
  const d = new Date();
  d.setMonth(d.getMonth() + 1);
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
    const isCancel = /refund|chargeback|cancel|expired/.test(eventRaw);

    if (isApproved) {
      const credits = extractCredits(payload);
      const { data, error } = await admin.rpc("set_plan_by_email", {
        _email: email, _credits: credits, _plan_status: "active", _renews_at: nextMonth(),
      });
      if (error) throw error;
      return new Response(JSON.stringify({ ok: true, action: "activated", credits, data }), {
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
