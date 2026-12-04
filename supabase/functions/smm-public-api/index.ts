import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-api-key, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const apiKeyHeader = req.headers.get("x-api-key") || req.headers.get("authorization")?.replace("Bearer ", "");
    if (!apiKeyHeader) {
      return jsonError("API key required. Pass via x-api-key header or Authorization: Bearer <key>", 401);
    }

    // Validate API key
    const encoder = new TextEncoder();
    const hashBuffer = await crypto.subtle.digest("SHA-256", encoder.encode(apiKeyHeader));
    const hashHex = Array.from(new Uint8Array(hashBuffer)).map(b => b.toString(16).padStart(2, '0')).join('');

    const { data: keyRecord } = await supabase
      .from("user_api_keys")
      .select("*")
      .eq("api_key_hash", hashHex)
      .eq("is_active", true)
      .single();

    if (!keyRecord) {
      return jsonError("Invalid or inactive API key", 401);
    }

    // Claim a daily request slot atomically so concurrent calls cannot reuse
    // the same remaining quota.
    const { data: claimData, error: claimError } = await supabase.rpc("claim_api_key_request", {
      _key_id: keyRecord.id,
    });
    if (claimError) {
      console.error("API rate-limit claim failed:", claimError);
      return jsonError("Could not validate API rate limit", 500);
    }
    const claim = Array.isArray(claimData) ? claimData[0] : claimData;
    if (!claim?.allowed) {
      return jsonError("Rate limit exceeded. Try again tomorrow.", 429);
    }

    const userId = keyRecord.user_id;
    const url = new URL(req.url);
    const path = url.pathname.replace(/^\/smm-public-api\/?/, "").replace(/^v1\/?/, "");
    const method = req.method;

    // ===== GET /services =====
    if (method === "GET" && (path === "services" || path === "")) {
      const { data: services } = await supabase
        .from("services")
        .select("id, name, platform, category, price, unit, min_order, max_order, speed, quality")
        .eq("is_active", true)
        .eq("is_sellable", true)
        .order("sort_order");

      return jsonResponse(services || []);
    }

    // ===== POST /order =====
    if (method === "POST" && path === "order") {
      const body = await req.json();
      const { service, link, quantity } = body;

      if (!service || !link || !quantity) {
        return jsonError("service, link, and quantity are required");
      }

      const { data: svc } = await supabase
        .from("services")
        .select("*")
        .eq("id", service)
        .eq("is_active", true)
        .eq("is_sellable", true)
        .maybeSingle();

      if (!svc) return jsonError("Service not found, inactive, or unavailable from any active provider");

      if (quantity < svc.min_order) {
        return jsonError(`Minimum order quantity is ${svc.min_order}`);
      }
      if (quantity > svc.max_order) {
        return jsonError(`Maximum order quantity is ${svc.max_order}`);
      }

      // Server-side cost calculation (never trust client)
      const cost = svc.price * (quantity / 1000);

      // Profit margin check — prevent loss-making orders
      const { data: rateRow } = await supabase.from("site_settings").select("value").eq("key", "exchange_rate").single();
      const exchangeRate = rateRow?.value?.usd_to_ngn || 1600;

      // Fulfilment check: must have an ACTIVE mapping on an ACTIVE provider
      // whose own min/max allows this quantity.
      const { data: rawMappings } = await supabase
        .from("service_mappings")
        .select("provider_price, min_order, max_order, provider:smm_providers!inner(id, status)")
        .eq("internal_service_id", service)
        .eq("is_active", true)
        .order("provider_price", { ascending: true });

      const usable = (rawMappings || []).filter((m: any) => {
        const p = Array.isArray(m.provider) ? m.provider[0] : m.provider;
        if (!p || p.status !== "active") return false;
        if (m.min_order != null && quantity < Number(m.min_order)) return false;
        if (m.max_order != null && quantity > Number(m.max_order)) return false;
        return true;
      });

      if (usable.length === 0) {
        return jsonError("This service is currently unavailable for the requested quantity.");
      }

      const mapping = usable[0];
      const apiCostNgn = Number(mapping.provider_price) * exchangeRate * (quantity / 1000);
      if (apiCostNgn >= cost) {
        return jsonError("This service is temporarily unavailable due to pricing adjustment.");
      }

      // Check balance
      const { data: txns } = await supabase
        .from("transactions")
        .select("type, amount, status")
        .eq("user_id", userId);

      const balance = (txns || []).reduce((acc: number, t: any) => {
        if (t.status !== "completed") return acc;
        if (t.type === "deposit") return acc + Number(t.amount);
        return acc - Math.abs(Number(t.amount));
      }, 0);

      if (balance < cost) {
        return jsonError(`Insufficient balance. Need ${cost}, have ${balance}`);
      }

      // Create transaction + order
      const spendReference = `API-${crypto.randomUUID()}`;
      const { data: debitData, error: debitError } = await supabase.rpc("debit_wallet", {
        _user_id: userId,
        _amount: cost,
        _type: "spend",
        _method: "api",
        _description: `API Order: ${svc.name} (${quantity} units)`,
        _reference: spendReference,
        _status: "completed",
      });
      const debitResult = Array.isArray(debitData) ? debitData[0] : debitData;
      if (debitError || debitResult?.success !== true) {
        return jsonError(debitError ? "Payment failed" : "Insufficient balance", debitError ? 500 : 400);
      }

      const { data: order, error: orderErr } = await supabase.from("orders").insert({
        user_id: userId,
        service: svc.name,
        platform: svc.platform,
        link,
        quantity,
        cost,
      }).select().single();

      if (orderErr) {
        console.error("Public API order insert error:", orderErr);
        const { error: refundError } = await supabase.from("transactions").insert({
          user_id: userId,
          type: "deposit",
          amount: cost,
          method: "wallet_refund",
          status: "completed",
          description: `Refund for API order creation failure: ${svc.name}`,
          reference: `RFD-${spendReference}`,
        });
        if (refundError) console.error("Public API order refund error:", refundError);
        return jsonError("Order creation failed", 500);
      }

      // Route via internal service header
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
            order_id: order.id,
            service_id: svc.id,
            link,
            quantity,
          }),
        });
        const routeData = await routeResp.json();
        if (routeData?.routed && routeData?.external_order_id) {
          return jsonResponse({ order: order.id, status: "processing", provider: routeData.provider, external_order_id: routeData.external_order_id });
        }
        // Routing failed — refund
        const refRef = `RFD-${order.id}`;
        await supabase.from("transactions").insert({
          user_id: userId,
          type: "deposit",
          amount: cost,
          method: "wallet_refund",
          status: "completed",
          description: `Refund: ${svc.name} (routing failed)`,
          reference: refRef,
        });
        await supabase.from("orders").update({ status: "failed" }).eq("id", order.id);
        return jsonResponse({ order: order.id, status: "failed", error: routeData?.message || "All providers failed. Wallet refunded." });
      } catch (e) {
        // Routing error — refund
        const refRef = `RFD-${order.id}`;
        await supabase.from("transactions").insert({
          user_id: userId,
          type: "deposit",
          amount: cost,
          method: "wallet_refund",
          status: "completed",
          description: `Refund: ${svc.name} (routing error)`,
          reference: refRef,
        });
        await supabase.from("orders").update({ status: "failed" }).eq("id", order.id);
        return jsonResponse({ order: order.id, status: "failed", error: "Provider routing error. Wallet refunded." });
      }
    }

    // ===== GET /status =====
    if (method === "GET" && path === "status") {
      const orderId = url.searchParams.get("order");
      if (!orderId) return jsonError("order parameter required");

      const { data: order } = await supabase
        .from("orders")
        .select("id, service, platform, link, quantity, cost, status, created_at")
        .eq("id", orderId)
        .eq("user_id", userId)
        .single();

      if (!order) return jsonError("Order not found");

      const { data: provOrders } = await supabase
        .from("provider_orders")
        .select("external_order_id, status, start_count, remains")
        .eq("order_id", orderId)
        .order("created_at", { ascending: false })
        .limit(1);

      return jsonResponse({ ...order, provider_status: provOrders?.[0] || null });
    }

    // ===== GET /balance =====
    if (method === "GET" && path === "balance") {
      const { data: txns } = await supabase
        .from("transactions")
        .select("type, amount, status")
        .eq("user_id", userId);

      const balance = (txns || []).reduce((acc: number, t: any) => {
        if (t.status !== "completed") return acc;
        if (t.type === "deposit") return acc + Number(t.amount);
        return acc - Math.abs(Number(t.amount));
      }, 0);

      return jsonResponse({ balance, currency: "NGN" });
    }

    return jsonError("Endpoint not found. Available: GET /services, POST /order, GET /status, GET /balance", 404);
  } catch (e) {
    console.error("smm-public-api error:", e);
    return jsonError(e instanceof Error ? e.message : "Unknown error", 500);
  }
});

function jsonResponse(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function jsonError(message: string, status = 400) {
  return new Response(JSON.stringify({ error: message }), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
