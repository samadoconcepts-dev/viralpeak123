// Server-side proxy for eSIM Access (esimaccess.com) read-only endpoints.
// Purchases go through `social-boost-purchase` so wallet is deducted atomically.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const ACCESS_CODE = Deno.env.get("ESIM_ACCESS_CODE");
const ACCESS_SECRET = Deno.env.get("ESIM_ACCESS_SECRET");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY");
const BASE = "https://api.esimaccess.com/api/v1/open";

const ALLOWED = new Set([
  "package/list",
]);

async function sign(timestamp: string, requestId: string, body: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(ACCESS_SECRET || ""),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const message = `${timestamp}${requestId}${ACCESS_CODE || ""}${body}`;
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function callEsim(path: string, payload: Record<string, unknown> = {}) {
  const body = JSON.stringify(payload);
  const timestamp = String(Date.now());
  const requestId = crypto.randomUUID();
  const signature = await sign(timestamp, requestId, body);
  const res = await fetch(`${BASE}/${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "RT-AccessCode": ACCESS_CODE || "",
      "RT-Timestamp": timestamp,
      "RT-RequestID": requestId,
      "RT-Signature": signature,
      "RT-AuthType": "KEY_PAIR",
    },
    body,
  });
  const text = await res.text();
  let json: unknown;
  try { json = JSON.parse(text); } catch { json = { raw: text }; }
  return { ok: res.ok, status: res.status, data: json };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    return new Response(JSON.stringify({ error: "eSIM catalog is unavailable" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const authHeader = req.headers.get("authorization") || "";
  const authClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error: authError } = await authClient.auth.getUser();
  if (authError || !user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  if (!ACCESS_CODE || !ACCESS_SECRET) {
    return new Response(JSON.stringify({ error: "eSIM Access credentials not configured" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  try {
    const body = await req.json().catch(() => ({}));
    const path = String(body?.path || "").replace(/^\/+/, "");
    if (!ALLOWED.has(path)) {
      return new Response(JSON.stringify({ error: `Unsupported path: ${path}` }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const payload = (body?.payload && typeof body.payload === "object") ? body.payload : {};
    const result = await callEsim(path, payload);
    return new Response(JSON.stringify(result), {
      status: result.ok ? 200 : 502,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : String(err) }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
