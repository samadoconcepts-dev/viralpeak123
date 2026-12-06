import { supabase } from "@/integrations/supabase/client";

export type OtpgetHandler = "sms" | "rental" | "email";

export interface OtpgetResponse<T = unknown> {
  ok: boolean;
  status: number;
  format: "json" | "text";
  data: T;
}

async function functionErrorMessage(error: unknown): Promise<string> {
  const err = error as { message?: unknown; context?: unknown } | null;
  const context = err?.context as any;
  let payload: any;

  // Supabase FunctionsHttpError stores the non-2xx Response in `context`.
  // Stringifying that Response directly produces "{}", hiding the server error.
  if (context && typeof context.json === "function") {
    try {
      payload = await context.clone().json();
    } catch {
      try {
        payload = await context.clone().text();
      } catch {
        payload = undefined;
      }
    }
  } else {
    payload = context;
  }

  if (typeof payload === "string" && payload.trim()) return payload.trim();
  if (payload && typeof payload === "object") {
    for (const key of ["error", "message", "details", "hint"]) {
      const value = payload[key];
      if (typeof value === "string" && value.trim()) return value.trim();
    }
  }

  return typeof err?.message === "string" && err.message.trim()
    ? err.message.trim()
    : "The request failed. Please try again.";
}

export async function callOtpget<T = unknown>(
  handler: OtpgetHandler,
  action: string,
  params: Record<string, string | number> = {},
): Promise<OtpgetResponse<T>> {
  const { data, error } = await supabase.functions.invoke("otpget-proxy", {
    body: { handler, action, params },
  });
  if (error) throw new Error(await functionErrorMessage(error));
  return data as OtpgetResponse<T>;
}

// User-facing currency: Nigerian Naira. Public conversion mirrors backend.
// Backend authoritative constants live in social-boost-purchase edge function.
export const PKR_TO_NGN = 6;
export const SOCIAL_BOOST_MARKUP = 1.30;

export const pkrToNgn = (pkr: number | string): number => {
  const n = typeof pkr === "string" ? parseFloat(pkr) : pkr;
  if (!isFinite(n)) return 0;
  return Math.ceil(n * PKR_TO_NGN * SOCIAL_BOOST_MARKUP);
};

export const formatNgn = (v: number | string): string => {
  const n = typeof v === "string" ? parseFloat(v) : v;
  if (!isFinite(n)) return "₦0";
  return `₦${Math.round(n).toLocaleString("en-NG")}`;
};

// Backwards-compatible: any leftover call formats the Naira-converted value.
export const formatPkr = (pkr: number | string): string => formatNgn(pkrToNgn(pkr));

export function parseBalance(text: string): number {
  // "ACCESS_BALANCE:500.00"
  const m = /ACCESS_BALANCE:([0-9.]+)/.exec(text || "");
  return m ? parseFloat(m[1]) : 0;
}

// Purchase helper — routes through wallet-charging edge function.
export async function socialBoostPurchase<T = any>(action: string, params: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await supabase.functions.invoke("social-boost-purchase", {
    body: { action, ...params },
  });
  if (error) throw new Error(await functionErrorMessage(error));
  return data as T;
}
