
-- SMM Providers table
CREATE TABLE public.smm_providers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  api_url text NOT NULL,
  api_key_encrypted text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  priority text NOT NULL DEFAULT 'primary',
  balance numeric,
  currency text NOT NULL DEFAULT 'USD',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Service mappings (internal service -> provider service)
CREATE TABLE public.service_mappings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  internal_service_id uuid REFERENCES public.services(id) ON DELETE CASCADE NOT NULL,
  provider_id uuid REFERENCES public.smm_providers(id) ON DELETE CASCADE NOT NULL,
  external_service_id text NOT NULL,
  provider_price numeric NOT NULL DEFAULT 0,
  markup_percent numeric NOT NULL DEFAULT 30,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(internal_service_id, provider_id)
);

-- Provider orders (tracks each attempt to external provider)
CREATE TABLE public.provider_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  provider_id uuid REFERENCES public.smm_providers(id) NOT NULL,
  service_mapping_id uuid REFERENCES public.service_mappings(id),
  external_order_id text,
  external_service_id text NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  attempt_number integer NOT NULL DEFAULT 1,
  cost_from_provider numeric NOT NULL DEFAULT 0,
  charge numeric NOT NULL DEFAULT 0,
  profit numeric NOT NULL DEFAULT 0,
  start_count integer,
  remains integer,
  error_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Provider performance scoring
CREATE TABLE public.provider_performance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid REFERENCES public.smm_providers(id) ON DELETE CASCADE NOT NULL,
  service_mapping_id uuid REFERENCES public.service_mappings(id) ON DELETE CASCADE,
  total_orders integer NOT NULL DEFAULT 0,
  completed_orders integer NOT NULL DEFAULT 0,
  failed_orders integer NOT NULL DEFAULT 0,
  avg_delivery_seconds numeric NOT NULL DEFAULT 0,
  drop_rate numeric NOT NULL DEFAULT 0,
  score numeric NOT NULL DEFAULT 50,
  last_calculated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(provider_id, service_mapping_id)
);

-- API request/response logs
CREATE TABLE public.api_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider_id uuid REFERENCES public.smm_providers(id) ON DELETE SET NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  action text NOT NULL DEFAULT 'order',
  request_method text NOT NULL DEFAULT 'POST',
  request_url text NOT NULL,
  request_body jsonb,
  response_status integer,
  response_body jsonb,
  error text,
  duration_ms integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Refill history
CREATE TABLE public.refill_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  provider_order_id uuid REFERENCES public.provider_orders(id) ON DELETE CASCADE,
  provider_id uuid REFERENCES public.smm_providers(id) NOT NULL,
  external_refill_id text,
  status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Markup settings (global and per-service)
CREATE TABLE public.markup_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope text NOT NULL DEFAULT 'global',
  service_id uuid REFERENCES public.services(id) ON DELETE CASCADE,
  markup_percent numeric NOT NULL DEFAULT 30,
  min_price numeric NOT NULL DEFAULT 0,
  max_price numeric,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- User API keys
CREATE TABLE public.user_api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  api_key text NOT NULL UNIQUE,
  name text NOT NULL DEFAULT 'Default',
  is_active boolean NOT NULL DEFAULT true,
  rate_limit integer NOT NULL DEFAULT 100,
  requests_today integer NOT NULL DEFAULT 0,
  last_used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- RLS policies
ALTER TABLE public.smm_providers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.provider_performance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.api_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refill_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.markup_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_api_keys ENABLE ROW LEVEL SECURITY;

-- Admin-only policies for provider management
CREATE POLICY "Admins can manage providers" ON public.smm_providers FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage service mappings" ON public.service_mappings FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage provider orders" ON public.provider_orders FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage performance" ON public.provider_performance FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage api logs" ON public.api_logs FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage refills" ON public.refill_history FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can manage markup" ON public.markup_settings FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));

-- User API keys - users manage their own
CREATE POLICY "Users can view own api keys" ON public.user_api_keys FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own api keys" ON public.user_api_keys FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own api keys" ON public.user_api_keys FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own api keys" ON public.user_api_keys FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all api keys" ON public.user_api_keys FOR ALL TO authenticated USING (has_role(auth.uid(), 'admin')) WITH CHECK (has_role(auth.uid(), 'admin'));

-- Users can view their own provider orders
CREATE POLICY "Users can view own provider orders" ON public.provider_orders FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.orders WHERE orders.id = provider_orders.order_id AND orders.user_id = auth.uid()));

-- Users can view own refill history
CREATE POLICY "Users can view own refills" ON public.refill_history FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.orders WHERE orders.id = refill_history.order_id AND orders.user_id = auth.uid()));

-- Updated_at triggers
CREATE TRIGGER update_smm_providers_updated_at BEFORE UPDATE ON public.smm_providers FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_service_mappings_updated_at BEFORE UPDATE ON public.service_mappings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_provider_orders_updated_at BEFORE UPDATE ON public.provider_orders FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_provider_performance_updated_at BEFORE UPDATE ON public.provider_performance FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_refill_history_updated_at BEFORE UPDATE ON public.refill_history FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_markup_settings_updated_at BEFORE UPDATE ON public.markup_settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_user_api_keys_updated_at BEFORE UPDATE ON public.user_api_keys FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insert default global markup
INSERT INTO public.markup_settings (scope, markup_percent) VALUES ('global', 30);

-- Function to generate API key
CREATE OR REPLACE FUNCTION public.generate_api_key()
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  key text;
BEGIN
  key := 'vp_' || encode(gen_random_bytes(24), 'hex');
  RETURN key;
END;
$$;
