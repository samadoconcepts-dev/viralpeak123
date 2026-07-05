import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';

// Server-side proxy for TMPTel. Keeps TMPTEL_API_KEY off the client.
// Supported TMPTel surfaces per provider docs:
//   - Virtual Numbers (per-app SMS rental)
//   - Long-Term Numbers (dedicated rentals)
//   - eSIM Marketplace (prepaid travel eSIM)
// OTP Numbers and Temporary Email are NOT offered by TMPTel and remain
// disabled in the UI until a compatible provider is connected.

const TMPTEL_API_KEY = Deno.env.get('TMPTEL_API_KEY');
const TMPTEL_BASE_URL = Deno.env.get('TMPTEL_BASE_URL') ?? 'https://api.tmptel.io';

type Action = 'ping' | 'list-services' | 'list-countries' | 'list-esim-plans';

const ACTION_PATHS: Record<Action, string> = {
  ping: '/v1/health',
  'list-services': '/v1/services',
  'list-countries': '/v1/countries',
  'list-esim-plans': '/v1/esim/plans',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (!TMPTEL_API_KEY) {
    return new Response(
      JSON.stringify({ error: 'TMPTEL_API_KEY is not configured' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }

  try {
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const action = (body?.action ?? 'ping') as Action;
    const path = ACTION_PATHS[action];
    if (!path) {
      return new Response(
        JSON.stringify({ error: `Unknown action: ${action}` }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
      );
    }

    const upstream = await fetch(`${TMPTEL_BASE_URL}${path}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${TMPTEL_API_KEY}`,
        'Accept': 'application/json',
      },
    });

    const text = await upstream.text();
    let parsed: unknown = text;
    try { parsed = JSON.parse(text); } catch { /* keep raw */ }

    return new Response(
      JSON.stringify({ ok: upstream.ok, status: upstream.status, data: parsed }),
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
