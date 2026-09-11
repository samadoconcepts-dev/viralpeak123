ALTER TABLE public.service_mappings
  ADD COLUMN IF NOT EXISTS min_order integer,
  ADD COLUMN IF NOT EXISTS max_order integer;

CREATE OR REPLACE VIEW public.sellable_services
WITH (security_invoker = false) AS
SELECT s.*
FROM public.services s
WHERE s.is_active = true
  AND EXISTS (
    SELECT 1
    FROM public.service_mappings m
    JOIN public.smm_providers p ON p.id = m.provider_id
    WHERE m.internal_service_id = s.id
      AND m.is_active = true
      AND p.status = 'active'
  );

GRANT SELECT ON public.sellable_services TO anon;
GRANT SELECT ON public.sellable_services TO authenticated;
GRANT SELECT ON public.sellable_services TO service_role;

INSERT INTO public.site_settings (key, value, is_public)
VALUES ('routing', '{"allow_fallback": true}'::jsonb, false)
ON CONFLICT (key) DO NOTHING;