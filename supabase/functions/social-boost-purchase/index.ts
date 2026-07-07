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
    email: `${OTPGET_BASE}/email_handler.php`,
  } as const;
  const qs = new URLSearchParams({ api_key: OTPGET_API_KEY || "", action, ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) });
  const res = await fetch(`${paths[handler]}?${qs.toString()}`);
  const text = await res.text();
  let js: unknown = null;
  try { js = JSON.parse(text); } catch { js = null; }
  return { ok: res.ok, text: text.trim(), data: js };
}

async function signEsim(body: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(ESIM_ACCESS_SECRET || ""), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(body));
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function esim(path: string, payload: Record<string, unknown>) {
  const body = JSON.stringify(payload);
  const signature = await signEsim(body);
  const res = await fetch(`${ESIM_BASE}/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "RT-AccessCode": ESIM_ACCESS_CODE || "",
      "X-Signature": signature,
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
  const { error } = await supabase.from("transactions").insert({
    user_id: userId, type: "spend", amount, method: "wallet", status: "completed",
    description, reference,
  });
  if (error) throw new Error("Failed to charge wallet: " + error.message);
}

async function refundWallet(supabase: any, userId: string, amount: number, description: string, reference: string) {
  await supabase.from("transactions").insert({
    user_id: userId, type: "deposit", amount, method: "wallet_refund", status: "completed",
    description, reference,
  });
}

// ------- OTP Numbers -------
async function handleOtpBuy(supabase: any, userId: string, body: any) {
  const country = String(body.country || "");
  const service = String(body.service || "");
  if (!country || !service) return json({ error: "country and service required" }, 400);

  // Look up price via getPrices
  const pricesResp = await otpget("sms", "getPrices", { country, service });
  const pricesData = pricesResp.data as any;
  const pricePkr = Number(pricesData?.[country]?.[service]?.cost ?? pricesData?.[service]?.cost ?? 0);
  if (!pricePkr) return json({ error: "Price unavailable for this service/country" }, 400);
  const costNgn = pkrToNgn(pricePkr);

  const balance = await getWalletBalance(supabase, userId);
  if (balance < costNgn) {
    return json({ error: "Insufficient wallet balance", required: costNgn, available: balance, shortfall: costNgn - balance }, 402);
  }

  const ref = `SB-OTP-${Date.now()}`;
  await chargeWallet(supabase, userId, costNgn, `OTP number (${service})`, ref);

  const r = await otpget("sms", "getNumber", { service, country, type: 1 });
  if (!r.text.startsWith("ACCESS_NUMBER:")) {
    await refundWallet(supabase, userId, costNgn, `Refund: OTP purchase failed`, `RFD-${ref}`);
    return json({ error: r.text || "Provider failed to assign a number" }, 502);
  }
  const [, extId, phone] = r.text.split(":");

  const { data: order } = await supabase.from("social_boost_orders").insert({
    user_id: userId, kind: "otp", provider: "otpget", external_id: extId,
    label: `${service} • ${country}`, identifier: phone, status: "waiting",
    cost_ngn: costNgn, metadata: { service, country, charge_ref: ref },
  }).select().single();

  return json({ success: true, order, phone, external_id: extId, cost_ngn: costNgn });
}

async function handleOtpSetStatus(supabase: any, userId: string, body: any) {
  const orderId = String(body.order_id || "");
  const status = Number(body.status);
  if (!orderId || ![3, 6, 8].includes(status)) return json({ error: "order_id and valid status required" }, 400);

  const { data: order } = await supabase.from("social_boost_orders").select("*").eq("id", orderId).eq("user_id", userId).maybeSingle();
  if (!order) return json({ error: "Order not found" }, 404);

  const r = await otpget("sms", "setStatus", { id: order.external_id, status });
  if (r.text === "ACCESS_READY") {
    // Cancelled — refund
    await refundWallet(supabase, userId, Number(order.cost_ngn), `Refund: cancelled OTP order`, `RFD-${order.id}`);
    await supabase.from("social_boost_orders").update({ status: "cancelled" }).eq("id", orderId);
    return json({ success: true, refunded: true });
  }
  if (r.text === "ACCESS_FINISH") {
    await supabase.from("social_boost_orders").update({ status: "completed" }).eq("id", orderId);
    return json({ success: true });
  }
  return json({ error: r.text || "Failed" }, 400);
}

// ------- Rental Numbers -------
async function handleRentalRent(supabase: any, userId: string, body: any) {
  const country_code = String(body.country_code || "");
  const provider = String(body.provider || "2");
  const duration_hours = String(body.duration_hours || "");
  if (!country_code || !duration_hours) return json({ error: "country_code and duration_hours required" }, 400);

  const pricingResp = await otpget("rental", "getRentalPricing", { country_code, provider });
  const list = (pricingResp.data as any)?.pricing ?? [];
  const row = list.find((p: any) => String(p.duration_hours) === duration_hours);
  if (!row) return json({ error: "Pricing not available" }, 400);
  const pricePkr = Number(row.price);
  const costNgn = pkrToNgn(pricePkr);

  const balance = await getWalletBalance(supabase, userId);
  if (balance < costNgn) {
    return json({ error: "Insufficient wallet balance", required: costNgn, available: balance, shortfall: costNgn - balance }, 402);
  }

  const ref = `SB-RENT-${Date.now()}`;
  await chargeWallet(supabase, userId, costNgn, `Long-term rental (${duration_hours}h)`, ref);

  const r = await otpget("rental", "rentNumber", { country_code, provider, duration_hours });
  const d = r.data as any;
  if (d?.status !== "200") {
    await refundWallet(supabase, userId, costNgn, `Refund: rental failed`, `RFD-${ref}`);
    return json({ error: d?.message || "Rental failed" }, 502);
  }

  const { data: order } = await supabase.from("social_boost_orders").insert({
    user_id: userId, kind: "rental", provider: "otpget", external_id: String(d.order_id ?? d.rental_id ?? ""),
    label: `${country_code.toUpperCase()} • ${duration_hours}h`, identifier: d.phone || d.number,
    status: "active", cost_ngn: costNgn,
    metadata: { country_code, provider, duration_hours, expires: d.expires, charge_ref: ref, raw: d },
  }).select().single();

  return json({ success: true, order, cost_ngn: costNgn, provider_data: d });
}

async function handleRentalRenew(supabase: any, userId: string, body: any) {
  const orderId = String(body.order_id || "");
  const externalId = String(body.external_id || "");
  const duration_hours = String(body.duration_hours || "");
  if ((!orderId && !externalId) || !duration_hours) return json({ error: "order id and duration_hours required" }, 400);

  const q = supabase.from("social_boost_orders").select("*").eq("user_id", userId).eq("kind", "rental");
  const { data: rows } = externalId
    ? await q.eq("external_id", externalId).limit(1)
    : await q.eq("id", orderId).limit(1);
  const order = rows?.[0];
  if (!order || order.kind !== "rental") return json({ error: "Order not found" }, 404);
  const meta = order.metadata || {};
  const provider = String(meta.provider ?? "2");
  const country_code = String(meta.country_code ?? "");

  const pricingResp = await otpget("rental", "getRentalPricing", { country_code, provider });
  const list = (pricingResp.data as any)?.pricing ?? [];
  const row = list.find((p: any) => String(p.duration_hours) === duration_hours);
  if (!row) return json({ error: "Renewal pricing unavailable" }, 400);
  const costNgn = pkrToNgn(Number(row.price));

  const balance = await getWalletBalance(supabase, userId);
  if (balance < costNgn) {
    return json({ error: "Insufficient wallet balance", required: costNgn, available: balance, shortfall: costNgn - balance }, 402);
  }

  const ref = `SB-RENEW-${Date.now()}`;
  await chargeWallet(supabase, userId, costNgn, `Rental renewal (${duration_hours}h)`, ref);
  const r = await otpget("rental", "renewRental", { order_id: order.external_id, duration_hours, provider });
  const d = r.data as any;
  if (d?.status !== "200") {
    await refundWallet(supabase, userId, costNgn, `Refund: renewal failed`, `RFD-${ref}`);
    return json({ error: d?.message || "Renewal failed" }, 502);
  }
  await supabase.from("social_boost_orders").update({
    metadata: { ...meta, duration_hours, last_renewal: new Date().toISOString(), renewal_raw: d },
  }).eq("id", orderId);
  return json({ success: true, cost_ngn: costNgn, provider_data: d });
}

// ------- Temporary Email -------
async function handleEmailBuy(supabase: any, userId: string, body: any) {
  const site = String(body.site || "");
  const domain = String(body.domain || "");
  const server = String(body.server || "2");
  if (!site || !domain) return json({ error: "site and domain required" }, 400);

  const svcResp = await otpget("email", "getEmailServices", { server, site });
  const doms = (svcResp.data as any)?.domains ?? [];
  const match = doms.find((d: any) => d.domain === domain);
  if (!match) return json({ error: "Domain not available for this site" }, 400);
  const pricePkr = Number(match.price);
  const costNgn = pkrToNgn(pricePkr);

  const balance = await getWalletBalance(supabase, userId);
  if (balance < costNgn) {
    return json({ error: "Insufficient wallet balance", required: costNgn, available: balance, shortfall: costNgn - balance }, 402);
  }

  const ref = `SB-EMAIL-${Date.now()}`;
  await chargeWallet(supabase, userId, costNgn, `Temporary email (${domain})`, ref);

  const r = await otpget("email", "buyEmail", { server, domain, site });
  const d = r.data as any;
  if (d?.status !== "200") {
    await refundWallet(supabase, userId, costNgn, `Refund: email purchase failed`, `RFD-${ref}`);
    return json({ error: d?.message || "Email purchase failed" }, 502);
  }

  const { data: order } = await supabase.from("social_boost_orders").insert({
    user_id: userId, kind: "email", provider: "otpget", external_id: String(d.email_id),
    label: `${site} • ${domain}`, identifier: d.email, status: "waiting", cost_ngn: costNgn,
    metadata: { site, domain, server, charge_ref: ref },
  }).select().single();

  return json({ success: true, order, email: d.email, cost_ngn: costNgn });
}

async function handleEmailCancel(supabase: any, userId: string, body: any) {
  const orderId = String(body.order_id || "");
  const { data: order } = await supabase.from("social_boost_orders").select("*").eq("id", orderId).eq("user_id", userId).maybeSingle();
  if (!order) return json({ error: "Order not found" }, 404);
  await otpget("email", "cancelEmail", { email_id: order.external_id, server: order.metadata?.server ?? 2 });
  await refundWallet(supabase, userId, Number(order.cost_ngn), `Refund: cancelled email order`, `RFD-${order.id}`);
  await supabase.from("social_boost_orders").update({ status: "cancelled" }).eq("id", orderId);
  return json({ success: true, refunded: true });
}

// ------- eSIM -------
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

  const ref = `SB-ESIM-${Date.now()}`;
  const transactionId = `VP-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  await chargeWallet(supabase, userId, costNgn, `eSIM: ${pkg.name}`, ref);

  const orderResp = await esim("esim/order", {
    transactionId,
    amount: pkg.price * count,
    packageInfoList: [{ packageCode, count, price: pkg.price }],
  });

  if (!orderResp.ok || !orderResp.data?.success) {
    await refundWallet(supabase, userId, costNgn, `Refund: eSIM order failed`, `RFD-${ref}`);
    return json({ error: orderResp.data?.errorMsg || "eSIM order failed" }, 502);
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
      case "otp.buy": return handleOtpBuy(supabase, user.id, body);
      case "otp.setStatus": return handleOtpSetStatus(supabase, user.id, body);
      case "rental.rent": return handleRentalRent(supabase, user.id, body);
      case "rental.renew": return handleRentalRenew(supabase, user.id, body);
      case "email.buy": return handleEmailBuy(supabase, user.id, body);
      case "email.cancel": return handleEmailCancel(supabase, user.id, body);
      case "esim.buy": return handleEsimBuy(supabase, user.id, body);
      case "esim.refresh": return handleEsimRefresh(supabase, user.id, body);
      default: return json({ error: `Unknown action: ${action}` }, 400);
    }
  } catch (err) {
    console.error("social-boost-purchase error:", err);
    return json({ error: err instanceof Error ? err.message : String(err) }, 500);
  }
});