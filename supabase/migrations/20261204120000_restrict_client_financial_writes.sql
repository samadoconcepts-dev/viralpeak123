-- Financial ledger entries and orders must be created by trusted Edge Functions.
-- The Supabase service role used by those functions bypasses RLS; authenticated
-- browser clients must not be able to choose amounts, costs, or statuses.
DROP POLICY IF EXISTS "Users can insert own transactions" ON public.transactions;
DROP POLICY IF EXISTS "Users can insert own orders" ON public.orders;
