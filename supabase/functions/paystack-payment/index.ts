import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const PAYSTACK_SECRET_KEY = Deno.env.get("PAYSTACK_SECRET_KEY");
  if (!PAYSTACK_SECRET_KEY) {
    return new Response(JSON.stringify({ error: "PAYSTACK_SECRET_KEY not configured" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  try {
    const { action, ...body } = await req.json();

    // Get user from auth header
    const authHeader = req.headers.get("authorization");
    const supabaseClient = createClient(supabaseUrl, supabaseServiceKey);
    
    const anonClient = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: authHeader || "" } },
    });
    const { data: { user }, error: authError } = await anonClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "initialize") {
      // Initialize a Paystack transaction
      const { amount, email } = body;
      if (!amount || amount < 100) {
        return new Response(JSON.stringify({ error: "Minimum deposit is $1.00" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const reference = `BZP-${user.id.slice(0, 8)}-${Date.now()}`;

      const psResponse = await fetch("https://api.paystack.co/transaction/initialize", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email || user.email,
          amount, // amount in kobo/cents
          reference,
          currency: "USD",
          callback_url: body.callback_url,
        }),
      });

      const psData = await psResponse.json();
      if (!psResponse.ok || !psData.status) {
        console.error("Paystack init error:", psData);
        return new Response(JSON.stringify({ error: psData.message || "Failed to initialize payment" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Create pending transaction
      await supabaseClient.from("transactions").insert({
        user_id: user.id,
        type: "deposit",
        amount: amount / 100, // convert from kobo to dollars
        method: "paystack",
        status: "pending",
        description: "Paystack deposit (pending)",
        reference,
      });

      return new Response(JSON.stringify({
        authorization_url: psData.data.authorization_url,
        access_code: psData.data.access_code,
        reference: psData.data.reference,
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (action === "verify") {
      const { reference } = body;
      if (!reference) {
        return new Response(JSON.stringify({ error: "Reference is required" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      // Verify with Paystack
      const psResponse = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
        headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` },
      });

      const psData = await psResponse.json();
      if (!psResponse.ok) {
        console.error("Paystack verify error:", psData);
        return new Response(JSON.stringify({ error: "Verification failed" }), {
          status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const txStatus = psData.data.status; // "success", "failed", "abandoned"
      const amountPaid = psData.data.amount / 100; // kobo to dollars

      if (txStatus === "success") {
        // Update transaction to completed
        await supabaseClient
          .from("transactions")
          .update({
            status: "completed",
            amount: amountPaid,
            description: `Paystack deposit via ${psData.data.channel || "card"}`,
          })
          .eq("reference", reference)
          .eq("user_id", user.id);

        return new Response(JSON.stringify({
          status: "success",
          amount: amountPaid,
          channel: psData.data.channel,
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      } else {
        // Mark as failed
        await supabaseClient
          .from("transactions")
          .update({ status: "failed", description: `Paystack deposit ${txStatus}` })
          .eq("reference", reference)
          .eq("user_id", user.id);

        return new Response(JSON.stringify({ status: txStatus }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    return new Response(JSON.stringify({ error: "Invalid action" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("paystack-payment error:", e);
    return new Response(JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
