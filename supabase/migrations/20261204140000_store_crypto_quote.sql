-- Keep the fiat quote attached to each crypto deposit so callbacks can be
-- checked against the amount/currency ViralPeak originally requested.
ALTER TABLE public.transactions
  ADD COLUMN IF NOT EXISTS provider_expected_amount numeric,
  ADD COLUMN IF NOT EXISTS provider_expected_currency text;
