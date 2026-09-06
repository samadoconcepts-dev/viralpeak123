ALTER TABLE public.transactions ADD COLUMN IF NOT EXISTS provider_payment_id text;
CREATE INDEX IF NOT EXISTS idx_transactions_provider_payment_id ON public.transactions (provider_payment_id) WHERE provider_payment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_transactions_pending_crypto ON public.transactions (status, method) WHERE status = 'pending';