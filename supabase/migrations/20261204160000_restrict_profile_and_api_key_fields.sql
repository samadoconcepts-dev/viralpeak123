-- Users may edit presentation fields on their profile, but referral attribution
-- is assigned at signup and must not be user-editable afterward.
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (display_name, avatar_url) ON public.profiles TO authenticated;

-- API clients may create keys and toggle them, but cannot raise their own
-- per-key rate limit or forge the usage counter that the API enforces.
REVOKE INSERT, UPDATE ON public.user_api_keys FROM authenticated;
GRANT INSERT (user_id, api_key_hash, name) ON public.user_api_keys TO authenticated;
GRANT UPDATE (is_active) ON public.user_api_keys TO authenticated;

-- api_key was dropped after keys began being hashed client-side. The legacy
-- trigger still reads NEW.api_key and can break inserts against that schema.
DROP TRIGGER IF EXISTS hash_api_key_trigger ON public.user_api_keys;
