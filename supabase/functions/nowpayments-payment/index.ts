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

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const apiKey = Deno.env.get("NOWPAYMENTS_API_KEY");
  const ipnSecret = Deno.env.get("NOWPAYMENTS_IPN_SECRET");
  if (!supabaseUrl || !serviceKey) return json({ error: "Payment service is unavailable" }, 500);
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
      const paymentId = body.payment_id ? String(body.payment_id) : null;
      if (!orderId) return json({ error: "Missing order_id" }, 400);

      const { data: tx } = await supabase
        .from("transactions")
        .select("id, status, provider_payment_id, provider_expected_amount, provider_expected_currency")
        .eq("reference", orderId)
        .maybeSingle();

      if (!tx) return json({ received: true, note: "No matching transaction" });
      if (
        tx.provider_expected_amount != null &&
        (Math.round(Number(body.price_amount) * 100) !== Math.round(Number(tx.provider_expected_amount) * 100) ||
          String(body.price_currency || "").toLowerCase() !== String(tx.provider_expected_currency || "usd").toLowerCase())
      ) {
        console.error("NOWPayments IPN amount/currency mismatch", { orderId, paymentId });
        return json({ error: "Payment amount or currency did not match the deposit" }, 400);
      }
      // Backfill the provider payment id so reconciliation always has a handle.
      if (paymentId && !tx.provider_payment_id) {
        await supabase.from("transactions").update({ provider_payment_id: paymentId }).eq("id", tx.id);
      }
      if (tx.status === "completed") return json({ received: true, note: "Already credited" });

      // The `.eq("status","pending")` guard makes crediting idempotent: a repeated
      // IPN or a concurrent reconcile can never credit the same deposit twice.
      if (status === "finished" || status === "confirmed") {
        await supabase.from("transactions").update({ status: "completed" }).eq("id", tx.id).eq("status", "pending");
      } else if (status === "failed" || status === "refunded" || status === "expired") {
        await supabase.from("transactions").update({ status: "failed" }).eq("id", tx.id).eq("status", "pending");
      }
      return json({ received: true });

    }

    // ===== AUTHENTICATED USER ACTIONS =====
    if (!apiKey) return json({ error: "Crypto payments are not configured yet." }, 500);

    const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
    const { data: { user } } = await supabase.auth.getUser(token);
    if (!user) return json({ error: "Unauthorized" }, 401);

    const action = String(body.action || "create_invoice");

    async function getRate(): Promise<number> {
      const { data: rateRow } = await supabase
        .from("site_settings").select("value").eq("key", "exchange_rate").maybeSingle();
      return Number(rateRow?.value?.usd_to_ngn) || 1600;
    }

    // Maps a provider payment status onto our transaction status.
    function mapStatus(s: string): "completed" | "failed" | "pending" {
      if (s === "finished" || s === "confirmed") return "completed";
      if (s === "failed" || s === "refunded" || s === "expired") return "failed";
      return "pending"; // waiting, confirming, sending, partially_paid
    }

    function matchesExpectedQuote(data: any, tx: any): boolean {
      if (tx.provider_expected_amount == null) return true; // legacy payment row
      const quote = Number(data?.price_amount);
      return Number.isFinite(quote) &&
        Math.round(quote * 100) === Math.round(Number(tx.provider_expected_amount) * 100) &&
        String(data?.price_currency || "").toLowerCase() === String(tx.provider_expected_currency || "usd").toLowerCase();
    }

    // Re-checks a single pending crypto deposit against the real provider API.
    // Credits (marks completed) only once, and only when the provider confirms.
    async function reconcileTx(tx: any): Promise<{ id: string; from: string; to: string; provider_status: string | null }> {
      if (tx.status !== "pending") {
        return { id: tx.id, from: tx.status, to: tx.status, provider_status: null };
      }

      let providerStatus: string | null = null;

      if (tx.provider_payment_id) {
        const resp = await fetch(`${NP_API}/payment/${encodeURIComponent(tx.provider_payment_id)}`, {
          headers: { "x-api-key": apiKey },
        });
        const data = await resp.json().catch(() => ({}));
        if (resp.ok && data?.payment_status) {
          if (String(data.order_id || "") !== String(tx.reference || "") || !matchesExpectedQuote(data, tx)) {
            console.error("NOWPayments reconciliation quote mismatch", { reference: tx.reference });
            return { id: tx.id, from: "pending", to: "pending", provider_status: "quote mismatch" };
          }
          providerStatus = String(data.payment_status);
        }
      } else if (tx.reference) {
        // Legacy rows: no payment id was stored, so look the deposit up by our
        // order id in the provider's payment list and backfill the handle.
        try {
          const listResp = await fetch(
            `${NP_API}/payment/?limit=500&page=0&orderId=${encodeURIComponent(tx.reference)}`,
            { headers: { "x-api-key": apiKey } },
          );
          const list = await listResp.json().catch(() => ({}));
          const match = (list?.data || []).find((p: any) => String(p.order_id) === String(tx.reference));
          if (match?.payment_id) {
            if (!matchesExpectedQuote(match, tx)) {
              console.error("NOWPayments reconciliation quote mismatch", { reference: tx.reference });
              return { id: tx.id, from: "pending", to: "pending", provider_status: "quote mismatch" };
            }
            await supabase.from("transactions")
              .update({ provider_payment_id: String(match.payment_id) })
              .eq("id", tx.id);
            if (match.payment_status) providerStatus = String(match.payment_status);
          }
        } catch (_) { /* non-fatal */ }
      }


      if (!providerStatus) {
        // Legacy rows created before the payment id was stored, or an invoice the
        // user never opened. Nothing was ever credited, so once the provider
        // payment window (24h) has long passed we close it out as expired.
        const ageHours = (Date.now() - new Date(tx.created_at).getTime()) / 36e5;
        if (ageHours > 24) {
          await supabase.from("transactions")
            .update({ status: "failed", description: `${tx.description} - expired, no payment received` })
            .eq("id", tx.id).eq("status", "pending");
          return { id: tx.id, from: "pending", to: "failed", provider_status: "expired (unverifiable)" };
        }
        return { id: tx.id, from: "pending", to: "pending", provider_status: null };
      }

      const next = mapStatus(providerStatus);
      if (next === "pending") return { id: tx.id, from: "pending", to: "pending", provider_status: providerStatus };

      // Guarded by `.eq("status","pending")` so a concurrent IPN can never
      // double-credit the same deposit.
      await supabase.from("transactions").update({ status: next }).eq("id", tx.id).eq("status", "pending");
      return { id: tx.id, from: "pending", to: next, provider_status: providerStatus };
    }

    if (action === "reconcile") {
      const isAdmin = await supabase
        .from("user_roles").select("id").eq("user_id", user.id).eq("role", "admin").maybeSingle()
        .then((r) => !!r.data);
      const all = body.scope === "all" && isAdmin;

      let q = supabase.from("transactions")
        .select("id, user_id, status, description, reference, provider_payment_id, provider_expected_amount, provider_expected_currency, created_at, amount")
        .eq("method", "crypto").eq("status", "pending")
        .order("created_at", { ascending: false }).limit(200);
      if (!all) q = q.eq("user_id", user.id);

      const { data: pending, error: pErr } = await q;
      if (pErr) return json({ error: "Could not load pending deposits" }, 500);

      const results = [];
      for (const tx of pending || []) results.push(await reconcileTx(tx));
      return json({
        checked: results.length,
        credited: results.filter((r) => r.to === "completed").length,
        failed: results.filter((r) => r.to === "failed").length,
        still_pending: results.filter((r) => r.to === "pending").length,
        results,
      });
    }


    if (action === "currencies") {
      const resp = await fetch(`${NP_API}/merchant/coins`, { headers: { "x-api-key": apiKey } });
      const data = await resp.json();
      let list: string[] = data?.selectedCurrencies || [];
      if (!list.length) {
        const all = await fetch(`${NP_API}/currencies`, { headers: { "x-api-key": apiKey } });
        const allData = await all.json();
        list = allData?.currencies || [];
      }
      return json({ currencies: list.map((c: string) => c.toLowerCase()) });
    }

    if (action === "rate") {
      return json({ usd_to_ngn: await getRate() });
    }

    // Returns the live NGN rate plus the real minimum deposit for a coin, in USD and NGN.
    if (action === "estimate") {
      const payCurrency = String(body.pay_currency || "").toLowerCase();
      if (!payCurrency) return json({ error: "pay_currency required" }, 400);
      const rate = await getRate();
      const amountNgn = Number(body.amount) || 0;
      const amountUsd = amountNgn ? Math.round((amountNgn / rate) * 100) / 100 : 0;

      const { minUsd, minCrypto } = await getCoinMinimum(payCurrency, rate);
      return json({
        usd_to_ngn: rate,
        amount_usd: amountUsd,
        min_amount: minCrypto,
        min_amount_usd: minUsd,
        min_amount_ngn: minUsd ? Math.ceil((minUsd * rate) / 100) * 100 : null,
      });
    }

    // Resolve the provider minimum in the same USD -> coin pair used to create
    // payments. Asking coin -> coin returns a crypto-denominated minimum and can
    // incorrectly make the UI advertise the $2 fallback.
    async function getCoinMinimum(payCurrency: string, rate: number) {
      let minCrypto: number | null = null;
      let minUsd: number | null = null;
      try {
        const minResp = await fetch(
          `${NP_API}/min-amount?currency_from=usd&currency_to=${encodeURIComponent(payCurrency)}&fiat_equivalent=usd`,
          { headers: { "x-api-key": apiKey } },
        );
        const min = await minResp.json();
        // currency_from is USD, therefore min_amount itself is the USD floor.
        const providerMinUsd = Number(min?.min_amount);
        const fiat = Number(min?.fiat_equivalent);
        if (minResp.ok && isFinite(providerMinUsd) && providerMinUsd > 0) {
          minUsd = providerMinUsd;
        } else if (minResp.ok && isFinite(fiat) && fiat > 0) {
          minUsd = fiat;
        } else {
          console.error("NOWPayments minimum lookup error:", min);
        }
      } catch (_) { /* non-fatal */ }
      // Add enough headroom for provider quote movement and cent rounding.
      if (minUsd && isFinite(minUsd)) minUsd = Math.ceil(minUsd * 1.15 * 100) / 100;
      if (!minUsd || minUsd < 2) minUsd = 2;
      return { minUsd, minCrypto, rate };
    }

    if (action === "create_payment") {
      const amountNgn = Number(body.amount);
      const payCurrency = String(body.pay_currency || "").toLowerCase();
      if (!amountNgn || isNaN(amountNgn)) return json({ error: "Invalid amount" }, 400);
      if (amountNgn > 20000000) return json({ error: "Amount too large" }, 400);
      if (!payCurrency) return json({ error: "Select a coin and network" }, 400);

      const rate = await getRate();
      const amountUsd = Math.round((amountNgn / rate) * 100) / 100;
      const orderId = `NP-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;

      // Pre-check the provider minimum so users get a clear message instead of a raw API failure.
      const { minUsd } = await getCoinMinimum(payCurrency, rate);
      if (amountUsd < minUsd) {
        const minNgn = Math.ceil((minUsd * rate) / 100) * 100;
        return json({
          error: `Minimum deposit for ${payCurrency.toUpperCase()} is $${minUsd.toFixed(2)} (about ₦${minNgn.toLocaleString()}). Increase the amount or pick another coin.`,
          min_amount_usd: minUsd,
          min_amount_ngn: minNgn,
        }, 400);
      }

      const resp = await fetch(`${NP_API}/payment`, {
        method: "POST",
        headers: { "x-api-key": apiKey, "Content-Type": "application/json" },
        body: JSON.stringify({
          price_amount: amountUsd,
          price_currency: "usd",
          pay_currency: payCurrency,
          order_id: orderId,
          order_description: `ViralPeak wallet deposit (₦${amountNgn.toLocaleString()})`,
          ipn_callback_url: `${supabaseUrl}/functions/v1/nowpayments-payment`,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data?.pay_address) {
        console.error("NOWPayments payment error:", data);
        const msg = data?.message || data?.error ||
          (resp.status === 401 || resp.status === 403
            ? "Crypto provider rejected the API key. Check the NOWPayments API key."
            : "Could not create crypto payment");
        return json({ error: typeof msg === "string" ? msg : JSON.stringify(msg) }, 400);
      }

      const { error: txErr } = await supabase.from("transactions").insert({
        user_id: user.id,
        type: "deposit",
        amount: amountNgn,
        method: "crypto",
        status: "pending",
        description: `Crypto deposit via NOWPayments ($${amountUsd} in ${payCurrency.toUpperCase()})`,
        reference: orderId,
        provider_payment_id: String(data.payment_id),
        provider_expected_amount: amountUsd,
        provider_expected_currency: "usd",
      });
      if (txErr) {
        console.error("Pending crypto tx error:", txErr);
        return json({ error: "Could not record deposit" }, 500);
      }

      return json({
        payment_id: String(data.payment_id),
        order_id: orderId,
        pay_address: data.pay_address,
        pay_amount: data.pay_amount,
        pay_currency: String(data.pay_currency || payCurrency).toUpperCase(),
        network: data.network || null,
        payin_extra_id: data.payin_extra_id || null,
        amount_usd: amountUsd,
        amount_ngn: amountNgn,
        expiration: data.expiration_estimate_date || null,
      });
    }

    if (action === "payment_status") {
      const paymentId = String(body.payment_id || "").trim();
      if (!paymentId) return json({ error: "payment_id required" }, 400);
      const resp = await fetch(`${NP_API}/payment/${encodeURIComponent(paymentId)}`, {
        headers: { "x-api-key": apiKey },
      });
      const data = await resp.json();
      if (!resp.ok) return json({ error: data?.message || "Could not fetch status" }, 400);

      const status = String(data.payment_status || "");
      const orderId = String(data.order_id || "");
      if (orderId) {
        const { data: tx } = await supabase
          .from("transactions").select("id, status, user_id, provider_payment_id, provider_expected_amount, provider_expected_currency").eq("reference", orderId).maybeSingle();
        if (tx && tx.user_id === user.id) {
          if (tx.provider_payment_id && tx.provider_payment_id !== paymentId) {
            return json({ error: "Payment does not match this deposit" }, 403);
          }
          if (
            tx.provider_expected_amount != null &&
            (Math.round(Number(data.price_amount) * 100) !== Math.round(Number(tx.provider_expected_amount) * 100) ||
              String(data.price_currency || "").toLowerCase() !== String(tx.provider_expected_currency || "usd").toLowerCase())
          ) {
            return json({ error: "Payment amount or currency did not match the deposit" }, 400);
          }
          if (!tx.provider_payment_id) {
            await supabase.from("transactions").update({ provider_payment_id: paymentId }).eq("id", tx.id);
          }
          const next = mapStatus(status);
          if (next !== "pending" && tx.status === "pending") {
            await supabase.from("transactions").update({ status: next }).eq("id", tx.id).eq("status", "pending");
          }
        }
      }
      return json({
        payment_status: status,
        actually_paid: data.actually_paid ?? 0,
        pay_amount: data.pay_amount ?? null,
      });
    }

    if (action === "create_invoice") {
      const amountNgn = Number(body.amount);
      if (!amountNgn || isNaN(amountNgn)) return json({ error: "Invalid amount" }, 400);
      if (amountNgn > 20000000) return json({ error: "Amount too large" }, 400);

      const { data: rateRow } = await supabase
        .from("site_settings").select("value").eq("key", "exchange_rate").maybeSingle();
      const rate = Number(rateRow?.value?.usd_to_ngn) || 1600;
      const amountUsd = Math.round((amountNgn / rate) * 100) / 100;
      if (amountUsd < 2) {
        const minNgn = Math.ceil((2 * rate) / 100) * 100;
        return json({ error: `Minimum crypto deposit is $2 (about ₦${minNgn.toLocaleString()})` }, 400);
      }

      const orderId = `NP-${Date.now()}-${crypto.randomUUID().slice(0, 8)}`;
      let origin = "https://viralpeak.org";
      try {
        const requestedOrigin = new URL(String(body.origin || ""));
        if (["viralpeak.org", "www.viralpeak.org"].includes(requestedOrigin.hostname.toLowerCase()) && requestedOrigin.protocol === "https:") {
          origin = requestedOrigin.origin;
        }
      } catch {
        // Ignore invalid or untrusted redirect origins.
      }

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
        provider_payment_id: data.id ? String(data.id) : null,
        provider_expected_amount: amountUsd,
        provider_expected_currency: "usd",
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
