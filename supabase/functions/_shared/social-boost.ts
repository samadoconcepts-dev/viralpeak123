// Shared constants for Social Boost pricing conversion.
// Central place so backend + frontend display match.
export const PKR_TO_NGN = Number(Deno.env.get("PKR_TO_NGN") ?? "6");
export const USD_TO_NGN_FALLBACK = 1600;
export const SOCIAL_BOOST_MARKUP = Number(Deno.env.get("SOCIAL_BOOST_MARKUP") ?? "1.30");

export function pkrToNgn(pkr: number): number {
  return Math.ceil(pkr * PKR_TO_NGN * SOCIAL_BOOST_MARKUP);
}

export function usdToNgn(usd: number, rate: number): number {
  return Math.ceil(usd * rate * SOCIAL_BOOST_MARKUP);
}