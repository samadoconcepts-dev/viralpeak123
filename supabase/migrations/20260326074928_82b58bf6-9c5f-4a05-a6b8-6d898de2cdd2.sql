
CREATE OR REPLACE FUNCTION public.generate_api_key()
RETURNS text
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  key text;
BEGIN
  key := 'vp_' || encode(gen_random_bytes(24), 'hex');
  RETURN key;
END;
$$;
