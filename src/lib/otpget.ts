import { supabase } from "@/integrations/supabase/client";

export type OtpgetHandler = "sms" | "rental" | "email";

export interface OtpgetResponse<T = unknown> {
  ok: boolean;
  status: number;
  format: "json" | "text";
  data: T;
}

export async function callOtpget<T = unknown>(
  handler: OtpgetHandler,
  action: string,
  params: Record<string, string | number> = {},
): Promise<OtpgetResponse<T>> {
  const { data, error } = await supabase.functions.invoke("otpget-proxy", {
    body: { handler, action, params },
  });
  if (error) throw new Error(error.message);
  return data as OtpgetResponse<T>;
}

// PKR is OTPGet's native currency. Show it plainly; conversion is out of scope.
export const formatPkr = (v: number | string) => {
  const n = typeof v === "string" ? parseFloat(v) : v;
  if (!isFinite(n)) return "₨0.00";
  return `₨${n.toLocaleString("en-PK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export function parseBalance(text: string): number {
  // "ACCESS_BALANCE:500.00"
  const m = /ACCESS_BALANCE:([0-9.]+)/.exec(text || "");
  return m ? parseFloat(m[1]) : 0;
}