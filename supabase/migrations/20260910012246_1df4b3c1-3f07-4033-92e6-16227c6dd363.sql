CREATE TABLE IF NOT EXISTS public.provider_catalog_services (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  provider_id uuid NOT NULL REFERENCES public.smm_providers(id) ON DELETE CASCADE,
  external_service_id text NOT NULL,
  name text NOT NULL,
  category text NOT NULL DEFAULT '',
  type text,
  rate numeric NOT NULL DEFAULT 0,
  min_order integer NOT NULL DEFAULT 0,
  max_order integer NOT NULL DEFAULT 0,
  refill boolean NOT NULL DEFAULT false,
  cancel boolean NOT NULL DEFAULT false,
  currency text NOT NULL DEFAULT 'USD',
  raw jsonb,
  fetched_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider_id, external_service_id)
);

GRANT ALL ON public.provider_catalog_services TO service_role;
GRANT SELECT ON public.provider_catalog_services TO authenticated;

ALTER TABLE public.provider_catalog_services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can view provider catalog"
ON public.provider_catalog_services FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_provider_catalog_services_updated_at
BEFORE UPDATE ON public.provider_catalog_services
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX IF NOT EXISTS idx_pcs_provider ON public.provider_catalog_services(provider_id);
CREATE INDEX IF NOT EXISTS idx_pcs_category ON public.provider_catalog_services(category);