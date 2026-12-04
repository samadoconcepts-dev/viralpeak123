import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-paystack-signature, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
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
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!PAYSTACK_SECRET_KEY) return json({ error: "PAYSTACK_SECRET_KEY not configured" }, 500);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, supabaseServiceKey);

  // Verify a reference directly with Paystack and settle the matching transaction.
  // Idempotent: crediting only ever happens on a row still marked pending.
  async function settleReference(reference: string) {
    const psResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` } },
    );
    const psData = await psResponse.json();
    if (!psResponse.ok || !psData?.data) {
      return { ok: false as const, status: "unknown", error: psData?.message || "Verification failed" };
    }

    const txStatus = String(psData.data.status || ""); // success | failed | abandoned | ongoing | pending
    const amountKobo = Number(psData.data.amount);
    const currency = String(psData.data.currency || "").toUpperCase();
    const amountPaid = Number.isFinite(amountKobo) ? amountKobo / 100 : 0;
    const channel = psData.data.channel || "card";

    const { data: tx } = await admin
      .from("transactions")
      .select("id, status, user_id, amount")
      .eq("reference", reference)
      .maybeSingle();

    if (!tx) return { ok: true as const, status: txStatus, credited: false, note: "No matching transaction" };
    if (tx.status === "completed") {
      return { ok: true as const, status: txStatus, credited: false, note: "Already credited", user_id: tx.user_id, amount: tx.amount };
    }

    if (txStatus === "success") {
      // Never settle a deposit unless the provider confirms the expected NGN
      // amount. A mismatched payment stays pending for investigation/refund.
      if (currency !== "NGN" || amountPaid <= 0 || Math.round(amountPaid * 100) !== Math.round(Number(tx.amount) * 100)) {
        console.error("Paystack payment amount/currency mismatch", {
          reference,
          expectedAmount: tx.amount,
          amountPaid,
          currency,
        });
        return { ok: false as const, status: "mismatch", error: "Payment amount or currency did not match the deposit" };
      }
      // Conditional update on status='pending' makes double crediting impossible.
      const { data: updated } = await admin
        .from("transactions")
        .update({
          status: "completed",
          description: `Paystack deposit via ${channel}`,
        })
        .eq("id", tx.id)
        .eq("status", "pending")
        .select("id");
      return {
        ok: true as const,
        status: "success",
        credited: !!(updated && updated.length),
        amount: Number(tx.amount),
        user_id: tx.user_id,
      };
    }

    if (txStatus === "failed" || txStatus === "abandoned" || txStatus === "reversed") {
      await admin
        .from("transactions")
        .update({ status: "failed", description: `Paystack deposit ${txStatus}` })
        .eq("id", tx.id)
        .eq("status", "pending");
      return { ok: true as const, status: txStatus, credited: false, user_id: tx.user_id };
    }

    // ongoing / pending / queued -> leave untouched
    return { ok: true as const, status: txStatus, credited: false, user_id: tx.user_id };
  }

  try {
    const rawBody = await req.text();

    // ===== PAYSTACK WEBHOOK (signed, unauthenticated) =====
    const signature = req.headers.get("x-paystack-signature");
    if (signature) {
      const expected = await hmacSha512Hex(PAYSTACK_SECRET_KEY, rawBody);
      if (!timingSafeEqual(signature.toLowerCase(), expected.toLowerCase())) {
        console.error("Paystack webhook signature mismatch");
        return json({ error: "Invalid signature" }, 401);
      }
      let event: any = {};
      try { event = rawBody ? JSON.parse(rawBody) : {}; } catch { event = {}; }
      const reference = String(event?.data?.reference || "");
      if (!reference) return json({ received: true, note: "No reference" });

      // Always re-verify with Paystack rather than trusting webhook payload amounts.
      const result = await settleReference(reference);
      console.log("Paystack webhook", event?.event, reference, JSON.stringify(result));
      return json({ received: true });
    }

    let body: any = {};
    try { body = rawBody ? JSON.parse(rawBody) : {}; } catch { body = {}; }
    const action = String(body.action || "");

    // ===== AUTHENTICATED USER ACTIONS =====
    const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
    // Service-role calls (backend maintenance jobs) may run reconciliation for everyone.
    const isServiceCall = !!token && token === supabaseServiceKey;
    const { data: { user } } = isServiceCall
      ? { data: { user: null as any } }
      : await admin.auth.getUser(token);
    if (!user && !isServiceCall) return json({ error: "Unauthorized" }, 401);


    if (action === "initialize") {
      if (!user) return json({ error: "Unauthorized" }, 401);
      const { amount, email } = body;
      if (!amount || amount < 10000) return json({ error: "Minimum deposit is ₦100" }, 400);


      const reference = `BZP-${user.id.slice(0, 8)}-${Date.now()}`;

      const psResponse = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email || user.email,
          amount,
          reference,
          currency: "NGN",
          callback_url: body.callback_url,
        }),
      });

      const psData = await psResponse.json();
      if (!psResponse.ok || !psData.status) {
        console.error("Paystack init error:", psData);
        return json({ error: psData.message || "Failed to initialize payment" }, 400);
      }

      await admin.from("transactions").insert({
        user_id: user.id,
        type: "deposit",
        amount: amount / 100,
        method: "paystack",
        status: "pending",
        description: "Paystack deposit (pending)",
        reference,
      });

      return json({
        authorization_url: psData.data.authorization_url,
        access_code: psData.data.access_code,
        reference: psData.data.reference,
      });
    }

    if (action === "verify") {
      const reference = String(body.reference || "");
      if (!reference) return json({ error: "Reference is required" }, 400);

      const { data: owner } = await admin
        .from("transactions").select("user_id").eq("reference", reference).maybeSingle();
      if (user && owner && owner.user_id !== user.id) return json({ error: "Unauthorized" }, 403);

      const result = await settleReference(reference);
      if (!result.ok) return json({ error: result.error }, 400);
      return json({ status: result.status, amount: (result as any).amount ?? 0, credited: (result as any).credited ?? false });
    }

    // Re-check every pending Paystack deposit belonging to the caller (or all, for admins).
    if (action === "reconcile") {
      let isAdmin = isServiceCall;
      if (user) {
        const { data } = await admin.rpc("has_role", { _user_id: user.id, _role: "admin" });
        isAdmin = isAdmin || !!data;
      }
      let q = admin
        .from("transactions")
        .select("reference")
        .eq("type", "deposit")
        .eq("method", "paystack")
        .eq("status", "pending")
        .not("reference", "is", null)
        .order("created_at", { ascending: false })
        .limit(200);
      if (!isAdmin && user) q = q.eq("user_id", user.id);


      const { data: pending } = await q;
      const results: any[] = [];
      for (const row of pending ?? []) {
        const r = await settleReference(String(row.reference));
        results.push({ reference: row.reference, ...r });
      }
      return json({
        checked: results.length,
        credited: results.filter((r) => r.credited).length,
        failed: results.filter((r) => ["failed", "abandoned", "reversed"].includes(r.status)).length,
        results,
      });
    }

    return json({ error: "Invalid action" }, 400);
  } catch (e) {
    console.error("paystack-payment error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
