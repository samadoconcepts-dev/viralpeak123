-- Request counters must be incremented atomically; concurrent calls must not
-- all observe the same remaining quota.
ALTER TABLE public.user_api_keys
  ADD COLUMN IF NOT EXISTS usage_date date;

CREATE OR REPLACE FUNCTION public.claim_api_key_request(_key_id uuid)
RETURNS TABLE(allowed boolean, requests_today integer, rate_limit integer)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  key_row public.user_api_keys%ROWTYPE;
  next_count integer;
BEGIN
  SELECT * INTO key_row
  FROM public.user_api_keys
  WHERE id = _key_id AND is_active = true
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, 0;
    RETURN;
  END IF;

  IF key_row.usage_date = CURRENT_DATE THEN
    IF key_row.requests_today >= key_row.rate_limit THEN
      RETURN QUERY SELECT false, key_row.requests_today, key_row.rate_limit;
      RETURN;
    END IF;
    next_count := key_row.requests_today + 1;
  ELSE
    next_count := 1;
  END IF;

  UPDATE public.user_api_keys
  SET requests_today = next_count,
      usage_date = CURRENT_DATE,
      last_used_at = now()
  WHERE id = _key_id;

  RETURN QUERY SELECT true, next_count, key_row.rate_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_api_key_request(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_api_key_request(uuid) TO service_role;
