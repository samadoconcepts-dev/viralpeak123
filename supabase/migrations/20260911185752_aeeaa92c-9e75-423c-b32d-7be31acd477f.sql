REVOKE ALL ON FUNCTION public.recompute_service_sellable(uuid[]) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_mapping_sellable() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.trg_provider_sellable() FROM PUBLIC, anon, authenticated;