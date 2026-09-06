
-- Resolve a referral code (8-char prefix of a user id) or a full uuid to a real user id.
CREATE OR REPLACE FUNCTION public.resolve_referrer(_code text, _new_user uuid)
RETURNS uuid
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c text := lower(trim(coalesce(_code, '')));
  found uuid;
BEGIN
  IF c = '' THEN RETURN NULL; END IF;
  -- Full uuid form
  IF c ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    SELECT p.user_id INTO found FROM public.profiles p WHERE p.user_id = c::uuid LIMIT 1;
  ELSIF c ~ '^[0-9a-f]{6,12}$' THEN
    SELECT p.user_id INTO found FROM public.profiles p
    WHERE left(p.user_id::text, length(c)) = c LIMIT 1;
  END IF;
  IF found IS NULL OR found = _new_user THEN RETURN NULL; END IF;
  RETURN found;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ref_id uuid;
BEGIN
  BEGIN
    ref_id := public.resolve_referrer(NEW.raw_user_meta_data->>'referred_by', NEW.id);
  EXCEPTION WHEN OTHERS THEN
    ref_id := NULL;
  END;

  INSERT INTO public.profiles (user_id, display_name, referred_by)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.email),
    ref_id
  );
  RETURN NEW;
END;
$$;

-- One reward per order, ever.
CREATE UNIQUE INDEX IF NOT EXISTS referrals_order_id_unique
  ON public.referrals (order_id) WHERE order_id IS NOT NULL;

-- No self referrals at the data level.
ALTER TABLE public.referrals DROP CONSTRAINT IF EXISTS referrals_no_self;
ALTER TABLE public.referrals ADD CONSTRAINT referrals_no_self
  CHECK (referrer_id <> referred_user_id);

-- Backfill: existing accounts that signed up through a referral link.
UPDATE public.profiles p
SET referred_by = public.resolve_referrer(u.raw_user_meta_data->>'referred_by', p.user_id)
FROM auth.users u
WHERE u.id = p.user_id
  AND p.referred_by IS NULL
  AND coalesce(u.raw_user_meta_data->>'referred_by', '') <> '';
