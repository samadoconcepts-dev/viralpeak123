import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";
import nodemailer from "npm:nodemailer@6.10.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const SUPPORT_INBOX = "support@viralpeak.org";
const SMTP_PORT = 465;

function esc(s: string) {
  return s.replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] as string)
  );
}

async function hashClientAddress(ip: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, encoder.encode(ip));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function trySendEmail(
  to: string,
  subject: string,
  html: string,
  label: string,
  replyTo?: string,
): Promise<string> {
  const host = Deno.env.get("TRUEHOST_SMTP_HOST");
  const user = Deno.env.get("TRUEHOST_SMTP_USER");
  const password = Deno.env.get("TRUEHOST_SMTP_PASSWORD");
  if (!host || !user || !password) return "skipped_not_configured";

  const transporter = nodemailer.createTransport({
    host,
    port: SMTP_PORT,
    secure: true,
    auth: { user, pass: password },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  try {
    await transporter.sendMail({
      from: `ViralPeak Support <${user}>`,
      to,
      replyTo,
      subject,
      html,
    });
    return "sent";
  } catch (e) {
    console.error("email send error", label, e instanceof Error ? e.message : e);
    return "failed_exception";
  } finally {
    transporter.close();
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

    const body = await req.json().catch(() => ({}));
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim().toLowerCase();
    const subject = String(body?.subject ?? "").trim();
    const message = String(body?.message ?? "").trim();

    if (!name || name.length > 120) return json({ error: "Please enter your name." }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || email.length > 200) {
      return json({ error: "Please enter a valid email address." }, 400);
    }
    if (!subject || subject.length > 200) return json({ error: "Please enter a subject." }, 400);
    if (message.length < 10 || message.length > 5000) {
      return json({ error: "Your message must be between 10 and 5,000 characters." }, 400);
    }

    // Optional: attach the signed-in user, if there is one
    let userId: string | null = null;
    const authHeader = req.headers.get("Authorization");
    if (authHeader) {
      const anonClient = createClient(supabaseUrl, anonKey, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data } = await anonClient.auth.getUser();
      userId = data?.user?.id ?? null;
    }

    const supabase = createClient(supabaseUrl, serviceKey);

    // Supabase's gateway supplies the caller address in X-Forwarded-For.
    // Hash it with a server secret so raw addresses are never stored.
    const forwarded = req.headers.get("x-forwarded-for")?.split(",", 1)[0]?.trim();
    if (!forwarded) return json({ error: "Could not validate your request. Please try again." }, 400);
    const ipHash = await hashClientAddress(forwarded, serviceKey);

    const { data: created, error: createError } = await supabase.rpc("create_contact_inquiry", {
      _ip_hash: ipHash,
      _user_id: userId,
      _name: name,
      _email: email,
      _subject: subject,
      _message: message,
    });
    if (createError) {
      console.error("ticket insert failed", createError);
      return json({ error: "We could not save your message. Please try again." }, 500);
    }
    const ticket = Array.isArray(created) ? created[0] : created;
    if (!ticket?.accepted) {
      return json({ error: "You have sent several messages recently. Please wait a little while before sending another." }, 429);
    }

    const reference = `VP-${String(ticket.ticket_id).slice(0, 8).toUpperCase()}`;

    // Notifications use Truehost SMTP over implicit TLS (port 465).
    const teamHtml = `
      <h2>New support ticket ${esc(reference)}</h2>
      <p><strong>From:</strong> ${esc(name)} &lt;${esc(email)}&gt;</p>
      <p><strong>Subject:</strong> ${esc(subject)}</p>
      <p><strong>Message:</strong></p>
      <p style="white-space:pre-wrap">${esc(message)}</p>
      <p>Open the Support Inbox in the ViralPeak admin area to reply.</p>`;

    const customerHtml = `
      <h2>We received your message</h2>
      <p>Hi ${esc(name)},</p>
      <p>Thanks for contacting ViralPeak support. Your reference is <strong>${esc(reference)}</strong>.</p>
      <p><strong>Subject:</strong> ${esc(subject)}</p>
      <p style="white-space:pre-wrap">${esc(message)}</p>
      <p>Our team will reply to this email address as soon as possible.</p>
      <p>ViralPeak Support</p>`;

    const [teamResult, customerResult] = await Promise.all([
      trySendEmail(SUPPORT_INBOX, `[${reference}] ${subject}`, teamHtml, "support-ticket-team", email),
      trySendEmail(email, `We received your message (${reference})`, customerHtml, "support-ticket-confirmation"),
    ]);

    return json({
      success: true,
      ticket_id: ticket.ticket_id,
      reference,
      notification: teamResult,
      confirmation: customerResult,
    });
  } catch (e) {
    console.error("support-ticket error", e);
    return json({ error: e instanceof Error ? e.message : "Unknown error" }, 500);
  }
});






