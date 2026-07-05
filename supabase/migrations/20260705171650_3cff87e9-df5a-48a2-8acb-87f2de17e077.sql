
CREATE TABLE public.social_boost_orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('otp','rental','email','esim')),
  provider TEXT NOT NULL,
  external_id TEXT,
  label TEXT,
  identifier TEXT,
  qr_code TEXT,
  activation_data JSONB,
  status TEXT NOT NULL DEFAULT 'pending',
  cost_ngn NUMERIC NOT NULL DEFAULT 0,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.social_boost_orders TO authenticated;
GRANT ALL ON public.social_boost_orders TO service_role;

ALTER TABLE public.social_boost_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own social boost orders"
ON public.social_boost_orders FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE INDEX idx_sbo_user_created ON public.social_boost_orders(user_id, created_at DESC);
CREATE INDEX idx_sbo_kind ON public.social_boost_orders(kind);

CREATE TRIGGER update_sbo_updated_at
BEFORE UPDATE ON public.social_boost_orders
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
