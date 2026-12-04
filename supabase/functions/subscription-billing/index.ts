import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

const PS_API = "https://api.paystack.co";
const ANNUAL_DISCOUNT = 0.2; // 20% off, matches the public pricing page toggle

function periodEnd(from: Date, billingPeriod: string): string {
  const d = new Date(from);
  if (billingPeriod === "annual") d.setFullYear(d.getFullYear() + 1);
  else d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey);

  const psFetch = (path: string, init?: RequestInit) =>
    fetch(`${PS_API}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
        "Content-Type": "application/json",
        ...(init?.headers || {}),
      },
    });

  // Expire anything past its period, and attempt renewal when the customer opted in.
  async function sweep(userId?: string) {
    let q = admin
      .from("subscriptions")
      .select("*")
      .eq("status", "active")
      .lt("current_period_end", new Date().toISOString())
      .limit(200);
    if (userId) q = q.eq("user_id", userId);
    const { data: due } = await q;

    const results: any[] = [];
    for (const sub of due ?? []) {
      let renewed = false;
      if (sub.auto_renew && PAYSTACK_SECRET_KEY) {
        renewed = await tryRenew(sub);
      }
      if (!renewed) {
        await admin
          .from("subscriptions")
          .update({ status: "expired" })
          .eq("id", sub.id)
          .eq("status", "active");
      }
      results.push({ id: sub.id, plan: sub.plan_name, renewed });
    }
    return results;
  }

  async function tryRenew(sub: any): Promise<boolean> {
    const { data: auth } = await admin
      .from("subscription_authorizations")
      .select("authorization_code, email")
      .eq("user_id", sub.user_id)
      .eq("provider", "paystack")
      .order("updated_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!auth?.authorization_code || !auth.email) return false;

    const reference = `SUBR-${sub.user_id.slice(0, 8)}-${Date.now()}`;
    const res = await psFetch("/transaction/charge_authorization", {
      method: "POST",
      body: JSON.stringify({
        authorization_code: auth.authorization_code,
        email: auth.email,
        amount: Math.round(Number(sub.amount) * 100),
        currency: "NGN",
        reference,
        metadata: { kind: "subscription_renewal", subscription_id: sub.id },
      }),
    });
    const data = await res.json();
    const ok = res.ok && data?.data?.status === "success";

    await admin.from("transactions").insert({
      user_id: sub.user_id,
      type: "subscription",
      amount: Number(sub.amount),
      method: "paystack",
      status: ok ? "completed" : "failed",
      description: `${sub.plan_name} plan renewal (${sub.billing_period})`,
      reference,
    });

    if (!ok) {
      await admin
        .from("subscriptions")
        .update({ last_error: data?.data?.gateway_response || data?.message || "Renewal charge failed" })
        .eq("id", sub.id);
      return false;
    }

    await admin
      .from("subscriptions")
      .update({
        current_period_end: periodEnd(new Date(), sub.billing_period),
        payment_reference: reference,
        last_error: null,
      })
      .eq("id", sub.id)
      .eq("status", "active");
    return true;
  }

  try {
    const body = await req.json().catch(() => ({} as any));
    const action = String(body.action || "");

    const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") || "";
    const isServiceCall = !!token && token === serviceKey;

    // Service/cron entry point for renewals + expiry.
    if (action === "run_renewals" && isServiceCall) {
      return json({ processed: await sweep() });
    }

    const { data: { user } } = isServiceCall
      ? { data: { user: null as any } }
      : await admin.auth.getUser(token);
    if (!user) return json({ error: "Unauthorized" }, 401);

    if (action === "get") {
      await sweep(user.id);
      const nowIso = new Date().toISOString();
      // Live plan = an active row, or a cancelled row still inside its paid period.
      const { data: live } = await admin
        .from("subscriptions")
        .select("id, plan_id, plan_name, status, billing_period, amount, auto_renew, started_at, current_period_end, cancelled_at, payment_reference, last_error")
        .eq("user_id", user.id)
        .in("status", ["active", "cancelled"])
        .gt("current_period_end", nowIso)
        .order("status", { ascending: true }) // active before cancelled
        .order("current_period_end", { ascending: false })
        .limit(1)
        .maybeSingle();

      const active = live ?? null;


      const { data: history } = await admin
        .from("subscriptions")
        .select("id, plan_name, status, amount, billing_period, created_at, current_period_end")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(10);

      return json({ subscription: active, history: history ?? [] });
    }

    if (action === "checkout") {
      const planId = String(body.plan_id || "");
      const billingPeriod = body.billing_period === "annual" ? "annual" : "monthly";
      const callbackUrl = typeof body.callback_url === "string" ? body.callback_url : undefined;
      if (!planId) return json({ error: "plan_id is required" }, 400);

      const { data: plan } = await admin
        .from("pricing_plans")
        .select("id, name, price, period, is_active")
        .eq("id", planId)
        .maybeSingle();
      if (!plan || !plan.is_active) return json({ error: "Plan not available" }, 404);
      if (plan.period === "custom" && Number(plan.price) <= 0) {
        return json({ error: "This plan is custom priced. Please contact sales." }, 400);
      }

      // Server-side price. Anything sent by the browser is ignored.
      const monthly = Number(plan.price) || 0;
      const amount = billingPeriod === "annual"
        ? Math.round(monthly * 12 * (1 - ANNUAL_DISCOUNT))
        : Math.round(monthly);

      await sweep(user.id);
      const { data: current } = await admin
        .from("subscriptions")
        .select("id, plan_id, plan_name, status, current_period_end")
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle();

      if (current && current.plan_id === planId) {
        return json({ error: `You are already on the ${plan.name} plan.`, already_active: true }, 400);
      }

      // Free plan: activate straight away, no payment needed.
      if (amount <= 0) {
        if (current) {
          await admin.from("subscriptions").update({ status: "expired" }).eq("id", current.id).eq("status", "active");
        }
        const now = new Date();
        const { data: created, error } = await admin
          .from("subscriptions")
          .insert({
            user_id: user.id,
            plan_id: plan.id,
            plan_name: plan.name,
            status: "active",
            billing_period: billingPeriod,
            amount: 0,
            provider: "none",
            auto_renew: false,
            started_at: now.toISOString(),
            current_period_end: periodEnd(now, billingPeriod),
          })
          .select("id")
          .maybeSingle();
        if (error) return json({ error: error.message }, 400);
        return json({ activated: true, subscription_id: created?.id });
      }

      if (!PAYSTACK_SECRET_KEY) return json({ error: "Payments are not configured" }, 500);

      // Drop any stale unpaid attempt so a refresh cannot pile up pending rows.
      await admin
        .from("subscriptions")
        .update({ status: "cancelled", cancelled_at: new Date().toISOString() })
        .eq("user_id", user.id)
        .eq("status", "pending");

      const reference = `SUB-${user.id.slice(0, 8)}-${Date.now()}`;
      const res = await psFetch("/transaction/initialize", {
        method: "POST",
        body: JSON.stringify({
          email: user.email,
          amount: amount * 100,
          reference,
          currency: "NGN",
          callback_url: callbackUrl,
          metadata: { kind: "subscription", plan_id: plan.id, billing_period: billingPeriod },
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.status) {
        return json({ error: data?.message || "Failed to start payment" }, 400);
      }

      await admin.from("subscriptions").insert({
        user_id: user.id,
        plan_id: plan.id,
        plan_name: plan.name,
        status: "pending",
        billing_period: billingPeriod,
        amount,
        provider: "paystack",
        payment_reference: reference,
      });

      await admin.from("transactions").insert({
        user_id: user.id,
        type: "subscription",
        amount,
        method: "paystack",
        status: "pending",
        description: `${plan.name} plan (${billingPeriod}) - pending payment`,
        reference,
      });

      return json({
        authorization_url: data.data.authorization_url,
        reference,
        amount,
      });
    }

    if (action === "verify") {
      const reference = String(body.reference || "");
      if (!reference) return json({ error: "reference is required" }, 400);
      if (!PAYSTACK_SECRET_KEY) return json({ error: "Payments are not configured" }, 500);

      const { data: sub } = await admin
        .from("subscriptions")
        .select("*")
        .eq("payment_reference", reference)
        .maybeSingle();
      if (!sub) return json({ error: "Unknown reference" }, 404);
      if (sub.user_id !== user.id) return json({ error: "Forbidden" }, 403);
      if (sub.status === "active") {
        return json({ status: "active", subscription_id: sub.id, already: true });
      }

      const res = await psFetch(`/transaction/verify/${encodeURIComponent(reference)}`);
      const data = await res.json();
      if (!res.ok || !data?.data) return json({ error: data?.message || "Verification failed" }, 400);

      const psStatus = String(data.data.status || "");
      const amountKobo = Number(data.data.amount);
      const paid = Number.isFinite(amountKobo) ? amountKobo / 100 : 0;
      const currency = String(data.data.currency || "").toUpperCase();

      if (psStatus !== "success") {
        if (["failed", "abandoned", "reversed"].includes(psStatus)) {
          await admin.from("subscriptions")
            .update({ status: "failed", last_error: `Payment ${psStatus}` })
            .eq("id", sub.id).eq("status", "pending");
          await admin.from("transactions")
            .update({ status: "failed", description: `${sub.plan_name} plan payment ${psStatus}` })
            .eq("reference", reference).eq("status", "pending");
        }
        return json({ status: psStatus, activated: false });
      }

      // Require an exact NGN payment before activating a plan. The payment
      // reference is unique to this pending subscription, so mismatches stay
      // pending for support to reconcile instead of granting unpaid access.
      if (
        currency !== "NGN" ||
        !Number.isFinite(amountKobo) ||
        Math.round(amountKobo) !== Math.round(Number(sub.amount) * 100)
      ) {
        console.error("Subscription payment amount/currency mismatch", {
          reference,
          expectedAmount: sub.amount,
          paid,
          currency,
        });
        return json({ status: "payment_mismatch", activated: false });
      }

      // Retire the previous plan first, so the one-active-subscription rule holds.
      await admin
        .from("subscriptions")
        .update({ status: "expired" })
        .eq("user_id", user.id)
        .eq("status", "active");

      const now = new Date();
      const { data: activated } = await admin
        .from("subscriptions")
        .update({
          status: "active",
          started_at: now.toISOString(),
          current_period_end: periodEnd(now, sub.billing_period),
          last_error: null,
        })
        .eq("id", sub.id)
        .eq("status", "pending")
        .select("id");

      await admin
        .from("transactions")
        .update({
          status: "completed",
          description: `${sub.plan_name} plan (${sub.billing_period}) subscription`,
        })
        .eq("reference", reference)
        .eq("status", "pending");

      // Keep the card token for automatic renewals.
      const auth = data.data.authorization;
      if (auth?.authorization_code && auth?.reusable) {
        await admin.from("subscription_authorizations").upsert({
          user_id: user.id,
          provider: "paystack",
          authorization_code: auth.authorization_code,
          email: data.data.customer?.email || user.email,
          last4: auth.last4 ?? null,
          card_brand: auth.brand ?? null,
        }, { onConflict: "user_id,provider,authorization_code" });
      }

      return json({
        status: "active",
        activated: !!(activated && activated.length),
        subscription_id: sub.id,
        plan: sub.plan_name,
      });
    }

    // Re-check anything still unpaid for this customer (called on dashboard load).
    if (action === "reconcile") {
      const { data: pending } = await admin
        .from("subscriptions")
        .select("payment_reference")
        .eq("user_id", user.id)
        .eq("status", "pending")
        .not("payment_reference", "is", null)
        .limit(20);

      const out: any[] = [];
      for (const row of pending ?? []) {
        const r = await fetch(req.url, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ action: "verify", reference: row.payment_reference }),
        }).then((x) => x.json()).catch(() => null);
        out.push({ reference: row.payment_reference, ...(r || {}) });
      }
      await sweep(user.id);
      return json({ checked: out.length, results: out });
    }

    if (action === "cancel") {
      const { data: current } = await admin
        .from("subscriptions")
        .select("id")
        .eq("user_id", user.id)
        .eq("status", "active")
        .maybeSingle();
      if (!current) return json({ error: "No active subscription" }, 404);
      await admin
        .from("subscriptions")
        .update({ status: "cancelled", auto_renew: false, cancelled_at: new Date().toISOString() })
        .eq("id", current.id)
        .eq("status", "active");
      return json({ cancelled: true });
    }

    return json({ error: "Invalid action" }, 400);
  } catch (e) {
    console.error("subscription-billing error:", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
