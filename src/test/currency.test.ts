import { expect, it, vi } from "vitest";
import { formatNaira } from "@/lib/utils";
import { formatNgn } from "@/lib/otpget";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

it.each([
  [98.5, "₦98.50"],
  ["6631.01", "₦6,631.01"],
  [0.01, "₦0.01"],
  [0, "₦0.00"],
] as const)("shows kobo consistently for %s", (input, expected) => {
  expect(formatNaira(input)).toBe(expected);
  expect(formatNgn(input)).toBe(expected);
});
