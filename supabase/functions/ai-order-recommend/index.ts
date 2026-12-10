import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function detectPlatform(link: string): string {
  if (link.includes("instagram.com")) return "Instagram";
  if (link.includes("tiktok.com")) return "TikTok";
  if (link.includes("youtube.com") || link.includes("youtu.be")) return "YouTube";
  if (link.includes("twitter.com") || link.includes("x.com")) return "Twitter";
  return "Unknown";
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const authHeader = req.headers.get("authorization") || "";
    if (!supabaseUrl || !anonKey || !authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const authClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: authError } = await authClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { link } = await req.json();
    if (typeof link !== "string" || link.length < 8 || link.length > 2000) {
      return new Response(JSON.stringify({ error: "A valid link is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const platform = detectPlatform(link);
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiApiKey) throw new Error("GEMINI_API_KEY not configured");

    const prompt = `You are a social media growth advisor for an SMM platform. A user pasted this link: "${link}"
Detected platform: ${platform}

Analyze and return JSON with this exact structure (no markdown):
{
  "platform": "${platform}",
  "linkType": "profile|post|video|reel|story",
  "recommendations": [
    {
      "service": "service name",
      "quantity": 1000,
      "price": 2.50,
      "reason": "why this helps",
      "quality": "Premium|Standard|Economy",
      "deliveryTime": "1-2 hours",
      "refillPolicy": "30 days",
      "dropRate": "< 5%"
    }
  ],
  "insights": {
    "riskLevel": "low|medium|high",
    "explanation": "brief analysis of the order",
    "growthTip": "actionable advice"
  }
}

Provide 2-3 relevant recommendations. Be realistic with pricing.`;

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
      {
      method: "POST",
      headers: {
        "x-goog-api-key": geminiApiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: "You are a social media growth advisor. Return only valid JSON, no markdown fences." }],
        },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
      },
    );

    if (!response.ok) {
      const status = response.status;
      if (status === 429) {
        return new Response(JSON.stringify({ error: "Rate limited. Please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      throw new Error(`Gemini API error: ${status}`);
    }

    const data = await response.json();
    let content = data.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text ?? "").join("") || "";
    // Strip markdown fences if present
    content = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();

    const parsed = JSON.parse(content);
    return new Response(JSON.stringify(parsed), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("ai-order-recommend error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
