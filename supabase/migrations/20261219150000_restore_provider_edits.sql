-- The provider edit form sends all seven fields even when only the key changes.
-- Require the admin-only row policy before restoring column privileges.
DO $$
BEGIN
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.smm_providers'::regclass)
    OR NOT EXISTS (
      SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = 'smm_providers'
        AND policyname = 'Admins can manage providers' AND cmd = 'ALL'
        AND qual IS NOT NULL AND with_check IS NOT NULL
    ) THEN
    RAISE EXCEPTION 'Missing provider admin policy';
  END IF;
END;
$$;
GRANT UPDATE (name, slug, api_url, api_key_encrypted, status, priority, currency)
  ON public.smm_providers TO authenticated;
GRANT UPDATE (balance) ON public.smm_providers TO service_role;
