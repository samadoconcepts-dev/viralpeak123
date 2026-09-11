DROP VIEW IF EXISTS public.sellable_services;

ALTER TABLE public.services
  ADD COLUMN IF NOT EXISTS is_sellable boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.recompute_service_sellable(_service_ids uuid[])
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.services s
  SET is_sellable = EXISTS (
        SELECT 1 FROM public.service_mappings m
        JOIN public.smm_providers p ON p.id = m.provider_id
        WHERE m.internal_service_id = s.id
          AND m.is_active = true
          AND p.status = 'active'
      )
  WHERE s.id = ANY(_service_ids)
    AND s.is_sellable IS DISTINCT FROM EXISTS (
        SELECT 1 FROM public.service_mappings m
        JOIN public.smm_providers p ON p.id = m.provider_id
        WHERE m.internal_service_id = s.id
          AND m.is_active = true
          AND p.status = 'active'
      );
$$;

REVOKE EXECUTE ON FUNCTION public.recompute_service_sellable(uuid[]) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.trg_mapping_sellable()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.recompute_service_sellable(
    ARRAY_REMOVE(ARRAY[NEW.internal_service_id, OLD.internal_service_id], NULL)
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE OR REPLACE FUNCTION public.trg_provider_sellable()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.recompute_service_sellable(
      ARRAY(SELECT DISTINCT internal_service_id FROM public.service_mappings WHERE provider_id = NEW.id)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS service_mappings_sellable ON public.service_mappings;
CREATE TRIGGER service_mappings_sellable
AFTER INSERT OR UPDATE OR DELETE ON public.service_mappings
FOR EACH ROW EXECUTE FUNCTION public.trg_mapping_sellable();

DROP TRIGGER IF EXISTS smm_providers_sellable ON public.smm_providers;
CREATE TRIGGER smm_providers_sellable
AFTER UPDATE ON public.smm_providers
FOR EACH ROW EXECUTE FUNCTION public.trg_provider_sellable();

UPDATE public.services s
SET is_sellable = EXISTS (
  SELECT 1 FROM public.service_mappings m
  JOIN public.smm_providers p ON p.id = m.provider_id
  WHERE m.internal_service_id = s.id AND m.is_active = true AND p.status = 'active'
);