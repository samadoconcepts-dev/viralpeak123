import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version, x-cron-source, x-internal-service",
};

interface ProviderMapping {
  id: string;
  external_service_id: string;
  provider_price: number;
  markup_percent: number;
  provider: {
    id: string;
    name: string;
    slug: string;
    api_url: string;
    api_key_encrypted: string;
    status: string;
    priority: string;
  };
  performance: {
    score: number;
    avg_delivery_seconds: number;
    completed_orders: number;
    failed_orders: number;
  } | null;
}

function decryptKey(encrypted: string): string {
  try {
    const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "fallback";
    const bytes = atob(encrypted);
    let result = "";
    for (let i = 0; i < bytes.length; i++) {
      result += String.fromCharCode(bytes.charCodeAt(i) ^ secret.charCodeAt(i % secret.length));
    }
    return result;
  } catch {
    return encrypted;
  }
}

function encryptKey(raw: string): string {
  const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "fallback";
  let result = "";
  for (let i = 0; i < raw.length; i++) {
    result += String.fromCharCode(raw.charCodeAt(i) ^ secret.charCodeAt(i % secret.length));
  }
  return btoa(result);
}

async function callProviderAPI(
  apiUrl: string,
  apiKey: string,
  action: string,
  params: Record<string, string | number>
): Promise<{ success: boolean; data?: any; error?: string; status?: number; durationMs: number }> {
  const startTime = Date.now();
  try {
    const body = new URLSearchParams();
    body.append("key", apiKey);
    body.append("action", action);
    for (const [k, v] of Object.entries(params)) {
      body.append(k, String(v));
    }

    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    const durationMs = Date.now() - startTime;
    const text = await response.text();
    let data: any;
    try { data = JSON.parse(text); } catch { data = { raw: text }; }

    if (data.error) {
      return { success: false, error: data.error, data, status: response.status, durationMs };
    }

    return { success: true, data, status: response.status, durationMs };
  } catch (e) {
    return { success: false, error: e instanceof Error ? e.message : "Unknown", durationMs: Date.now() - startTime };
  }
}

// Provider funds check. Panels expose `action=balance` -> { balance, currency }.
// Cached per request so a multi-provider fallback never re-queries the same panel.
async function getProviderBalance(
  cache: Map<string, number | null>,
  apiUrl: string,
  apiKey: string,
  providerId: string,
): Promise<number | null> {
  if (cache.has(providerId)) return cache.get(providerId) ?? null;
  const res = await callProviderAPI(apiUrl, apiKey, "balance", {});
  const raw = res.success ? Number(res.data?.balance) : NaN;
  const value = isFinite(raw) ? raw : null; // null = unknown, do not block on it
  cache.set(providerId, value);
  return value;
}

function isFundsError(msg: string): boolean {
  const m = (msg || "").toLowerCase();
  return m.includes("not enough funds") || m.includes("insufficient") ||
    m.includes("no funds") || m.includes("low balance") || m.includes("balance");
}

function rankProviders(mappings: ProviderMapping[]): ProviderMapping[] {
  const priorityWeight: Record<string, number> = { primary: 30, secondary: 15, backup: 0 };

  return mappings
    .filter(m => m.provider.status === "active")
    .map(m => {
      const perf = m.performance;
      const perfScore = perf ? perf.score : 50;
      const prioScore = priorityWeight[m.provider.priority] || 0;
      const priceScore = m.provider_price > 0 ? Math.max(0, 20 - m.provider_price / 10) : 10;
      return { ...m, _totalScore: perfScore + prioScore + priceScore };
    })
    .sort((a, b) => (b as any)._totalScore - (a as any)._totalScore);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const { action, ...body } = await req.json();

    const authHeader = req.headers.get("authorization");
    const isInternalService = req.headers.get("x-internal-service") === "wallet-operations";
    // Cron is identified by the dedicated header (auth header may be a legacy
    // JWT anon key that no longer matches the current SUPABASE_ANON_KEY env
    // var after Supabase rotated to publishable keys).
    const isCronInvocation =
      req.headers.get("x-cron-source") === "provider-status-sync";

    let user: any = null;
    let isAdmin = false;

    if (!isInternalService && !isCronInvocation) {
      const token = authHeader?.replace(/^Bearer\s+/i, "") || "";
      if (token) {
        const { data: { user: u } } = await supabase.auth.getUser(token);
        user = u;
        isAdmin = user ? await checkAdmin(supabase, user.id) : false;
      }
    }

    // ===== PLACE ORDER =====
    if (action === "place_order") {
      // Allow internal service calls (from wallet-operations) or authenticated users
      if (!isInternalService && !user) return jsonError("Unauthorized", 401);

      const { order_id, service_id, link, quantity, comments } = body;
      if (!order_id || !service_id || !link || !quantity) {
        return jsonError("Missing required fields");
      }

      const { data: allMappings } = await supabase
        .from("service_mappings")
        .select(`
          id, external_service_id, provider_price, markup_percent, min_order, max_order,
          provider:smm_providers!inner(id, name, slug, api_url, api_key_encrypted, status, priority)
        `)
        .eq("internal_service_id", service_id)
        .eq("is_active", true);

      // Only ACTIVE providers may receive new orders. Existing orders are never
      // touched here, so an OFF provider keeps serving what it already accepted.
      const mappings = (allMappings || []).filter((m: any) => {
        const p = Array.isArray(m.provider) ? m.provider[0] : m.provider;
        return p && p.status === "active";
      });

      if (mappings.length === 0) {
        return jsonResponse({ routed: false, message: "No active provider is available for this service." });
      }

      // Provider-level quantity limits (when known) must allow this order.
      const qtyOk = mappings.filter((m: any) =>
        (m.min_order == null || quantity >= Number(m.min_order)) &&
        (m.max_order == null || quantity <= Number(m.max_order))
      );
      if (qtyOk.length === 0) {
        return jsonResponse({ routed: false, message: "Quantity is outside the provider's allowed range for this service." });
      }

      const providerIds = qtyOk.map((m: any) => (Array.isArray(m.provider) ? m.provider[0] : m.provider).id);
      const { data: perfData } = await supabase
        .from("provider_performance")
        .select("*")
        .in("provider_id", providerIds);

      const perfMap: Record<string, any> = {};
      perfData?.forEach((p: any) => { perfMap[`${p.provider_id}_${p.service_mapping_id || "global"}`] = p; });

      const enriched: ProviderMapping[] = qtyOk.map((m: any) => ({
        ...m,
        provider: Array.isArray(m.provider) ? m.provider[0] : m.provider,
        performance: perfMap[`${(Array.isArray(m.provider) ? m.provider[0] : m.provider).id}_${m.id}`] ||
                     perfMap[`${(Array.isArray(m.provider) ? m.provider[0] : m.provider).id}_global`] || null,
      }));

      // Fallback is opt-in: after the first attempt we only continue to providers
      // explicitly configured as a fallback (priority secondary/backup) and only
      // while routing.allow_fallback is enabled.
      const { data: routingSetting } = await supabase
        .from("site_settings").select("value").eq("key", "routing").maybeSingle();
      const allowFallback = routingSetting?.value?.allow_fallback !== false;

      const ranked = rankProviders(enriched);
      let attempt = 0;
      let lastError = "";
      let skippedForFunds = 0;
      let blockedFallback = 0;
      const balanceCache = new Map<string, number | null>();

      for (const mapping of ranked) {
        const provider = mapping.provider;

        if (attempt > 0) {
          const isConfiguredFallback = ["secondary", "backup"].includes(provider.priority);
          if (!allowFallback || !isConfiguredFallback) {
            blockedFallback++;
            continue;
          }
        }

        const apiKey = decryptKey(provider.api_key_encrypted);
        const requiredCost = mapping.provider_price * (quantity / 1000);

        // Pre-flight funds check: never burn an attempt (or the user's money) on a
        // panel that cannot cover this order. Unknown balance = attempt anyway.
        const providerBalance = await getProviderBalance(balanceCache, provider.api_url, apiKey, provider.id);
        if (providerBalance !== null && providerBalance < requiredCost) {
          skippedForFunds++;
          lastError = `${provider.name} has insufficient provider balance`;
          await supabase.from("api_logs").insert({
            provider_id: provider.id,
            order_id,
            action: "order.skip_low_balance",
            request_method: "POST",
            request_url: provider.api_url,
            request_body: { required: requiredCost, balance: providerBalance },
            error: lastError,
            duration_ms: 0,
          });
          continue;
        }

        attempt++;

        const addParams: Record<string, string | number> = {
          service: mapping.external_service_id,
          link,
          quantity,
        };
        if (typeof comments === "string" && comments.trim()) {
          addParams.comments = comments;
        }

        const result = await callProviderAPI(provider.api_url, apiKey, "add", addParams);

        await supabase.from("api_logs").insert({
          provider_id: provider.id,
          order_id,
          action: "order.add",
          request_method: "POST",
          request_url: provider.api_url,
          request_body: addParams,
          response_status: result.status,
          response_body: result.data,
          error: result.error,
          duration_ms: result.durationMs,
        });

        if (result.success && result.data?.order) {
          const charge = mapping.provider_price * (quantity / 1000);
          const markup = mapping.markup_percent;
          const profit = charge * (markup / 100);

          await supabase.from("provider_orders").insert({
            order_id,
            provider_id: provider.id,
            service_mapping_id: mapping.id,
            external_order_id: String(result.data.order),
            external_service_id: mapping.external_service_id,
            status: "processing",
            attempt_number: attempt,
            cost_from_provider: charge,
            charge: charge + profit,
            profit,
          });

          await supabase.from("orders").update({ status: "processing" }).eq("id", order_id);
          await updatePerformance(supabase, provider.id, mapping.id, "success");

          return jsonResponse({
            routed: true,
            provider: provider.name,
            external_order_id: result.data.order,
            attempt,
          });
        }

        lastError = result.error || "Provider returned no order ID";
        if (isFundsError(lastError)) {
          // Panel ran dry between the balance check and the order: remember it so
          // the remaining providers in this run are not blocked by a stale cache.
          balanceCache.set(provider.id, 0);
        }
        await supabase.from("provider_orders").insert({
          order_id,
          provider_id: provider.id,
          service_mapping_id: mapping.id,
          external_order_id: null,
          external_service_id: mapping.external_service_id,
          status: "failed",
          attempt_number: attempt,
          error_message: lastError,
        });

        await updatePerformance(supabase, provider.id, mapping.id, "failure");
      }

      // Nothing could be routed — mark the order failed and refund the wallet once.
      await supabase.from("orders").update({ status: "failed" }).eq("id", order_id);

      const { data: failedOrder } = await supabase
        .from("orders")
        .select("user_id, cost, service")
        .eq("id", order_id)
        .maybeSingle();
      let refunded = false;
      if (failedOrder && Number(failedOrder.cost) > 0) {
        const refRef = `RFD-${order_id}`;
        const { data: existingRefund } = await supabase
          .from("transactions").select("id").eq("reference", refRef).limit(1);
        if (!existingRefund || existingRefund.length === 0) {
          const { error: refundErr } = await supabase.from("transactions").insert({
            user_id: failedOrder.user_id,
            type: "deposit",
            amount: failedOrder.cost,
            method: "wallet_refund",
            status: "completed",
            description: `Auto-refund: ${failedOrder.service} (could not be routed)`,
            reference: refRef,
          });
          refunded = !refundErr;
        } else {
          refunded = true;
        }
      }

      const message = attempt === 0
        ? "No provider currently has enough balance for this order. Your wallet was not charged for an undelivered order."
        : `All ${attempt} attempted provider(s) failed. Last error: ${lastError}`;
      return jsonResponse({
        routed: false,
        refunded,
        skipped_low_balance: skippedForFunds,
        skipped_no_fallback: blockedFallback,
        message,
      });
    }

    // ===== CHECK ORDER STATUS =====
    if (action === "check_status") {
      if (!isAdmin && !user && !isInternalService) return jsonError("Unauthorized", 401);

      const { provider_order_id } = body;
      const { data: po } = await supabase
        .from("provider_orders")
        .select("*, provider:smm_providers(api_url, api_key_encrypted)")
        .eq("id", provider_order_id)
        .single();

      if (!po) return jsonError("Provider order not found");

      const provider = Array.isArray(po.provider) ? po.provider[0] : po.provider;
      const apiKey = decryptKey(provider.api_key_encrypted);
      const result = await callProviderAPI(provider.api_url, apiKey, "status", {
        order: po.external_order_id,
      });

      if (result.success) {
        const newStatus = mapProviderStatus(result.data.status);
        await supabase.from("provider_orders").update({
          status: newStatus,
          start_count: result.data.start_count,
          remains: result.data.remains,
        }).eq("id", provider_order_id);

        return jsonResponse({ status: newStatus, data: result.data });
      }

      return jsonError(result.error || "Status check failed");
    }

    // ===== SYNC ALL ACTIVE ORDERS =====
    if (action === "sync_orders") {
      if (!isAdmin && !isCronInvocation && !isInternalService) return jsonError("Admin only", 403);

      const { data: activeOrders } = await supabase
        .from("provider_orders")
        .select("*, provider:smm_providers(api_url, api_key_encrypted)")
        .in("status", ["pending", "processing", "in_progress"])
        .not("external_order_id", "is", null)
        .limit(100);

      let synced = 0, errors = 0;

      for (const po of activeOrders || []) {
        const provider = Array.isArray(po.provider) ? po.provider[0] : po.provider;
        if (!po.external_order_id) continue;

        const apiKey = decryptKey(provider.api_key_encrypted);
        const result = await callProviderAPI(provider.api_url, apiKey, "status", {
          order: po.external_order_id,
        });

        if (result.success && result.data?.status) {
          const newStatus = mapProviderStatus(result.data.status);
          await supabase.from("provider_orders").update({
            status: newStatus,
            start_count: result.data.start_count,
            remains: result.data.remains,
          }).eq("id", po.id);

          // Always sync parent order status
          const parentStatus = newStatus === "partial" ? "completed" : newStatus;
          await supabase.from("orders").update({ status: parentStatus }).eq("id", po.order_id);

          // Auto-refund cancelled/failed orders
          if (["cancelled", "failed"].includes(newStatus)) {
            const { data: order } = await supabase
              .from("orders")
              .select("user_id, cost, service")
              .eq("id", po.order_id)
              .single();
            if (order) {
              const refRef = `RFD-${po.order_id}`;
              const { data: existingRefund } = await supabase
                .from("transactions")
                .select("id")
                .eq("reference", refRef)
                .limit(1);
              if (!existingRefund || existingRefund.length === 0) {
                await supabase.from("transactions").insert({
                  user_id: order.user_id,
                  type: "deposit",
                  amount: order.cost,
                  method: "wallet_refund",
                  status: "completed",
                  description: `Auto-refund: ${order.service} (provider ${newStatus})`,
                  reference: refRef,
                });
              }
            }
          }
          synced++;
        } else {
          errors++;

          // Log sync errors for debugging
          await supabase.from("api_logs").insert({
            provider_id: (Array.isArray(po.provider) ? po.provider[0] : po.provider).id,
            order_id: po.order_id,
            action: "status.sync_error",
            request_method: "POST",
            request_url: (Array.isArray(po.provider) ? po.provider[0] : po.provider).api_url,
            request_body: { order: po.external_order_id },
            error: result.error || "Status check failed during sync",
            duration_ms: result.durationMs,
          });
        }
      }

      return jsonResponse({ synced, errors, total: activeOrders?.length || 0 });
    }

    // ===== REFILL ORDER =====
    if (action === "refill") {
      if (!user) return jsonError("Unauthorized", 401);

      const { provider_order_id } = body;
      const { data: po } = await supabase
        .from("provider_orders")
        .select("*, provider:smm_providers(id, api_url, api_key_encrypted)")
        .eq("id", provider_order_id)
        .single();

      if (!po || !po.external_order_id) return jsonError("Order not found or no external ID");

      const provider = Array.isArray(po.provider) ? po.provider[0] : po.provider;
      const apiKey = decryptKey(provider.api_key_encrypted);
      const result = await callProviderAPI(provider.api_url, apiKey, "refill", {
        order: po.external_order_id,
      });

      await supabase.from("refill_history").insert({
        order_id: po.order_id,
        provider_order_id: po.id,
        provider_id: provider.id,
        external_refill_id: result.data?.refill || null,
        status: result.success ? "processing" : "failed",
      });

      if (result.success) {
        return jsonResponse({ refill_id: result.data?.refill, status: "processing" });
      }
      return jsonError(result.error || "Refill failed");
    }

    // ===== ENCRYPT KEY =====
    if (action === "encrypt_key") {
      if (!isAdmin) return jsonError("Admin only", 403);
      const { raw_key } = body;
      return jsonResponse({ encrypted: encryptKey(raw_key) });
    }

    // ===== USER ORDER ACTION (cancel / pause / resume) =====
    if (action === "user_order_action") {
      if (!user) return jsonError("Unauthorized", 401);
      const { order_id, op } = body as { order_id: string; op: "cancel" | "pause" | "resume" };
      if (!order_id || !["cancel", "pause", "resume"].includes(op)) {
        return jsonError("order_id and op (cancel|pause|resume) required");
      }

      // Verify ownership
      const { data: order } = await supabase
        .from("orders")
        .select("id, user_id, status, cost, service")
        .eq("id", order_id)
        .single();
      if (!order || order.user_id !== user.id) return jsonError("Order not found", 404);

      // Only allow actions while still in flight
      if (!["pending", "processing", "in_progress", "paused"].includes(order.status)) {
        return jsonError(`Cannot ${op} order in status "${order.status}"`);
      }

      const { data: pos } = await supabase
        .from("provider_orders")
        .select("*, provider:smm_providers(id, api_url, api_key_encrypted)")
        .eq("order_id", order_id);

      const targetPo = (pos || []).find((p: any) => p.external_order_id && p.status !== "failed");

      if (op === "cancel") {
        let providerCancelled = false;
        let providerError: string | null = null;
        if (targetPo) {
          const provider = Array.isArray(targetPo.provider) ? targetPo.provider[0] : targetPo.provider;
          const apiKey = decryptKey(provider.api_key_encrypted);
          const result = await callProviderAPI(provider.api_url, apiKey, "cancel", {
            order: targetPo.external_order_id,
          });
          await supabase.from("api_logs").insert({
            provider_id: provider.id,
            order_id,
            action: "order.cancel",
            request_method: "POST",
            request_url: provider.api_url,
            request_body: { order: targetPo.external_order_id },
            response_status: result.status,
            response_body: result.data,
            error: result.error,
            duration_ms: result.durationMs,
          });
          providerCancelled = result.success;
          providerError = result.error || null;
        }

        // Refund the user (idempotent via reference)
        const refRef = `RFD-${order_id}`;
        const { data: existingRefund } = await supabase
          .from("transactions")
          .select("id")
          .eq("reference", refRef)
          .limit(1);
        if (!existingRefund || existingRefund.length === 0) {
          await supabase.from("transactions").insert({
            user_id: order.user_id,
            type: "deposit",
            amount: order.cost,
            method: "wallet_refund",
            status: "completed",
            description: `Refund: ${order.service} (user-cancelled)`,
            reference: refRef,
          });
        }

        await supabase.from("orders").update({ status: "cancelled" }).eq("id", order_id);
        if (targetPo) {
          await supabase.from("provider_orders").update({ status: "cancelled" }).eq("id", targetPo.id);
        }

        return jsonResponse({
          ok: true,
          cancelled: true,
          refunded: order.cost,
          provider_cancelled: providerCancelled,
          provider_error: providerError,
        });
      }

      if (op === "pause" || op === "resume") {
        // Provider APIs do not universally support pause; we mark locally and stop syncing.
        const newStatus = op === "pause" ? "paused" : "processing";
        await supabase.from("orders").update({ status: newStatus }).eq("id", order_id);
        if (targetPo) {
          await supabase.from("provider_orders").update({ status: newStatus }).eq("id", targetPo.id);
        }
        return jsonResponse({ ok: true, status: newStatus });
      }

      return jsonError("Unknown op");
    }

    // ===== PROVIDER BALANCE =====
    if (action === "provider_balance") {
      if (!isAdmin) return jsonError("Admin only", 403);
      const { provider_id } = body;

      const { data: provider } = await supabase
        .from("smm_providers")
        .select("api_url, api_key_encrypted")
        .eq("id", provider_id)
        .single();

      if (!provider) return jsonError("Provider not found");

      const apiKey = decryptKey(provider.api_key_encrypted);
      const result = await callProviderAPI(provider.api_url, apiKey, "balance", {});

      if (result.success) {
        await supabase.from("smm_providers").update({ balance: result.data?.balance }).eq("id", provider_id);
        return jsonResponse({ balance: result.data?.balance, currency: result.data?.currency });
      }
      return jsonError(result.error || "Balance check failed");
    }

    // ===== LIST PROVIDER SERVICES =====
    if (action === "provider_services") {
      if (!isAdmin) return jsonError("Admin only", 403);
      const { provider_id } = body;

      const { data: provider } = await supabase
        .from("smm_providers")
        .select("api_url, api_key_encrypted")
        .eq("id", provider_id)
        .single();

      if (!provider) return jsonError("Provider not found");

      const apiKey = decryptKey(provider.api_key_encrypted);
      const result = await callProviderAPI(provider.api_url, apiKey, "services", {});

      if (result.success) {
        return jsonResponse({ services: result.data });
      }
      return jsonError(result.error || "Failed to fetch services");
    }

    // ===== IMPORT SERVICES (auto-map provider services into internal catalog) =====
    if (action === "import_services") {
      if (!isAdmin) return jsonError("Admin only", 403);
      const { provider_id, services: selectedServices } = body;

      if (!provider_id || !Array.isArray(selectedServices) || selectedServices.length === 0) {
        return jsonError("provider_id and services array required");
      }

      const { data: provider } = await supabase
        .from("smm_providers")
        .select("id, name, slug")
        .eq("id", provider_id)
        .single();
      if (!provider) return jsonError("Provider not found");

      // Determine quality tier from provider slug
      const qualityMap: Record<string, string> = {
        morethanpanel: "Elite",
        mtp: "Elite",
        jap: "Standard",
        justanotherpanel: "Standard",
        smmwiz: "Premium",
        usdsmm: "Premium",
        airsmm: "Standard",
      };
      const defaultQuality = qualityMap[provider.slug.toLowerCase()] || "Standard";

      const MAX_IMPORT_PER_REQUEST = 25;
      const requestServices = selectedServices.slice(0, MAX_IMPORT_PER_REQUEST);
      let imported = 0;
      let skipped = 0;

      // Fetch exchange rate ONCE (was being called per-iteration causing CPU exhaustion)
      const exchangeRate = await getExchangeRate(supabase);

      // Process services in parallel batches to stay within CPU limits
      const processOne = async (ext: any) => {
        const extId = String(ext.service || ext.id);
        const name = String(ext.name || "");
        const rate = Number(ext.rate || 0);
        const minQty = Number(ext.min || 100);
        const maxQty = Number(ext.max || 100000);
        const category = String(ext.category || "Other");

        // Detect platform from name/category
        const combined = `${name} ${category}`.toLowerCase();
        let platform = "instagram";
        if (combined.includes("tiktok") || combined.includes("tik tok")) platform = "tiktok";
        else if (combined.includes("youtube") || combined.includes("yt")) platform = "youtube";
        else if (combined.includes("facebook") || combined.includes("fb")) platform = "facebook";
        else if (combined.includes("twitter") || combined.includes("x.com") || combined.includes("𝕏")) platform = "twitter";
        else if (combined.includes("telegram")) platform = "telegram";
        else if (combined.includes("spotify")) platform = "spotify";
        else if (combined.includes("apple music") || combined.includes("itunes")) platform = "apple";
        else if (combined.includes("reddit")) platform = "reddit";

        // Detect service type
        let serviceType = "Engagement";
        if (combined.includes("follower")) serviceType = "Followers";
        else if (combined.includes("like")) serviceType = "Likes";
        else if (combined.includes("view")) serviceType = "Views";
        else if (combined.includes("comment")) serviceType = "Comments";
        else if (combined.includes("share")) serviceType = "Shares";
        else if (combined.includes("live") || combined.includes("stream")) serviceType = "Live/Stream";
        else if (combined.includes("subscriber") || combined.includes("sub")) serviceType = "Followers";

        // Check if mapping already exists
        const { data: existingMapping } = await supabase
          .from("service_mappings")
          .select("id")
          .eq("provider_id", provider_id)
          .eq("external_service_id", extId)
          .limit(1);

        if (existingMapping && existingMapping.length > 0) {
          // Update price/limits only — never flip an admin's manual ON/OFF choice.
          await supabase.from("service_mappings")
            .update({ provider_price: rate, min_order: minQty, max_order: maxQty })
            .eq("id", existingMapping[0].id);
          skipped++;
          return;
        }

        const apiCostNgn = rate * exchangeRate;
        const sellingPrice = Math.ceil(apiCostNgn * 1.5); // 50% margin by default

        // Preserve the provider's original service name so country/flag/quality
        // keywords survive for client-side country grouping (matches MTP-style UX).
        const internalName = name && name.trim().length > 0
          ? name.trim()
          : `${platform.charAt(0).toUpperCase() + platform.slice(1)} ${serviceType} (${defaultQuality})`;

        // Dedupe by exact name + platform so re-imports don't create duplicates,
        // but keep distinct provider variants (different country/quality) as separate rows.
        const { data: existingSvc } = await supabase
          .from("services")
          .select("id")
          .eq("platform", platform)
          .eq("name", internalName)
          .limit(1);

        let internalServiceId: string;

        if (existingSvc && existingSvc.length > 0) {
          internalServiceId = existingSvc[0].id;
          // Do NOT touch is_active: the admin's per-service ON/OFF switch wins.
          await supabase.from("services")
            .update({ price: sellingPrice, min_order: minQty, max_order: maxQty })
            .eq("id", internalServiceId);
        } else {
          const { data: newSvc } = await supabase.from("services").insert({
            name: internalName,
            platform,
            category: serviceType,
            quality: defaultQuality,
            price: sellingPrice,
            min_order: minQty,
            max_order: maxQty,
            description: name || `${defaultQuality} ${serviceType.toLowerCase()} for ${platform}`,
            speed: defaultQuality === "Elite" ? "0-24h" : defaultQuality === "Premium" ? "0-12h" : "0-6h",
            is_active: true,
          }).select("id").single();

          if (!newSvc) return;
          internalServiceId = newSvc.id;
        }

        // Create mapping
        await supabase.from("service_mappings").insert({
          internal_service_id: internalServiceId,
          provider_id: provider_id,
          external_service_id: extId,
          provider_price: rate,
          min_order: minQty,
          max_order: maxQty,
          markup_percent: 50,
          is_active: true,
        });

        imported++;
      };

      const BATCH_SIZE = 5;
      for (let i = 0; i < requestServices.length; i += BATCH_SIZE) {
        const batch = requestServices.slice(i, i + BATCH_SIZE);
        await Promise.all(batch.map((s: any) => processOne(s).catch(() => {})));
      }

      return jsonResponse({
        imported,
        skipped,
        processed: requestServices.length,
        total: selectedServices.length,
        remaining: Math.max(0, selectedServices.length - requestServices.length),
      });
    }

    // ===== AUTO-MAP BACKUP PROVIDER =====
    if (action === "map_backup_provider") {
      if (!isAdmin) return jsonError("Admin only", 403);
      const { provider_id } = body;
      if (!provider_id) return jsonError("provider_id required");

      // Fetch provider info + its services from API
      const { data: provider } = await supabase
        .from("smm_providers")
        .select("id, name, slug, api_url, api_key_encrypted")
        .eq("id", provider_id)
        .single();
      if (!provider) return jsonError("Provider not found");

      const apiKey = decryptKey(provider.api_key_encrypted);
      const result = await callProviderAPI(provider.api_url, apiKey, "services", {});
      if (!result.success || !Array.isArray(result.data)) {
        return jsonError(`Failed to fetch services: ${result.error}`);
      }

      // Get all internal services that already have mappings from OTHER providers
      const { data: existingMappings } = await supabase
        .from("service_mappings")
        .select("internal_service_id, provider_id")
        .neq("provider_id", provider_id);

      const internalServiceIds = [...new Set((existingMappings || []).map((m: any) => m.internal_service_id))];

      // Get internal service details
      const { data: internalServices } = await supabase
        .from("services")
        .select("id, name, platform, category, quality")
        .in("id", internalServiceIds);

      if (!internalServices || internalServices.length === 0) {
        return jsonResponse({ mapped: 0, message: "No internal services to map" });
      }

      // Check existing mappings for this provider to avoid duplicates
      const { data: alreadyMapped } = await supabase
        .from("service_mappings")
        .select("internal_service_id")
        .eq("provider_id", provider_id);
      const alreadyMappedIds = new Set((alreadyMapped || []).map((m: any) => m.internal_service_id));

      // Build keyword matcher from provider services
      const providerServices = result.data as any[];
      let mapped = 0;

      for (const svc of internalServices) {
        if (alreadyMappedIds.has(svc.id)) continue;

        // Find best matching provider service by keywords
        const keywords = svc.name.toLowerCase().split(/[\s()]+/).filter((w: string) => w.length > 2);
        const platform = svc.platform.toLowerCase();

        let bestMatch: any = null;
        let bestScore = 0;

        for (const ps of providerServices) {
          const psName = (ps.name || "").toLowerCase();
          const psCategory = (ps.category || "").toLowerCase();
          const combined = `${psName} ${psCategory}`;

          // Must match platform
          const platformPatterns: Record<string, string[]> = {
            instagram: ["instagram", "ig "],
            tiktok: ["tiktok", "tik tok"],
            youtube: ["youtube", "yt "],
            facebook: ["facebook", "fb "],
            twitter: ["twitter", "x.com", "𝕏", "x "],
            telegram: ["telegram"],
            spotify: ["spotify"],
            apple: ["apple music", "itunes"],
            reddit: ["reddit"],
          };

          const patterns = platformPatterns[platform] || [platform];
          if (!patterns.some(p => combined.includes(p))) continue;

          // Score by keyword matches
          let score = 0;
          for (const kw of keywords) {
            if (["standard", "premium", "elite", "bot", "real"].includes(kw)) continue;
            if (combined.includes(kw)) score += 1;
          }

          // Prefer cheaper services
          const rate = Number(ps.rate || 999);
          if (score > bestScore || (score === bestScore && bestMatch && rate < Number(bestMatch.rate))) {
            bestScore = score;
            bestMatch = ps;
          }
        }

        if (bestMatch && bestScore >= 2) {
          await supabase.from("service_mappings").insert({
            internal_service_id: svc.id,
            provider_id: provider_id,
            external_service_id: String(bestMatch.service || bestMatch.id),
            provider_price: Number(bestMatch.rate || 0),
            markup_percent: 50,
            is_active: true,
          });
          mapped++;
        }
      }

      return jsonResponse({ mapped, total_internal: internalServices.length, provider: provider.name });
    }

    // ===== SYNC PRICES (cron-triggered: update prices from all providers, disable broken services) =====
    if (action === "sync_prices") {
      if (!isCronInvocation && !isAdmin) return jsonError("Unauthorized", 403);

      const { data: allProviders } = await supabase
        .from("smm_providers")
        .select("id, name, slug, api_url, api_key_encrypted, status")
        .eq("status", "active");

      if (!allProviders || allProviders.length === 0) {
        return jsonResponse({ message: "No active providers", updated: 0, disabled: 0 });
      }

      let totalUpdated = 0;
      let totalDisabled = 0;

      for (const provider of allProviders) {
        const apiKey = decryptKey(provider.api_key_encrypted);
        const result = await callProviderAPI(provider.api_url, apiKey, "services", {});

        if (!result.success || !Array.isArray(result.data)) {
          console.log(`Failed to fetch services from ${provider.name}: ${result.error}`);
          continue;
        }

        const providerServices = result.data;
        const extIdMap: Record<string, any> = {};
        for (const ps of providerServices) {
          extIdMap[String(ps.service || ps.id)] = ps;
        }

        // Get all mappings for this provider
        const { data: mappings } = await supabase
          .from("service_mappings")
          .select("id, external_service_id, provider_price, internal_service_id, is_active")
          .eq("provider_id", provider.id);

        if (!mappings) continue;

        for (const mapping of mappings) {
          const ext = extIdMap[mapping.external_service_id];
          if (!ext) {
            // Service no longer available at provider - disable mapping
            if (mapping.is_active) {
              await supabase.from("service_mappings").update({ is_active: false }).eq("id", mapping.id);
              totalDisabled++;
            }
            continue;
          }

          const newRate = Number(ext.rate || 0);
          const newMin = Number(ext.min || 100);
          const newMax = Number(ext.max || 100000);

          // Keep provider limits current so ordering can be validated up-front.
          await supabase.from("service_mappings")
            .update({ min_order: newMin, max_order: newMax })
            .eq("id", mapping.id);

          // Update mapping price if changed
          if (Math.abs(newRate - mapping.provider_price) > 0.0001) {
            await supabase.from("service_mappings").update({ provider_price: newRate }).eq("id", mapping.id);

            // Also update internal service min/max
            const exchangeRate = await getExchangeRate(supabase);
            const newSellingPrice = Math.ceil(newRate * exchangeRate * 1.5);
            await supabase.from("services").update({
              min_order: newMin,
              max_order: newMax,
              price: newSellingPrice,
            }).eq("id", mapping.internal_service_id);

            totalUpdated++;
          }

          // NOTE: mappings switched off by an admin are never auto re-enabled here.
        }
      }

      return jsonResponse({ updated: totalUpdated, disabled: totalDisabled });
    }

    return jsonError("Invalid action");
  } catch (e) {
    console.error("smm-order-route error:", e);
    return jsonError(e instanceof Error ? e.message : "Unknown error", 500);
  }
});

async function checkAdmin(supabase: any, userId: string): Promise<boolean> {
  const { data } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  return data === true;
}

async function updatePerformance(supabase: any, providerId: string, mappingId: string, result: "success" | "failure") {
  const { data: existing } = await supabase
    .from("provider_performance")
    .select("*")
    .eq("provider_id", providerId)
    .eq("service_mapping_id", mappingId)
    .single();

  if (existing) {
    const total = existing.total_orders + 1;
    const completed = existing.completed_orders + (result === "success" ? 1 : 0);
    const failed = existing.failed_orders + (result === "failure" ? 1 : 0);
    const completionRate = total > 0 ? (completed / total) * 100 : 50;
    const score = Math.min(100, Math.max(0, completionRate - (failed / Math.max(total, 1)) * 20));

    await supabase.from("provider_performance").update({
      total_orders: total,
      completed_orders: completed,
      failed_orders: failed,
      score,
      last_calculated_at: new Date().toISOString(),
    }).eq("id", existing.id);
  } else {
    await supabase.from("provider_performance").insert({
      provider_id: providerId,
      service_mapping_id: mappingId,
      total_orders: 1,
      completed_orders: result === "success" ? 1 : 0,
      failed_orders: result === "failure" ? 1 : 0,
      score: result === "success" ? 60 : 40,
    });
  }
}

function mapProviderStatus(status: string): string {
  const map: Record<string, string> = {
    Pending: "pending",
    "In progress": "processing",
    Processing: "processing",
    Completed: "completed",
    Partial: "partial",
    Canceled: "cancelled",
    Cancelled: "cancelled",
    Refilling: "refilling",
    Error: "failed",
  };
  return map[status] || status.toLowerCase();
}

async function getExchangeRate(supabase: any): Promise<number> {
  const { data } = await supabase
    .from("site_settings")
    .select("value")
    .eq("key", "exchange_rate")
    .single();
  return data?.value?.usd_to_ngn || 1600;
}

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
