
-- 1) API key plaintext removal
-- Backfill api_key_hash from any rows that still have plaintext but no hash
UPDATE public.user_api_keys
SET api_key_hash = encode(extensions.digest(api_key::bytea, 'sha256'), 'hex')
WHERE api_key_hash IS NULL AND api_key IS NOT NULL;

-- Make hash required and unique, then drop the plaintext column
ALTER TABLE public.user_api_keys
  ALTER COLUMN api_key_hash SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS user_api_keys_api_key_hash_key
  ON public.user_api_keys(api_key_hash);

ALTER TABLE public.user_api_keys
  DROP COLUMN IF EXISTS api_key;

-- 2) Revoke EXECUTE on SECURITY DEFINER helper functions from anon/authenticated.
-- They are still callable internally (RLS policies via has_role, triggers, etc.).
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.hash_api_key() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.generate_api_key() FROM PUBLIC, anon, authenticated;

-- 3) Tighten the avatars bucket: only owner can list/select via API.
-- Public read by direct URL still works because the bucket is public (served via /object/public/).
DROP POLICY IF EXISTS "Avatar images are publicly accessible" ON storage.objects;
DROP POLICY IF EXISTS "Public can view avatars" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view avatars" ON storage.objects;

CREATE POLICY "Users can list their own avatars"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'avatars'
  AND auth.uid()::text = (storage.foldername(name))[1]
);
