
-- 1. Remove user INSERT policy on transactions (prevent fraud)
DROP POLICY IF EXISTS "Users can insert own transactions" ON public.transactions;

-- 2. Add is_public column to site_settings and update policy
ALTER TABLE public.site_settings ADD COLUMN IF NOT EXISTS is_public boolean NOT NULL DEFAULT true;

-- Drop old public read policy and create restricted one
DROP POLICY IF EXISTS "Public can read site settings" ON public.site_settings;
CREATE POLICY "Public can read public site settings"
  ON public.site_settings FOR SELECT
  TO public
  USING (is_public = true);

-- Admins can read all settings
CREATE POLICY "Admins can read all site settings"
  ON public.site_settings FOR SELECT
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- 3. Fix referrals INSERT policy to prevent self-referrals and arbitrary referred_user_id
DROP POLICY IF EXISTS "Authenticated users can insert referrals for themselves" ON public.referrals;

-- 4. Add api_key_hash column to user_api_keys
ALTER TABLE public.user_api_keys ADD COLUMN IF NOT EXISTS api_key_hash text;

-- Create function to hash API keys on insert
CREATE OR REPLACE FUNCTION public.hash_api_key()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.api_key_hash := encode(digest(NEW.api_key, 'sha256'), 'hex');
  RETURN NEW;
END;
$$;

-- Create trigger
DROP TRIGGER IF EXISTS hash_api_key_trigger ON public.user_api_keys;
CREATE TRIGGER hash_api_key_trigger
  BEFORE INSERT OR UPDATE OF api_key ON public.user_api_keys
  FOR EACH ROW
  EXECUTE FUNCTION public.hash_api_key();
