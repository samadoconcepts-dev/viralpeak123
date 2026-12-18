// Unified server-side purchase endpoint for Social Boost features.
// Charges the user's ViralPeak Wallet (NGN) then calls the appropriate provider.
// Refunds automatically on provider failure. All prices are recalculated
// server-side; frontend-supplied prices are never trusted.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const OTPGET_API_KEY = Deno.env.get("OTPGET_API_KEY");
const ESIM_ACCESS_CODE = Deno.env.get("ESIM_ACCESS_CODE");
const ESIM_ACCESS_SECRET = Deno.env.get("ESIM_ACCESS_SECRET");

const PKR_TO_NGN = Number(Deno.env.get("PKR_TO_NGN") ?? "6");
const MARKUP = Number(Deno.env.get("SOCIAL_BOOST_MARKUP") ?? "1.30");
const USD_TO_NGN_FALLBACK = 1600;

const OTPGET_BASE = "https://otpget.com/stubs";
const ESIM_BASE = "https://api.esimaccess.com/api/v1/open";

const pkrToNgn = (pkr: number) => Math.ceil(pkr * PKR_TO_NGN * MARKUP);
const usdToNgn = (usd: number, rate: number) => Math.ceil(usd * rate * MARKUP);

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

async function otpget(handler: "sms" | "rental" | "email", action: string, params: Record<string, string | number> = {}) {
  const paths = {
    sms: `${OTPGET_BASE}/handler_api.php`,
    rental: `${OTPGET_BASE}/rental-handler.php`,
    email: `${OTPGET_BASE}/email-handler.php`,
  } as const;
  const qs = new URLSearchParams({ api_key: OTPGET_API_KEY || "", action, ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
  const res = await fetch(`${paths[handler]}?${qs.toString()}`);
  const text = await res.text();
  let js: unknown = null;
  try { js = JSON.parse(text); } catch { js = null; }
  return { ok: res.ok, text: text.trim(), data: js };
}

async function signEsim(timestamp: string, requestId: string, body: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(ESIM_ACCESS_SECRET || ""), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const message = `${timestamp}${requestId}${ESIM_ACCESS_CODE || ""}${body}`;
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function esim(path: string, payload: Record<string, unknown>) {
  const body = JSON.stringify(payload);
  const timestamp = String(Date.now());
  const requestId = crypto.randomUUID();
  const signature = await signEsim(timestamp, requestId, body);
  const res = await fetch(`${ESIM_BASE}/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "RT-AccessCode": ESIM_ACCESS_CODE || "",
      "RT-Timestamp": timestamp,
      "RT-RequestID": requestId,
      "RT-Signature": signature,
      "RT-AuthType": "KEY_PAIR",
    },
    body,
  });
  const text = await res.text();
  let js: any = null;
  try { js = JSON.parse(text); } catch { js = { raw: text }; }
  return { ok: res.ok, status: res.status, data: js };
}

async function getWalletBalance(supabase: any, userId: string): Promise<number> {
  const { data: txns } = await supabase.from("transactions").select("type, amount, status").eq("user_id", userId);
  if (!txns) return 0;
  const deposits = txns.filter((t: any) => t.type === "deposit" && t.status === "completed").reduce((s: number, t: any) => s + Number(t.amount), 0);
  const spent = txns.filter((t: any) => (t.type === "spend" || t.type === "withdraw") && t.status === "completed").reduce((s: number, t: any) => s + Math.abs(Number(t.amount)), 0);
  const pending = txns.filter((t: any) => t.type === "withdraw" && t.status === "pending").reduce((s: number, t: any) => s + Math.abs(Number(t.amount)), 0);
  return deposits - spent - pending;
}

async function getUsdToNgn(supabase: any): Promise<number> {
  const { data } = await supabase.from("site_settings").select("value").eq("key", "exchange_rate").maybeSingle();
  return data?.value?.usd_to_ngn || USD_TO_NGN_FALLBACK;
}

async function chargeWallet(supabase: any, userId: string, amount: number, description: string, reference: string) {
  const { data, error } = await supabase.rpc("debit_wallet", {
    _user_id: userId,
    _amount: amount,
    _type: "spend",
    _method: "wallet",
    _description: description,
    _reference: reference,
    _status: "completed",
  });
  if (error) throw new Error("Failed to charge wallet: " + error.message);
  const result = Array.isArray(data) ? data[0] : data;
  if (result?.success !== true) throw new Error("Insufficient wallet balance");
}

async function refundWallet(supabase: any, userId: string, amount: number, description: string, reference: string) {
  await supabase.from("transactions").insert({
    user_id: userId, type: "deposit", amount, method: "wallet_refund", status: "completed",
    description, reference,
  });
}

// ------- OTP Numbers -------
// OTPGet SMS API (stubs/handler_api.php) has NO getPrices action. Prices are embedded
// in the getServices label, e.g. "455675" -> "line - 6 PKR". Service IDs are unique
// per (country, type/server) pair, so the price lookup must use the same country+type
// that will be used for getNumber.
async function otpgetPricePkr(country: string, service: string, type: string): Promise<number | null> {
  const resp = await otpget("sms", "getServices", { country, type });
  const map = resp.data as Record<string, string> | null;
  const label = map && typeof map === "object" ? map[service] : undefined;
  if (!label) return null;
  const m = /([0-9]+(?:\.[0-9]+)?)\s*(?:PKR|Rs\.?)?\s*$/i.exec(String(label));
  const price = m ? Number(m[1]) : NaN;
  return isFinite(price) && price > 0 ? price : null;
}

async function handleOtpBuy(supabase: any, userId: string, body: any) {
  const country = String(body.country || "");
  const service = String(body.service || "");
  const type = String(body.type ?? body.server ?? "1");
  const clientToken = String(body.client_token || "");
  if (!country || !service) return json({ error: "country and service required" }, 400);
  if (!["1", "2"].includes(type)) return json({ error: "Invalid server" }, 400);

  // Idempotency: same client token (or same service+country within 30s) must not buy twice.
  if (clientToken) {
    const { data: dupe, error: duplicateError } = await supabase.from("social_boost_orders")
      .select("*").eq("user_id", userId).eq("kind", "otp")
      .contains("metadata", { client_token: clientToken }).maybeSingle();
    if (duplicateError) return json({ error: "Could not check previous orders. No purchase made." }, 503);
    if (dupe) {
      return json({ success: true, duplicate: true, order: dupe, phone: dupe.identifier, external_id: dupe.external_id, cost_ngn: Number(dupe.cost_ngn) });
    }
  }
  const since = new Date(Date.now() - 30_000).toISOString();
  const { data: recent, error: recentError } = await supabase.from("social_boost_orders")
    .select("id").eq("user_id", userId).eq("kind", "otp").eq("status", "waiting")
    .contains("metadata", { service, country, type }).gte("created_at", since).limit(1).maybeSingle();
  if (recentError) return json({ error: "Could not check previous orders. No purchase made." }, 503);
  if (recent) return json({ error: "A number for this service was just purchased. Please wait a moment." }, 429);

  const pricePkr = await otpgetPricePkr(country, service, type);
  if (!pricePkr) return json({ error: "Price unavailable for this service on this server" }, 400);
  const costNgn = pkrToNgn(pricePkr);

  const balance = await getWalletBalance(supabase, userId);
  if (balance < costNgn) {
    return json({ error: "Insufficient wallet balance", required: costNgn, available: balance, shortfall: costNgn - balance }, 402);
  }

  // Purchase FIRST — the wallet is only charged after a number is actually issued.
  const r = await otpget("sms", "getNumber", { service, country, type });
  if (!r.text.startsWith("ACCESS_NUMBER:")) {
    const t = r.text || "";
    const friendly = t.includes("NO_NUMBERS") ? "No numbers available for this service right now"
      : t.includes("USERS_IP_IS_NOT_ALLOWED") ? "This provider server is temporarily unavailable. Try the other server."
      : t.includes("NO_BALANCE") ? "Provider is out of stock funds. Please try again later."
      : t || "Provider failed to assign a number";
    return json({ error: friendly, provider_response: t }, 502);
  }
  const parts = r.text.split(":");
  const extId = parts[1];
  // ACCESS_NUMBER:<order id>:<phone> can include a trailing price field.
  const phone = parts[2]?.trim().replace(/^\+/, "");

  if (!extId || !phone || !/^\d{5,15}$/.test(phone)) return json({ error: "Incomplete provider response. Contact support before retrying." }, 502);
  const { data: result, error } = await supabase.rpc("record_number_purchase", {
    _kind: "otp", _user_id: userId, _amount: costNgn, _external_id: extId, _phone: phone,
    _label: `${service} • ${country}`,
    _metadata: { service, country, type, price_pkr: pricePkr, client_token: clientToken || null },
  });
  if (error || !result?.order?.id) {
    console.error("OTP recording failed", extId, error?.code);
    // A network timeout can hide a successful commit. Only cancel on a confirmed rollback.
    if (error?.code === "P0001" && error.message === "Insufficient wallet balance") {
      await otpget("sms", "setStatus", { id: extId, status: 8 }).catch(() => null);
    }
    return json({ error: "Order could not be confirmed. Contact support before retrying. Reference: SB-OTP-" + extId }, 500);
  }
  const order = result.order;
  return json({ success: true, ...result, phone: order.identifier, external_id: order.external_id,
    cost_ngn: Number(order.cost_ngn), price_pkr: pricePkr, server: type });
}

async function handleOtpStatus(supabase: any, userId: string, body: any) {
  const orderId = String(body.order_id || "");
  const { data: order } = await supabase.from("social_boost_orders").select("*").eq("id", orderId).eq("user_id", userId).maybeSingle();
  if (!order || order.kind !== "otp") return json({ error: "Order not found" }, 404);
  if (order.status !== "waiting") return json({ success: true, status: order.status, code: order.metadata?.code ?? null });

  const r = await otpget("sms", "getStatus", { id: order.external_id });
  const t = r.text || "";
  if (t.startsWith("STATUS_OK:")) {
    const code = t.slice("STATUS_OK:".length).trim();
    await supabase.from("social_boost_orders")
      .update({ status: "received", metadata: { ...(order.metadata || {}), code } })
      .eq("id", orderId).eq("status", "waiting");
    return json({ success: true, status: "received", code });
  }
  // A recovered receipt must never trigger an automatic credit or a second purchase.
  if (order.metadata?.recovered_from_receipt && (t === "STATUS_CANCEL" || t === "NO_ACTIVATION")) {
    const { error } = await supabase.from("social_boost_orders")
      .update({ status: "expired", metadata: { ...order.metadata, provider_status: t } })
      .eq("id", orderId).eq("status", "waiting");
    if (error) return json({ error: "Could not save order status" }, 503);
    return json({ success: true, status: "expired", refunded: false });
  }
  if (t === "STATUS_CANCEL") {
    const { data: upd } = await supabase.from("social_boost_orders")
      .update({ status: "cancelled" }).eq("id", orderId).eq("status", "waiting").select();
    if (upd && upd.length) {
      await refundWallet(supabase, userId, Number(order.cost_ngn), "Refund: OTP order cancelled by provider", `RFD-${order.id}`);
    }
    return json({ success: true, status: "cancelled", refunded: true });
  }
  return json({ success: true, status: "waiting", provider_response: t });
}

async function handleOtpSetStatus(supabase: any, userId: string, body: any) {
  const orderId = String(body.order_id || "");
  const status = Number(body.status);
  if (!orderId || ![3, 6, 8].includes(status)) return json({ error: "order_id and valid status required" }, 400);

  const { data: order } = await supabase.from("social_boost_orders").select("*").eq("id", orderId).eq("user_id", userId).maybeSingle();
  if (!order || order.kind !== "otp") return json({ error: "Order not found" }, 404);
  if (order.metadata?.recovered_from_receipt && status !== 6) {
    return json({ error: "Contact support to change a recovered order." }, 409);
  }
  if (["cancelled", "completed", "expired"].includes(order.status)) {
    return json({ success: true, status: order.status, already: true });
  }

  const r = await otpget("sms", "setStatus", { id: order.external_id, status });
  const t = r.text || "";

  if (t.startsWith("EARLY_CANCEL_DENIED") || t.startsWith("ERROR") || t.startsWith("BAD_") || t.startsWith("NO_ACTIVATION")) {
    const friendly = t.startsWith("EARLY_CANCEL_DENIED")
      ? "You can only cancel 2 minutes after purchase."
      : t;
    return json({ error: friendly, provider_response: t }, 400);
  }

  if (status === 8) {
    // Cancelled at provider — refund exactly once via conditional update.
    const { data: upd } = await supabase.from("social_boost_orders")
      .update({ status: "cancelled" }).eq("id", orderId).neq("status", "cancelled").select();
    if (upd && upd.length) {
      await refundWallet(supabase, userId, Number(order.cost_ngn), "Refund: cancelled OTP order", `RFD-${order.id}`);
    }
    return json({ success: true, refunded: true, status: "cancelled" });
  }

  if (status === 6) {
    await supabase.from("social_boost_orders").update({ status: "completed" }).eq("id", orderId);
    return json({ success: true, status: "completed" });
  }

  return json({ success: true, status: order.status, provider_response: t });
}


// ------- Rental Numbers -------
// All rental data is served from OUR database, scoped to the signed-in user.
// The shared provider account is never exposed to the browser.

// Provider (OTPGet) account balance in PKR. `known:false` => could not read it.
async function otpgetBalancePkr(): Promise<{ known: boolean; pkr: number }> {
  try {
    const r = await otpget("sms", "getBalance");
    const m = /ACCESS_BALANCE:([0-9.]+)/.exec(r.text || "");
    if (!m) return { known: false, pkr: 0 };
    return { known: true, pkr: Number(m[1]) };
  } catch {
    return { known: false, pkr: 0 };
  }
}

async function rentalPricePkr(country_code: string, provider: string, duration_hours: string): Promise<number | null> {
  const pricingResp = await otpget("rental", "getRentalPricing", { country_code, provider });
  const list = (pricingResp.data as any)?.pricing ?? [];
  const row = list.find((p: any) => String(p.duration_hours) === duration_hours);
  const price = row ? Number(row.price) : NaN;
  return isFinite(price) && price > 0 ? price : null;
}

// OTPGet uses TWO ids: `order_id` (SMS lookups) and the numeric `id` (renewals).
// Resolve the renewal id from the provider account, server-side only.
async function resolveRentalId(orderId: string, provider: string): Promise<string | null> {
  const r = await otpget("rental", "getMyRentals", { provider });
  const list = (r.data as any)?.rentals ?? [];
  const row = list.find((x: any) => String(x.order_id) === String(orderId));
  return row?.id ? String(row.id) : null;
}

async function handleRentalList(supabase: any, userId: string) {
  const { data, error } = await supabase.from("social_boost_orders")
    .select("*").eq("user_id", userId).eq("kind", "rental")
    .order("created_at", { ascending: false });
  if (error) return json({ error: "Unable to load your rental history. Please refresh." }, 503);
  return json({ success: true, rentals: data ?? [] });
}

async function handleRentalSms(supabase: any, userId: string, body: any) {
  const orderId = String(body.order_id || "");
  const { data: order } = await supabase.from("social_boost_orders")
    .select("*").eq("id", orderId).eq("user_id", userId).maybeSingle();
  if (!order || order.kind !== "rental") return json({ error: "Order not found" }, 404);

  const provider = String(order.metadata?.provider ?? "2");
  const r = await otpget("rental", "getRentalSMS", { order_id: order.external_id, provider });
  const d = r.data as any;
  const messages = Array.isArray(d?.messages) ? d.messages : [];
  await supabase.from("social_boost_orders")
    .update({ metadata: { ...(order.metadata || {}), messages, sms_checked_at: new Date().toISOString() } })
    .eq("id", orderId).eq("user_id", userId);
  return json({ success: true, messages, provider_status: d?.status ?? null });
}

async function handleRentalRent(supabase: any, userId: string, body: any) {
  const country_code = String(body.country_code || "");
  const provider = String(body.provider || "2");
  const duration_hours = String(body.duration_hours || "");
  const clientToken = String(body.client_token || "");
  if (!country_code || !duration_hours) return json({ error: "country_code and duration_hours required" }, 400);
  if (!["1", "2"].includes(provider)) return json({ error: "Invalid server" }, 400);

  // Idempotency: a repeat click or refresh must never buy twice.
  if (clientToken) {
    const { data: dupe, error: duplicateError } = await supabase.from("social_boost_orders")
      .select("*").eq("user_id", userId).eq("kind", "rental")
      .contains("metadata", { client_token: clientToken }).maybeSingle();
    if (duplicateError) return json({ error: "Could not check previous rentals. No purchase made." }, 503);
    if (dupe) return json({ success: true, duplicate: true, order: dupe, cost_ngn: Number(dupe.cost_ngn) });
  }
  const since = new Date(Date.now() - 30_000).toISOString();
  const { data: recent, error: recentError } = await supabase.from("social_boost_orders")
    .select("id").eq("user_id", userId).eq("kind", "rental")
    .contains("metadata", { country_code, provider, duration_hours })
    .gte("created_at", since).limit(1).maybeSingle();
  if (recentError) return json({ error: "Could not check previous rentals. No purchase made." }, 503);
  if (recent) return json({ error: "This number was just purchased. Please wait a moment." }, 429);

  const pricePkr = await rentalPricePkr(country_code, provider, duration_hours);
  if (!pricePkr) return json({ error: "Pricing not available" }, 400);
  const costNgn = pkrToNgn(pricePkr);

  const balance = await getWalletBalance(supabase, userId);
  if (balance < costNgn) {
    return json({ error: "Insufficient wallet balance", required: costNgn, available: balance, shortfall: costNgn - balance }, 402);
  }

  // Provider funds pre-flight: block before any charge if our account cannot cover it.
  const supplier = await otpgetBalancePkr();
  if (supplier.known && supplier.pkr < pricePkr) {
    return json({
      error: "Virtual numbers are temporarily unavailable while we top up our provider account. You have not been charged.",
      unavailable: true,
    }, 503);
  }

  // Rent FIRST — the wallet is charged only after a number is actually issued.
  const r = await otpget("rental", "rentNumber", { country_code, provider, duration_hours });
  const d = r.data as any;
  const phone = d?.phone || d?.number || d?.phone_number;
  if (String(d?.status) !== "200" || !phone) {
    const msg = String(d?.message || r.text || "Rental failed");
    const funds = /balance|insufficient|fund/i.test(msg);
    return json({
      error: funds
        ? "Virtual numbers are temporarily unavailable while we top up our provider account. You have not been charged."
        : msg,
      provider_response: msg,
      unavailable: funds,
    }, funds ? 503 : 502);
  }

  const extId = String(d.order_id ?? d.rental_id ?? "");
  if (!extId) return json({ error: "Provider returned no order ID. Please contact support before retrying." }, 502);
  const rentalId = d.rental_id ? String(d.rental_id) : await resolveRentalId(extId, provider).catch(() => null);
  const { data: result, error } = await supabase.rpc("record_number_purchase", {
    _kind: "rental",
    _user_id: userId, _amount: costNgn, _external_id: extId, _phone: String(phone),
    _label: `${country_code.toUpperCase()} • ${duration_hours}h`,
    _metadata: {
      country_code, provider, duration_hours, rental_id: rentalId, expires: d.expiry_time ?? d.expires ?? null,
      price_pkr: pricePkr, client_token: clientToken || null, raw: d,
    },
  });
  if (error || !result?.order?.id) {
    console.error("Rental recording failed", extId, error?.code);
    return json({ error: "Rental could not be confirmed. Contact support before retrying. Reference: SB-RENT-" + extId }, 500);
  }
  return json({ success: true, ...result, cost_ngn: Number(result.order.cost_ngn), provider_data: { phone: result.order.identifier } });
}

async function handleRentalRenew(supabase: any, userId: string, body: any) {
  const orderId = String(body.order_id || "");
  const duration_hours = String(body.duration_hours || "");
  const clientToken = String(body.client_token || "");
  if (!orderId || !duration_hours) return json({ error: "order_id and duration_hours required" }, 400);

  // Our own record id only — ownership is enforced here.
  const { data: order } = await supabase.from("social_boost_orders")
    .select("*").eq("id", orderId).eq("user_id", userId).maybeSingle();
  if (!order || order.kind !== "rental") return json({ error: "Order not found" }, 404);

  const meta = order.metadata || {};
  const provider = String(meta.provider ?? "2");
  const country_code = String(meta.country_code ?? "");

  // Duplicate renewal guard.
  const renewals: any[] = Array.isArray(meta.renewals) ? meta.renewals : [];
  if (clientToken && renewals.some((x) => x?.client_token === clientToken)) {
    return json({ success: true, duplicate: true, cost_ngn: 0 });
  }
  const lastAt = renewals.length ? Date.parse(renewals[renewals.length - 1]?.at || "") : 0;
  if (lastAt && Date.now() - lastAt < 30_000) {
    return json({ error: "This number was just renewed. Please wait a moment." }, 429);
  }

  const pricePkr = await rentalPricePkr(country_code, provider, duration_hours);
  if (!pricePkr) return json({ error: "Renewal pricing unavailable" }, 400);
  const costNgn = pkrToNgn(pricePkr);

  const balance = await getWalletBalance(supabase, userId);
  if (balance < costNgn) {
    return json({ error: "Insufficient wallet balance", required: costNgn, available: balance, shortfall: costNgn - balance }, 402);
  }

  const supplier = await otpgetBalancePkr();
  if (supplier.known && supplier.pkr < pricePkr) {
    return json({
      error: "Renewals are temporarily unavailable while we top up our provider account. You have not been charged.",
      unavailable: true,
    }, 503);
  }

  // Renew FIRST — charge only after the provider confirms.
  // OTPGet renewRental expects the numeric rental id (not the order id).
  const rentalId = String(meta.rental_id || "") || await resolveRentalId(order.external_id, provider);
  if (!rentalId) return json({ error: "This number can no longer be renewed with the provider" }, 502);
  const r = await otpget("rental", "renewRental", { rental_id: rentalId, duration_hours, provider });
  const d = r.data as any;
  if (String(d?.status) !== "200") {
    return json({ error: d?.message || r.text || "Renewal failed", provider_response: r.text }, 502);
  }

  const ref = `SB-RENEW-${order.id}-${Date.now()}`;
  try {
    await chargeWallet(supabase, userId, costNgn, `Virtual number renewal (${duration_hours}h)`, ref);
  } catch {
    return json({ error: "Could not charge wallet, please contact support with this reference: " + ref }, 500);
  }

  await supabase.from("social_boost_orders").update({
    status: "active",
    metadata: {
      ...meta,
      rental_id: rentalId,
      duration_hours,
      expires: d.expiry_time ?? d.expires ?? meta.expires ?? null,
      renewals: [...renewals, { at: new Date().toISOString(), duration_hours, cost_ngn: costNgn, charge_ref: ref, client_token: clientToken || null }],
      renewal_raw: d,
    },
  }).eq("id", order.id).eq("user_id", userId);

  return json({ success: true, cost_ngn: costNgn, provider_data: d });
}


// ------- Temporary Email -------
// OTPGet email API (stubs/email-handler.php) has TWO different shapes:
//   Server 1: getEmailServices{server:1} -> { domain, services:[{service_code, price, count}] }
//             buyEmail requires service_id (+ optional domain).
//   Server 2: getEmailServices{server:2, site} -> { domains:[{domain, price, count}] }
//             buyEmail requires site + domain.
// Money is only taken AFTER the provider issues an inbox.
async function emailPricePkr(server: string, site: string, serviceId: string, domain: string): Promise<number | null> {
  if (server === "1") {
    const resp = await otpget("email", "getEmailServices", { server: 1 });
    const list = (resp.data as any)?.services ?? [];
    const m = list.find((s: any) => String(s.service_code) === serviceId);
    return m ? Number(m.price) : null;
  }
  const resp = await otpget("email", "getEmailServices", { server: 2, site });
  const doms = (resp.data as any)?.domains ?? [];
  const m = doms.find((d: any) => d.domain === domain);
  return m ? Number(m.price) : null;
}

async function providerCancelEmail(order: any) {
  const server = String(order.metadata?.server ?? "1");
  return await otpget("email", "cancelEmail", { email_id: order.external_id, server });
}

// Refund at most once per order (guarded by the unique-ish RFD reference).
async function refundEmailOnce(supabase: any, order: any, reason: string): Promise<boolean> {
  const ref = `RFD-EMAIL-${order.id}`;
  const { data: existing } = await supabase.from("transactions").select("id").eq("reference", ref).maybeSingle();
  if (existing) return false;
  await refundWallet(supabase, order.user_id, Number(order.cost_ngn), reason, ref);
  return true;
}

async function handleEmailBuy(supabase: any, userId: string, body: any) {
  const server = String(body.server || "1");
  const site = String(body.site || "");
  const serviceId = String(body.service_id || "");
  const domain = String(body.domain || "");
  const clientToken = String(body.client_token || "");
  if (!["1", "2"].includes(server)) return json({ error: "Invalid server" }, 400);
  if (server === "1" && !serviceId) return json({ error: "service required" }, 400);
  if (server === "2" && (!site || !domain)) return json({ error: "site and domain required" }, 400);

  // Idempotency: the same click/refresh must never buy twice.
  if (clientToken) {
    const { data: dupe } = await supabase.from("social_boost_orders")
      .select("*").eq("user_id", userId).eq("kind", "email")
      .contains("metadata", { client_token: clientToken }).maybeSingle();
    if (dupe) return json({ success: true, duplicate: true, order: dupe, email: dupe.identifier, cost_ngn: Number(dupe.cost_ngn) });
  }

  const pricePkr = await emailPricePkr(server, site, serviceId, domain);
  if (!pricePkr) return json({ error: "This inbox is not available right now" }, 400);
  const costNgn = pkrToNgn(pricePkr);

  const balance = await getWalletBalance(supabase, userId);
  if (balance < costNgn) {
    return json({ error: "Insufficient wallet balance", required: costNgn, available: balance, shortfall: costNgn - balance }, 402);
  }

  // Buy FIRST — nothing is charged unless the provider hands over an inbox.
  const params: Record<string, string | number> = server === "1"
    ? { server: 1, service_id: serviceId, ...(domain ? { domain } : {}) }
    : { server: 2, site, domain };
  const r = await otpget("email", "buyEmail", params);
  const d = r.data as any;
  if (!d || String(d.status) !== "200" || !d.email) {
    const msg = String(d?.message || "Email purchase failed");
    const friendly = msg.includes("BANNED_EMAIL_ACTIVATIONS")
      ? "This provider server is unavailable for our account right now. Please use the other server."
      : msg.includes("No mails yet") || msg.includes("No email available")
      ? "No inboxes left for this service right now. Try another one."
      : msg;
    return json({ error: friendly, provider_response: msg }, 502);
  }

  // Provider may report the exact charged price — always bill from provider data.
  const chargedPkr = Number(d.price) > 0 ? Number(d.price) : pricePkr;
  const finalNgn = pkrToNgn(chargedPkr);

  const ref = `SB-EMAIL-${d.email_id}`;
  try {
    await chargeWallet(supabase, userId, finalNgn, `Temporary email (${d.email})`, ref);
  } catch {
    await otpget("email", "cancelEmail", { email_id: String(d.email_id), server });
    return json({ error: "Could not charge wallet, purchase cancelled" }, 500);
  }

  const { data: order } = await supabase.from("social_boost_orders").insert({
    user_id: userId, kind: "email", provider: "otpget", external_id: String(d.email_id),
    label: server === "1" ? `${d.service || serviceId} • ${d.domain || domain}` : `${site} • ${domain}`,
    identifier: d.email, status: "waiting", cost_ngn: finalNgn,
    metadata: { site, domain: d.domain || domain, server, service_id: serviceId, charge_ref: ref, price_pkr: chargedPkr, client_token: clientToken || null },
  }).select().single();

  return json({ success: true, order, email: d.email, cost_ngn: finalNgn, server });
}

// Server-side inbox polling: keeps the database status authoritative and
// auto-refunds inboxes the provider has expired/lost.
async function handleEmailStatus(supabase: any, userId: string, body: any) {
  const orderId = String(body.order_id || "");
  const { data: order } = await supabase.from("social_boost_orders").select("*").eq("id", orderId).eq("user_id", userId).maybeSingle();
  if (!order || order.kind !== "email") return json({ error: "Order not found" }, 404);
  if (order.status !== "waiting") {
    return json({ success: true, status: order.status, code: order.metadata?.code ?? null, messages: order.metadata?.messages ?? [] });
  }

  const server = String(order.metadata?.server ?? "1");
  const r = await otpget("email", "getEmailCode", { email_id: order.external_id, server });
  const d = r.data as any;
  const status = String(d?.status ?? "");

  if (status === "200" && Array.isArray(d.messages) && d.messages.length) {
    const first = d.messages[0];
    const code = String(first.code || "");
    await supabase.from("social_boost_orders")
      .update({ status: "received", metadata: { ...(order.metadata || {}), code, messages: d.messages } })
      .eq("id", orderId).eq("status", "waiting");
    return json({ success: true, status: "received", code, messages: d.messages });
  }

  // 300 = cancelled at provider, 404 = activation no longer exists (expired).
  if (status === "300" || status === "404") {
    const newStatus = status === "404" ? "expired" : "cancelled";
    const { data: upd } = await supabase.from("social_boost_orders")
      .update({ status: newStatus }).eq("id", orderId).eq("status", "waiting").select().maybeSingle();
    let refunded = false;
    if (upd) refunded = await refundEmailOnce(supabase, order, `Refund: temporary email ${newStatus}`);
    return json({ success: true, status: newStatus, refunded });
  }

  return json({ success: true, status: "waiting", provider_status: status });
}

async function handleEmailCancel(supabase: any, userId: string, body: any) {
  const orderId = String(body.order_id || "");
  const { data: order } = await supabase.from("social_boost_orders").select("*").eq("id", orderId).eq("user_id", userId).maybeSingle();
  if (!order || order.kind !== "email") return json({ error: "Order not found" }, 404);
  if (order.status !== "waiting") return json({ error: "This email can no longer be cancelled" }, 400);

  const r = await providerCancelEmail(order);
  const d = r.data as any;
  const st = String(d?.status ?? "");
  if (st !== "200" && st !== "404") {
    return json({ error: d?.message || "Provider refused the cancellation" }, 502);
  }

  // Conditional update: only the first cancel wins, so no double refunds.
  const { data: upd } = await supabase.from("social_boost_orders")
    .update({ status: "cancelled" }).eq("id", orderId).eq("status", "waiting").select().maybeSingle();
  const refunded = upd ? await refundEmailOnce(supabase, order, "Refund: cancelled email order") : false;
  return json({ success: true, refunded });
}



// ------- eSIM -------
// Supplier account balance (USD). `known:false` means we could not read it, in
// which case we let the provider itself decide rather than blocking sales.
async function esimBalance(): Promise<{ known: boolean; usd: number }> {
  try {
    const r = await esim("balance/query", {});
    const obj = r.data?.obj ?? {};
    const raw = obj.balance ?? obj.amount ?? obj.availableBalance;
    const n = Number(raw);
    if (!r.ok || !isFinite(n)) return { known: false, usd: 0 };
    // eSIM Access reports money in 1/10000 USD units.
    return { known: true, usd: n / 10000 };
  } catch {
    return { known: false, usd: 0 };
  }
}

async function handleEsimBuy(supabase: any, userId: string, body: any) {
  const packageCode = String(body.package_code || "");
  const count = Math.max(1, Math.min(5, Number(body.count || 1)));
  if (!packageCode) return json({ error: "package_code required" }, 400);

  // Verify price server-side
  const listResp = await esim("package/list", { packageCode });
  const pkg = listResp.data?.obj?.packageList?.[0];
  if (!pkg) return json({ error: "Package not found" }, 400);
  const priceUsd = Number(pkg.price) / 10000; // eSIM Access returns price in 1/10000 USD
  const totalUsd = priceUsd * count;
  const rate = await getUsdToNgn(supabase);
  const costNgn = usdToNgn(totalUsd, rate);

  const balance = await getWalletBalance(supabase, userId);
  if (balance < costNgn) {
    return json({ error: "Insufficient wallet balance", required: costNgn, available: balance, shortfall: costNgn - balance }, 402);
  }

  // Provider funds pre-flight: eSIM Access debits our supplier account, so a dry
  // account can only produce a charge-then-refund loop. Block before any charge.
  const supplier = await esimBalance();
  if (supplier.known && supplier.usd < totalUsd) {
    return json({
      error: "eSIM plans are temporarily unavailable while we top up our supplier account. You have not been charged.",
      unavailable: true,
    }, 503);
  }

  const ref = `SB-ESIM-${Date.now()}`;
  const transactionId = `VP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  // Order FIRST — the wallet is charged only once the provider accepts the order.
  const orderResp = await esim("esim/order", {
    transactionId,
    amount: pkg.price * count,
    packageInfoList: [{ packageCode, count, price: pkg.price }],
  });

  if (!orderResp.ok || !orderResp.data?.success) {
    const msg = String(orderResp.data?.errorMsg || "");
    const funds = /balance|insufficient|fund/i.test(msg);
    return json({
      error: funds
        ? "eSIM plans are temporarily unavailable while we top up our supplier account. You have not been charged."
        : (msg || "eSIM order failed"),
      unavailable: funds,
    }, funds ? 503 : 502);
  }

  try {
    await chargeWallet(supabase, userId, costNgn, `eSIM: ${pkg.name}`, ref);
  } catch (_e) {
    return json({ error: "Could not charge wallet, please contact support with this reference: " + transactionId }, 500);
  }
  const orderNo = orderResp.data?.obj?.orderNo;

  // Poll query briefly for QR
  let qr: string | null = null;
  let iccid: string | null = null;
  let esimData: any = null;
  for (let i = 0; i < 4; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const q = await esim("esim/query", { orderNo, pager: { pageNum: 1, pageSize: 20 } });
    const first = q.data?.obj?.esimList?.[0];
    if (first?.qrCodeUrl || first?.ac) {
      qr = first.qrCodeUrl || first.ac;
      iccid = first.iccid;
      esimData = first;
      break;
    }
  }

  const { data: order } = await supabase.from("social_boost_orders").insert({
    user_id: userId, kind: "esim", provider: "esim_access", external_id: orderNo,
    label: pkg.name, identifier: iccid || orderNo, qr_code: qr, activation_data: esimData,
    status: qr ? "active" : "provisioning", cost_ngn: costNgn,
    metadata: { packageCode, count, priceUsd: totalUsd, rate, charge_ref: ref, package: pkg },
  }).select().single();

  return json({ success: true, order, orderNo, qr, iccid, cost_ngn: costNgn });
}

async function handleEsimRefresh(supabase: any, userId: string, body: any) {
  const orderId = String(body.order_id || "");
  const { data: order } = await supabase.from("social_boost_orders").select("*").eq("id", orderId).eq("user_id", userId).maybeSingle();
  if (!order || order.kind !== "esim") return json({ error: "Order not found" }, 404);
  const q = await esim("esim/query", { orderNo: order.external_id, pager: { pageNum: 1, pageSize: 20 } });
  const first = q.data?.obj?.esimList?.[0];
  if (first) {
    await supabase.from("social_boost_orders").update({
      qr_code: first.qrCodeUrl || first.ac || order.qr_code,
      identifier: first.iccid || order.identifier,
      activation_data: first,
      status: first.esimStatus === "IN_USE" || first.esimStatus === "GOT_RESOURCE" ? "active" : order.status,
    }).eq("id", orderId);
  }
  return json({ success: true, esim: first });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const authHeader = req.headers.get("authorization");
    const anonClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader || "" } },
    });
    const { data: { user }, error: authErr } = await anonClient.auth.getUser();
    if (authErr || !user) return json({ error: "Unauthorized" }, 401);
    const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || "");
    switch (action) {
      case "otp.buy": return await handleOtpBuy(supabase, user.id, body);
      case "otp.setStatus": return handleOtpSetStatus(supabase, user.id, body);
      case "otp.status": return handleOtpStatus(supabase, user.id, body);

      case "rental.rent": return await handleRentalRent(supabase, user.id, body);
      case "rental.renew": return handleRentalRenew(supabase, user.id, body);
      case "rental.list": return handleRentalList(supabase, user.id);
      case "rental.sms": return handleRentalSms(supabase, user.id, body);

      case "email.buy": return handleEmailBuy(supabase, user.id, body);
      case "email.status": return handleEmailStatus(supabase, user.id, body);
      case "email.cancel": return handleEmailCancel(supabase, user.id, body);
      case "esim.buy": return handleEsimBuy(supabase, user.id, body);
      case "esim.refresh": return handleEsimRefresh(supabase, user.id, body);
      case "esim.availability": {
        const b = await esimBalance();
        return json({ success: true, available: !b.known || b.usd > 0, supplier_known: b.known });
      }
      default: return json({ error: `Unknown action: ${action}` }, 400);
    }
  } catch (err) {
    console.error("social-boost-purchase error:", err);
    return json({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});
