import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-internal-service, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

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

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const admin = createClient(supabaseUrl, serviceKey);

  try {
    // Auth: admin users only (internal service calls allowed via shared header).
    const internal = req.headers.get("x-internal-service") === "catalog-import";
    if (!internal) {
      const token = req.headers.get("authorization")?.replace("Bearer ", "");
      if (!token) return json({ error: "Unauthorized" }, 401);
      const { data: userData } = await admin.auth.getUser(token);
      const uid = userData?.user?.id;
      if (!uid) return json({ error: "Unauthorized" }, 401);
      const { data: isAdmin } = await admin.rpc("has_role", { _user_id: uid, _role: "admin" });
      if (!isAdmin) return json({ error: "Admin access required" }, 403);
    }

    const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
    const slug: string = body.slug || "smmfollowom";

    const { data: provider, error: pErr } = await admin
      .from("smm_providers")
      .select("id, name, slug, api_url, api_key_encrypted, currency")
      .eq("slug", slug)
      .maybeSingle();

    if (pErr || !provider) return json({ error: `Provider '${slug}' not found` }, 404);

    const apiKey = decryptKey(provider.api_key_encrypted);
    const form = new URLSearchParams();
    form.append("key", apiKey);
    form.append("action", "services");

    const resp = await fetch(provider.api_url, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: form.toString(),
    });
    const text = await resp.text();
    let payload: unknown;
    try {
      payload = JSON.parse(text);
    } catch {
      return json({ error: "Provider returned non-JSON", status: resp.status, body: text.slice(0, 500) }, 502);
    }
    if (!Array.isArray(payload)) {
      return json({ error: "Provider error", status: resp.status, body: payload }, 502);
    }

    const rows = (payload as Record<string, unknown>[]).map((s) => ({
      provider_id: provider.id,
      external_service_id: String(s.service ?? s.id ?? ""),
      name: String(s.name ?? ""),
      category: String(s.category ?? ""),
      type: s.type ? String(s.type) : null,
      rate: Number(s.rate ?? 0) || 0,
      min_order: parseInt(String(s.min ?? 0), 10) || 0,
      max_order: parseInt(String(s.max ?? 0), 10) || 0,
      refill: s.refill === true || s.refill === "true",
      cancel: s.cancel === true || s.cancel === "true",
      currency: provider.currency || "USD",
      raw: s,
      fetched_at: new Date().toISOString(),
    })).filter((r) => r.external_service_id && r.name);

    let imported = 0;
    for (let i = 0; i < rows.length; i += 250) {
      const chunk = rows.slice(i, i + 250);
      const { error } = await admin
        .from("provider_catalog_services")
        .upsert(chunk, { onConflict: "provider_id,external_service_id" });
      if (error) return json({ error: error.message, imported }, 500);
      imported += chunk.length;
    }

    return json({
      provider: provider.name,
      fetched: (payload as unknown[]).length,
      imported,
    });
  } catch (e) {
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});
