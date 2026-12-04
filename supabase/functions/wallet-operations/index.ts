import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

function jsonResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

  try {
    const { action, ...body } = await req.json();

    // Authenticate user
    const authHeader = req.headers.get("authorization");
    const anonClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader || "" } },
    });
    const { data: { user }, error: authError } = await anonClient.auth.getUser();
    if (authError || !user) {
      return jsonResponse({ error: "Unauthorized" }, 401);
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    if (action === "get_discount") {
      const d = await getVolumeDiscount(supabase, user.id);
      return jsonResponse(d);
    }

    if (action === "withdraw") {
      return await handleWithdraw(supabase, user, body);
    }

    if (action === "place_order") {
      return await handlePlaceOrder(supabase, user, body, supabaseUrl, serviceKey);
    }

    if (action === "admin_adjust_balance") {
      return await handleAdminAdjustBalance(supabase, user, body);
    }

    if (action === "admin_refund_order") {
      return await handleAdminRefundOrder(supabase, user, body);
    }

    if (action === "admin_get_user_balance") {
      return await handleAdminGetUserBalance(supabase, user, body);
    }

    if (action === "admin_list_user_balances") {
      return await handleAdminListUserBalances(supabase, user);
    }

    return jsonResponse({ error: "Invalid action" }, 400);
  } catch (e) {
    console.error("wallet-operations error:", e);
    return jsonResponse({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});

// --- VOLUME DISCOUNT (server-side, based on last 30 days of completed spend) ---
async function getVolumeDiscount(
  supabase: any,
  userId: string,
): Promise<{ spend_30d: number; label: string; discount_percent: number }> {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  const { data: spendTx } = await supabase
    .from("transactions")
    .select("amount")
    .eq("user_id", userId)
    .eq("type", "spend")
    .eq("status", "completed")
    .gte("created_at", since);

  const spend = (spendTx || []).reduce(
    (sum: number, t: any) => sum + Math.abs(Number(t.amount) || 0),
    0,
  );

  const { data: tiers } = await supabase
    .from("volume_discount_tiers")
    .select("label, min_spend, max_spend, discount_percent")
    .eq("is_active", true)
    .order("min_spend", { ascending: false });

  const tier = (tiers || []).find((t: any) =>
    spend >= Number(t.min_spend) &&
    (t.max_spend === null || t.max_spend === undefined || spend < Number(t.max_spend))
  );

  return {
    spend_30d: spend,
    label: tier?.label ?? "Standard",
    discount_percent: Number(tier?.discount_percent ?? 0),
  };
}

async function getBalance(supabase: any, userId: string): Promise<number> {
  const { data: txns } = await supabase
    .from("transactions")
    .select("type, amount, status")
    .eq("user_id", userId);

  if (!txns) return 0;

  const deposits = txns
    .filter((t: any) => t.type === "deposit" && t.status === "completed")
    .reduce((sum: number, t: any) => sum + Number(t.amount), 0);

  const spent = txns
    .filter((t: any) => (t.type === "spend" || t.type === "withdraw") && t.status === "completed")
    .reduce((sum: number, t: any) => sum + Math.abs(Number(t.amount)), 0);

  const pendingWithdrawals = txns
    .filter((t: any) => t.type === "withdraw" && t.status === "pending")
    .reduce((sum: number, t: any) => sum + Math.abs(Number(t.amount)), 0);

  return deposits - spent - pendingWithdrawals;
}

async function debitWallet(
  supabase: any,
  userId: string,
  amount: number,
  type: "spend" | "withdraw",
  method: string,
  description: string,
  reference: string,
  status: "completed" | "pending" = "completed",
) {
  const { data, error } = await supabase.rpc("debit_wallet", {
    _user_id: userId,
    _amount: amount,
    _type: type,
    _method: method,
    _description: description,
    _reference: reference,
    _status: status,
  });
  if (error) throw error;
  const result = Array.isArray(data) ? data[0] : data;
  return { success: result?.success === true, balance: Number(result?.balance ?? 0) };
}

async function getExchangeRate(supabase: any): Promise<number> {
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "exchange_rate")
    .single();
  return data?.value?.usd_to_ngn || 1600;
}

async function handleWithdraw(supabase: any, user: any, body: any) {
  const amount = Number(body.amount);
  const bank = String(body.bank || "").trim().slice(0, 100);
  const account = String(body.account || "").trim();
  const note = String(body.note || "").trim().slice(0, 500);

  if (!amount || isNaN(amount) || amount < 16000) {
    return jsonResponse({ error: "Minimum withdrawal is ₦16,000" }, 400);
  }
  if (!bank) {
    return jsonResponse({ error: "Bank name required" }, 400);
  }
  if (!account || !/^\d{10}$/.test(account)) {
    return jsonResponse({ error: "Valid 10-digit account number required" }, 400);
  }

  try {
    const result = await debitWallet(
      supabase, user.id, amount, "withdraw", "bank_transfer",
      `Withdrawal to ${bank} (${account})${note ? ` - ${note}` : ""}`,
      `WD-${crypto.randomUUID()}`, "pending",
    );
    if (!result.success) return jsonResponse({ error: "Insufficient balance" }, 400);
  } catch (error) {
    console.error("Withdraw insert error:", error);
    return jsonResponse({ error: "Failed to submit withdrawal" }, 500);
  }

  return jsonResponse({ success: true, message: "Withdrawal request submitted" });
}

async function refundFailedOrder(
  supabase: any,
  userId: string,
  orderId: string,
  amount: number,
  service: string,
  reason: string,
) {
  const refundReference = `RFD-${orderId}`;

  const { data: existingRefund } = await supabase
    .from("transactions")
    .select("id")
    .eq("reference", refundReference)
    .limit(1);

  if (!existingRefund || existingRefund.length === 0) {
    await supabase.from("transactions").insert({
      user_id: userId,
      type: "deposit",
      amount,
      method: "wallet_refund",
      status: "completed",
      description: `Refund for failed order: ${service}`,
      reference: refundReference,
    });
  }

  await supabase.from("orders").update({ status: "failed" }).eq("id", orderId);
  console.error("Order routing refunded:", reason);
}

async function handlePlaceOrder(supabase: any, user: any, body: any, supabaseUrl: string, serviceKey: string) {
  const { service, service_id, platform, link, quantity } = body;
  const commentsRaw = typeof body.comments === "string" ? body.comments : "";
  // We intentionally IGNORE the client-sent `cost` — we recalculate server-side

  if (!service || typeof service !== "string" || service.length > 200) {
    return jsonResponse({ error: "Invalid service" }, 400);
  }
  if (!link || typeof link !== "string" || link.length > 2000) {
    return jsonResponse({ error: "Invalid link" }, 400);
  }
  const qty = Number(quantity);
  if (!qty || qty < 1 || qty > 10000000) {
    return jsonResponse({ error: "Invalid quantity" }, 400);
  }

  // --- SERVER-SIDE PRICE CALCULATION (never trust frontend) ---
  let verifiedServiceId = service_id;
  let orderCost = 0;

  if (!service_id) {
    return jsonResponse({ error: "Service ID is required" }, 400);
  }

  const { data: svc } = await supabase
    .from("services")
    .select("id, name, price, min_order, max_order")
    .eq("id", service_id)
    .eq("is_active", true)
    .single();

  if (!svc) {
    return jsonResponse({ error: "Service not found or inactive" }, 400);
  }

  // Validate quantity against service min/max
  if (qty < svc.min_order) {
    return jsonResponse({ error: `Minimum order quantity is ${svc.min_order}` }, 400);
  }
  if (qty > svc.max_order) {
    return jsonResponse({ error: `Maximum order quantity is ${svc.max_order}` }, 400);
  }

  // --- CUSTOM COMMENTS / CUSTOM TEXT SERVICES ---
  const needsComments = /custom\s*comment|comment.*custom|\[custom\]|custom\s*(text|mentions?)/i.test(svc.name);
  let commentLines: string[] = [];
  if (needsComments) {
    commentLines = commentsRaw
      .split(/\r?\n/)
      .map((l: string) => l.trim())
      .filter((l: string) => l.length > 0);

    if (commentLines.length === 0) {
      return jsonResponse({ error: "This service requires your comments. Add one comment per line." }, 400);
    }
    if (commentLines.length !== qty) {
      return jsonResponse({
        error: `Quantity must match the number of comments. You entered ${commentLines.length} comment(s) and a quantity of ${qty}.`,
      }, 400);
    }
    if (commentsRaw.length > 20000) {
      return jsonResponse({ error: "Comments are too long (20,000 character limit)." }, 400);
    }
  }

  // Recalculate cost server-side (price is per 1K units)
  orderCost = svc.price * (qty / 1000);
  verifiedServiceId = svc.id;

  // --- VOLUME DISCOUNT (server-side; frontend value is never trusted) ---
  const discount = await getVolumeDiscount(supabase, user.id);
  const listCost = orderCost;
  if (discount.discount_percent > 0) {
    orderCost = Math.round(listCost * (1 - discount.discount_percent / 100) * 100) / 100;
  }


  // --- FULFILMENT CHECK ---
  // A service is only purchasable when it has at least one ACTIVE mapping to an
  // ACTIVE provider. Unmapped / provider-OFF services must never be charged for.
  const { data: routableMappings } = await supabase
    .from("service_mappings")
    .select("provider_price, markup_percent, min_order, max_order, provider:smm_providers!inner(id, name, status)")
    .eq("internal_service_id", verifiedServiceId)
    .eq("is_active", true)
    .eq("smm_providers.status", "active")
    .order("provider_price", { ascending: true });

  const usable = (routableMappings || []).filter((m: any) => {
    const p = Array.isArray(m.provider) ? m.provider[0] : m.provider;
    return p && p.status === "active";
  });

  if (usable.length === 0) {
    return jsonResponse({
      error: "This service is currently unavailable. Please choose another service.",
    }, 400);
  }

  // Provider-level min/max (when known) must also allow this quantity.
  const withinProviderLimits = usable.filter((m: any) =>
    (m.min_order == null || qty >= Number(m.min_order)) &&
    (m.max_order == null || qty <= Number(m.max_order))
  );

  if (withinProviderLimits.length === 0) {
    const mins = usable.map((m: any) => m.min_order).filter((v: any) => v != null);
    const maxs = usable.map((m: any) => m.max_order).filter((v: any) => v != null);
    const lo = mins.length ? Math.min(...mins.map(Number)) : svc.min_order;
    const hi = maxs.length ? Math.max(...maxs.map(Number)) : svc.max_order;
    return jsonResponse({
      error: `Quantity must be between ${lo} and ${hi} for this service.`,
    }, 400);
  }

  // --- PROFIT MARGIN CHECK ---
  const exchangeRate = await getExchangeRate(supabase);
  const mapping = withinProviderLimits[0];
  const apiCostNgn = Number(mapping.provider_price) * (qty / 1000) * exchangeRate;

  if (apiCostNgn >= orderCost) {
    console.error(`LOSS ALERT: Service "${svc.name}" — API cost ₦${apiCostNgn.toFixed(2)} >= selling price ₦${orderCost.toFixed(2)}`);
    return jsonResponse({
      error: "This service is temporarily unavailable due to pricing adjustment. Please try again later or contact support.",
    }, 400);
  }

  // --- BALANCE CHECK ---
  const balance = await getBalance(supabase, user.id);
  if (orderCost > balance) {
    return jsonResponse({
      error: "Insufficient balance",
      required: orderCost,
      available: balance,
      shortfall: orderCost - balance,
    }, 400);
  }

  // --- DUPLICATE CHECK (prevent double-submit within 30s) ---
  const thirtySecsAgo = new Date(Date.now() - 30000).toISOString();
  const { data: recentDupe } = await supabase
    .from("orders")
    .select("id")
    .eq("user_id", user.id)
    .eq("link", link)
    .eq("service", svc.name)
    .eq("quantity", qty)
    .gte("created_at", thirtySecsAgo)
    .limit(1);

  if (recentDupe && recentDupe.length > 0) {
    return jsonResponse({ error: "Duplicate order detected. Please wait before resubmitting." }, 400);
  }

  // Create spend transaction
  const spendReference = `ORD-${crypto.randomUUID()}`;
  let debit: { success: boolean; balance: number };
  try {
    debit = await debitWallet(
      supabase, user.id, orderCost, "spend", "wallet",
      `Order: ${svc.name} (${qty} units)` +
      (discount.discount_percent > 0
        ? ` — ${discount.label} tier ${discount.discount_percent}% off (list ₦${listCost.toFixed(2)})`
        : ""),
      spendReference,
    );
  } catch (txError) {
    console.error("Spend tx error:", txError);
    return jsonResponse({ error: "Payment failed" }, 500);
  }
  if (!debit.success) return jsonResponse({ error: "Insufficient balance" }, 400);

  // Create order
  const { data: orderData, error: orderError } = await supabase.from("orders").insert({
    user_id: user.id,
    service: svc.name,
    platform: platform || "instagram",
    link,
    quantity: qty,
    cost: orderCost,
  }).select().single();

  if (orderError) {
    console.error("Order insert error:", orderError);
    const { error: refundError } = await supabase.from("transactions").insert({
      user_id: user.id,
      type: "deposit",
      amount: orderCost,
      method: "wallet_refund",
      status: "completed",
      description: `Refund for order creation failure: ${svc.name}`,
      reference: `RFD-${spendReference}`,
    });
    if (refundError) console.error("Order creation refund error:", refundError);
    return jsonResponse({ error: "Order creation failed" }, 500);
  }

  // Auto-route to provider
  let routed = false;
  let routeProvider = "";
  try {
    const routeResp = await fetch(`${supabaseUrl}/functions/v1/smm-order-route`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${serviceKey}`,
        "x-internal-service": "wallet-operations",
      },
      body: JSON.stringify({
        action: "place_order",
        order_id: orderData.id,
        service_id: verifiedServiceId,
        link,
        quantity: qty,
        comments: commentLines.length ? commentLines.join("\n") : undefined,
      }),
    });
    const routeData = await routeResp.json();
    if (routeData?.routed && routeData?.external_order_id) {
      routed = true;
      routeProvider = routeData.provider || "";
    }
  } catch (routeErr) {
    console.error("Auto-route failed:", routeErr);
  }

  // Process referral commission
  try {
    const { data: profile } = await supabase
      .from("profiles")
      .select("referred_by")
      .eq("user_id", user.id)
      .single();

    if (profile?.referred_by) {
      const { data: referrerProfile } = await supabase
        .from("profiles")
        .select("user_id")
        .eq("user_id", profile.referred_by)
        .single();

      if (referrerProfile && referrerProfile.user_id !== user.id) {
        const commission = orderCost * 0.10;

        const { data: existingRef } = await supabase
          .from("referrals")
          .select("id")
          .eq("order_id", orderData.id)
          .limit(1);

        if (!existingRef || existingRef.length === 0) {
          await supabase.from("referrals").insert({
            referrer_id: referrerProfile.user_id,
            referred_user_id: user.id,
            order_id: orderData.id,
            commission_amount: commission,
            commission_rate: 0.10,
            status: "completed",
          });

          await supabase.from("transactions").insert({
            user_id: referrerProfile.user_id,
            type: "deposit",
            amount: commission,
            method: "referral",
            status: "completed",
            description: `Referral commission from order`,
            reference: `REF-${Date.now()}`,
          });
        }
      }
    }
  } catch {
    // Non-critical
  }

  if (!routed) {
    const routeFailureMessage = "Order could not be sent to a provider. Your wallet has been refunded.";
    await refundFailedOrder(supabase, user.id, orderData.id, orderCost, svc.name, routeFailureMessage);
    return jsonResponse({ error: routeFailureMessage, order: orderData, routed: false }, 502);
  }

  return jsonResponse({ success: true, order: orderData, routed, provider: routeProvider });
}

// ============= ADMIN HELPERS =============

async function assertAdmin(supabase: any, userId: string): Promise<boolean> {
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  return !!data;
}

async function handleAdminAdjustBalance(supabase: any, user: any, body: any) {
  if (!(await assertAdmin(supabase, user.id))) {
    return jsonResponse({ error: "Forbidden" }, 403);
  }

  const targetUserId = String(body.user_id || "").trim();
  const amount = Number(body.amount);
  const type = body.type === "debit" ? "debit" : "credit";
  const note = String(body.note || "").trim().slice(0, 500);

  if (!targetUserId) return jsonResponse({ error: "user_id required" }, 400);
  if (!amount || isNaN(amount) || amount <= 0) {
    return jsonResponse({ error: "Amount must be greater than 0" }, 400);
  }

  const isCredit = type === "credit";
  const description = `Admin ${isCredit ? "credit" : "debit"}${note ? `: ${note}` : ""}`;
  const reference = `ADM-${type.toUpperCase()}-${crypto.randomUUID()}`;
  let error: any = null;
  if (isCredit) {
    ({ error } = await supabase.from("transactions").insert({
      user_id: targetUserId,
      type: "deposit",
      amount,
      method: "admin_adjustment",
      status: "completed",
      description,
      reference,
    }));
  } else {
    try {
      const debit = await debitWallet(
        supabase, targetUserId, amount, "spend", "admin_adjustment", description, reference,
      );
      if (!debit.success) {
        const bal = await getBalance(supabase, targetUserId);
        return jsonResponse({ error: `Cannot debit more than current balance (₦${bal.toFixed(2)})` }, 400);
      }
    } catch (debitError) {
      error = debitError;
    }
  }

  if (error) {
    console.error("Admin adjust error:", error);
    return jsonResponse({ error: "Failed to adjust balance" }, 500);
  }

  const newBalance = await getBalance(supabase, targetUserId);
  return jsonResponse({ success: true, new_balance: newBalance });
}

async function handleAdminRefundOrder(supabase: any, user: any, body: any) {
  if (!(await assertAdmin(supabase, user.id))) {
    return jsonResponse({ error: "Forbidden" }, 403);
  }

  const orderId = String(body.order_id || "").trim();
  if (!orderId) return jsonResponse({ error: "order_id required" }, 400);

  const { data: order } = await supabase
    .from("orders")
    .select("id, user_id, cost, service, status")
    .eq("id", orderId)
    .single();

  if (!order) return jsonResponse({ error: "Order not found" }, 404);

  const refundReference = `RFD-${orderId}`;
  const { data: existing } = await supabase
    .from("transactions")
    .select("id")
    .eq("reference", refundReference)
    .limit(1);

  if (existing && existing.length > 0) {
    return jsonResponse({ error: "This order has already been refunded" }, 400);
  }

  await supabase.from("transactions").insert({
    user_id: order.user_id,
    type: "deposit",
    amount: Number(order.cost),
    method: "wallet_refund",
    status: "completed",
    description: `Admin refund for order: ${order.service}`,
    reference: refundReference,
  });

  await supabase.from("orders").update({ status: "cancelled" }).eq("id", orderId);

  return jsonResponse({ success: true });
}

async function handleAdminGetUserBalance(supabase: any, user: any, body: any) {
  if (!(await assertAdmin(supabase, user.id))) {
    return jsonResponse({ error: "Forbidden" }, 403);
  }
  const targetUserId = String(body.user_id || "").trim();
  if (!targetUserId) return jsonResponse({ error: "user_id required" }, 400);
  const balance = await getBalance(supabase, targetUserId);
  return jsonResponse({ balance });
}

async function handleAdminListUserBalances(supabase: any, user: any) {
  if (!(await assertAdmin(supabase, user.id))) {
    return jsonResponse({ error: "Forbidden" }, 403);
  }

  const { data: txns } = await supabase
    .from("transactions")
    .select("user_id, type, amount, status");

  const balances: Record<string, number> = {};
  (txns || []).forEach((t: any) => {
    if (t.status !== "completed" && !(t.type === "withdraw" && t.status === "pending")) return;
    const amt = Math.abs(Number(t.amount));
    if (t.type === "deposit" && t.status === "completed") {
      balances[t.user_id] = (balances[t.user_id] || 0) + amt;
    } else if ((t.type === "spend" || t.type === "withdraw") && (t.status === "completed" || (t.type === "withdraw" && t.status === "pending"))) {
      balances[t.user_id] = (balances[t.user_id] || 0) - amt;
    }
  });

  return jsonResponse({ balances });
}
