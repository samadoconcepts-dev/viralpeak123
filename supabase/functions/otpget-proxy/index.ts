import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

// Server-side proxy for OTPGet.com. Keeps OTPGET_API_KEY off the client.
// SECURITY: authenticated users only, and CATALOG (read-only) actions only.
// Every action that spends money, issues a number/inbox, or reads someone's
// messages goes through the `social-boost-purchase` function, which scopes
// records to the signed-in user. The shared provider account is never exposed.
// Docs: https://otpget.com/docs

const API_KEY = Deno.env.get('OTPGET_API_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;
const BASE = 'https://otpget.com/stubs';

type Handler = 'sms' | 'rental' | 'email';

const HANDLERS: Record<Handler, string> = {
  sms: `${BASE}/handler_api.php`,
  rental: `${BASE}/rental-handler.php`,
  email: `${BASE}/email-handler.php`,
};

// Catalog-only allowlist. Nothing here issues, reads or cancels an activation.
const ALLOWED_ACTIONS: Record<Handler, Set<string>> = {
  sms: new Set([
    'getCountries',
    'getServices',
  ]),
  rental: new Set([
    'getRentalCountries',
    'getRentalPricing',
    'getAvailableRentals',
  ]),
  email: new Set([
    'getEmailServices',
  ]),
};


// Sanitize scalar params to strings; drop anything unsafe.
function toParams(input: Record<string, unknown> | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!input) return out;
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined || v === null) continue;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      // OTPGet uses simple alphanum keys; guard param names
      if (!/^[a-zA-Z_][a-zA-Z0-9_]{0,40}$/.test(k)) continue;
      out[k] = String(v);
    }
  }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (!API_KEY) {
    return new Response(
      JSON.stringify({ error: 'OTPGET_API_KEY is not configured' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }

  try {
    // Authentication is mandatory: no anonymous access to the provider gateway.
    const authHeader = req.headers.get('authorization') || '';
    const anonClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authErr } = await anonClient.auth.getUser();
    if (authErr || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const handler = (body?.handler ?? 'sms') as Handler;
    const action = String(body?.action ?? '');
    const params = toParams(body?.params);


    if (!HANDLERS[handler]) {
      return new Response(
        JSON.stringify({ error: `Unknown handler: ${handler}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }
    if (!ALLOWED_ACTIONS[handler].has(action)) {
      return new Response(
        JSON.stringify({ error: `Unsupported action for ${handler}: ${action}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const qs = new URLSearchParams({ api_key: API_KEY, action, ...params });
    const url = `${HANDLERS[handler]}?${qs.toString()}`;

    const upstream = await fetch(url, { method: 'GET' });
    const text = await upstream.text();

    // JSON handlers: rental + email (always JSON). SMS handler: mostly plain text,
    // but getCountries / getServices return JSON. Try JSON parse, fall back to text.
    let json: unknown = null;
    try {
      json = JSON.parse(text);
    } catch {
      json = null;
    }

    return new Response(
      JSON.stringify({
        ok: upstream.ok,
        status: upstream.status,
        format: json !== null ? 'json' : 'text',
        data: json !== null ? json : text.trim(),
      }),
      {
        status: upstream.ok ? 200 : 502,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: err instanceof Error ? err.message : String(err) }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }
});
