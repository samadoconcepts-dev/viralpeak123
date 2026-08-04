import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-nowpayments-sig, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

const NP_API = "https://api.nowpayments.io/v1";

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// NOWPayments signs the IPN body with HMAC-SHA512 over the JSON with sorted keys.
function sortedStringify(obj: Record<string, unknown>): string {
  const keys = Object.keys(obj).sort();
  const out: Record<string, unknown> = {};
  for (const k of keys) out[k] = obj[k];
  return JSON.stringify(out);
}

async function hmacSha512Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const apiKey = Deno.env.get("NOWPAYMENTS_API_KEY");
  const ipnSecret = Deno.env.get("NOWPAYMENTS_IPN_SECRET");
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const rawBody = await req.text();
    let body: any = {};
    try { body = rawBody ? JSON.parse(rawBody) : {}; } catch { body = {}; }

    const signature = req.headers.get("x-nowpayments-sig");

    // ===== IPN CALLBACK =====
    if (signature || body.payment_status) {
      if (!ipnSecret) return json({ error: "IPN secret not configured" }, 500);
      const expected = await hmacSha512Hex(ipnSecret, sortedStringify(body));
      if (!signature || signature.toLowerCase() !== expected.toLowerCase()) {
        console.error("NOWPayments IPN signature mismatch");
        return json({ error: "Invalid signature" }, 401);
      }

      const orderId = String(body.order_id || "");
      const status = String(body.payment_status || "");
      if (!orderId) return json({ error: "Missing order_id" }, 400);

      const { data: tx } = await supabase
        .from("transactions")
        .select("id, status")
        .eq("reference", orderId)
        .maybeSingle();

      if (!tx) return json({ received: true, note: "No matching transaction" });
      if (tx.status === "completed") return json({ received: true, note: "Already credited" });

      if (status === "finished" || status === "confirmed") {
        await supabase.from("transactions").update({ status: "completed" }).eq("id", tx.id);
      } else if (status === "failed" || status === "refunded" || status === "expired") {
        await supabase.from("transactions").update({ status: "failed" }).eq("id", tx.id);
      }
      return json({ received: true });
    }

    // ===== AUTHENTICATED USER ACTIONS =====
    if (!apiKey) return json({ error: "Crypto payments are not configured yet." }, 500);

    const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return json({ error: "Unauthorized" }, 401);

    const action = String(body.action || "create_invoice");

    if (action === "currencies") {
      const resp = await fetch(`${NP_API}/currencies`, { headers: { "x-api-key": apiKey } });
      const data = await resp.json();
      return json({ currencies: data?.currencies || [] });
    }

    if (action === "create_invoice") {
      const amountNgn = Number(body.amount);
      if (!amountNgn || isNaN(amountNgn) || amountNgn < 1000) {
        return json({ error: "Minimum crypto deposit is ₦1,000" }, 400);
      }
      if (amountNgn > 20000000) return json({ error: "Amount too large" }, 400);

      const { data: rateRow } = await supabase
        .from("site_settings").select("value").eq("key", "exchange_rate").maybeSingle();
      const rate = Number(rateRow?.value?.usd_to_ngn) || 1600;
      const amountUsd = Math.max(1, Math.round((amountNgn / rate) * 100) / 100);

      const orderId = `NP-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
      const origin = String(body.origin || "").startsWith("http")
        ? String(body.origin)
        : "https://viralpeak.org";

      const resp = await fetch(`${NP_API}/invoice`, {
        method: "POST",
        headers: { "x-api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          price_amount: amountUsd,
          price_currency: "usd",
          order_id: orderId,
          order_description: `ViralPeak wallet deposit (₦${amountNgn.toLocaleString()})`,
          ipn_callback_url: `${supabaseUrl}/functions/v1/nowpayments-payment`,
          success_url: `${origin}/dashboard/wallet?crypto=success`,
          cancel_url: `${origin}/dashboard/wallet?crypto=cancelled`,
        }),
      });

      const data = await resp.json();
      if (!resp.ok || !data?.invoice_url) {
        console.error("NOWPayments invoice error:", data);
        return json({ error: data?.message || "Could not create crypto invoice" }, 400);
      }

      const { error: txErr } = await supabase.from("transactions").insert({
        user_id: user.id,
        type: "deposit",
        amount: amountNgn,
        method: "crypto",
        status: "pending",
        description: `Crypto deposit via NOWPayments ($${amountUsd})`,
        reference: orderId,
      });
      if (txErr) {
        console.error("Pending crypto tx error:", txErr);
        return json({ error: "Could not record deposit" }, 500);
      }

      return json({ invoice_url: data.invoice_url, order_id: orderId, amount_usd: amountUsd });
    }

    return json({ error: "Invalid action" }, 400);
  } catch (e) {
    console.error("nowpayments-payment error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});