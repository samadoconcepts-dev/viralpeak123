CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  plan_id uuid REFERENCES public.pricing_plans(id) ON DELETE SET NULL,
  plan_name text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  billing_period text NOT NULL DEFAULT 'monthly',
  amount numeric NOT NULL DEFAULT 0,
  provider text NOT NULL DEFAULT 'paystack',
  payment_reference text UNIQUE,
  auto_renew boolean NOT NULL DEFAULT true,
  started_at timestamptz,
  current_period_end timestamptz,
  cancelled_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own subscriptions"
  ON public.subscriptions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins view all subscriptions"
  ON public.subscriptions FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_subscriptions_user ON public.subscriptions(user_id);
CREATE INDEX idx_subscriptions_status ON public.subscriptions(status);
CREATE UNIQUE INDEX idx_subscriptions_one_active
  ON public.subscriptions(user_id) WHERE status = 'active';

CREATE TRIGGER update_subscriptions_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.subscription_authorizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  provider text NOT NULL DEFAULT 'paystack',
  authorization_code text NOT NULL,
  email text,
  last4 text,
  card_brand text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, provider, authorization_code)
);

GRANT ALL ON public.subscription_authorizations TO service_role;

ALTER TABLE public.subscription_authorizations ENABLE ROW LEVEL SECURITY;

CREATE TRIGGER update_subscription_authorizations_updated_at
  BEFORE UPDATE ON public.subscription_authorizations
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();