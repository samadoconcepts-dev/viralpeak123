
REVOKE EXECUTE ON FUNCTION public.resolve_referrer(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.resolve_referrer(text, uuid) TO service_role;
