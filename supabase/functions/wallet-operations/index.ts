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

    if (action === "withdraw") {
      return await handleWithdraw(supabase, user, body);
    }

    if (action === "place_order") {
      return await handlePlaceOrder(supabase, user, body, supabaseUrl, serviceKey, authHeader);
    }

    return jsonResponse({ error: "Invalid action" }, 400);
  } catch (e) {
    console.error("wallet-operations error:", e);
    return jsonResponse({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});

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

  const balance = await getBalance(supabase, user.id);
  if (amount > balance) {
    return jsonResponse({ error: "Insufficient balance" }, 400);
  }

  const { error } = await supabase.from("transactions").insert({
    user_id: user.id,
    type: "withdraw",
    amount: -amount,
    method: "bank_transfer",
    status: "pending",
    description: `Withdrawal to ${bank} (${account})${note ? ` - ${note}` : ""}`,
    reference: `WD-${Date.now()}`,
  });

  if (error) {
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

async function handlePlaceOrder(supabase: any, user: any, body: any, supabaseUrl: string, serviceKey: string, authHeader?: string | null) {
  const { service, service_id, platform, link, quantity, cost } = body;

  if (!service || typeof service !== "string" || service.length > 200) {
    return jsonResponse({ error: "Invalid service" }, 400);
  }
  if (!link || typeof link !== "string" || link.length > 2000) {
    return jsonResponse({ error: "Invalid link" }, 400);
  }
  const qty = Number(quantity);
  const orderCost = Number(cost);
  if (!qty || qty < 1 || qty > 1000000) {
    return jsonResponse({ error: "Invalid quantity" }, 400);
  }
  if (!orderCost || orderCost < 0 || orderCost > 10000000) {
    return jsonResponse({ error: "Invalid cost" }, 400);
  }

  // Verify balance server-side
  const balance = await getBalance(supabase, user.id);
  if (orderCost > balance) {
    return jsonResponse({ error: "Insufficient balance" }, 400);
  }

  // Verify service exists and recalculate cost server-side
  let verifiedServiceId = service_id;
  if (service_id) {
    const { data: svc } = await supabase
      .from("services")
      .select("id, name, price, min_order, max_order")
      .eq("id", service_id)
      .eq("is_active", true)
      .single();

    if (svc) {
      const serverCost = svc.price * (qty / 1000);
      // Allow small rounding difference
      if (Math.abs(serverCost - orderCost) > 1) {
        return jsonResponse({ error: "Price mismatch. Please refresh and try again." }, 400);
      }
      if (qty < svc.min_order || qty > svc.max_order) {
        return jsonResponse({ error: `Quantity must be between ${svc.min_order} and ${svc.max_order}` }, 400);
      }
      verifiedServiceId = svc.id;
    }
  }

  // Create spend transaction
  const { error: txError } = await supabase.from("transactions").insert({
    user_id: user.id,
    type: "spend",
    amount: orderCost,
    method: "wallet",
    status: "completed",
    description: `Order: ${service} (${qty} units)`,
    reference: `ORD-${Date.now()}`,
  });

  if (txError) {
    console.error("Spend tx error:", txError);
    return jsonResponse({ error: "Payment failed" }, 500);
  }

  // Create order
  const { data: orderData, error: orderError } = await supabase.from("orders").insert({
    user_id: user.id,
    service,
    platform: platform || "instagram",
    link,
    quantity: qty,
    cost: orderCost,
  }).select().single();

  if (orderError) {
    console.error("Order insert error:", orderError);
    return jsonResponse({ error: "Order creation failed" }, 500);
  }

  // Auto-route to provider
  let routed = false;
  let routeProvider = "";
  if (verifiedServiceId) {
    try {
      const routeResp = await fetch(`${supabaseUrl}/functions/v1/smm-order-route`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: authHeader || `Bearer ${serviceKey}`,
        },
        body: JSON.stringify({
          action: "place_order",
          order_id: orderData.id,
          service_id: verifiedServiceId,
          link,
          quantity: qty,
        }),
      });
      const routeData = await routeResp.json();
      if (routeData?.routed) {
        routed = true;
        routeProvider = routeData.provider || "";
        // Update order status to processing
        await supabase.from("orders").update({ status: "processing" }).eq("id", orderData.id);
      }
    } catch (routeErr) {
      console.error("Auto-route failed:", routeErr);
    }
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
        .like("user_id", `${profile.referred_by}%`)
        .limit(1)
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
    const routeFailureMessage = verifiedServiceId
      ? "Order could not be sent to a provider. Your wallet has been refunded."
      : "No active provider mapping found for this service. Your wallet has been refunded.";

    await refundFailedOrder(supabase, user.id, orderData.id, orderCost, service, routeFailureMessage);
    return jsonResponse({ error: routeFailureMessage, order: orderData, routed: false }, 502);
  }

  return jsonResponse({ success: true, order: orderData, routed, provider: routeProvider });
}
