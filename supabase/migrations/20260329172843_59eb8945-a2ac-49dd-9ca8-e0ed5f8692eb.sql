DROP FUNCTION IF EXISTS public.hash_api_key() CASCADE;

CREATE OR REPLACE FUNCTION public.hash_api_key()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  NEW.api_key_hash := encode(extensions.digest(NEW.api_key::bytea, 'sha256'), 'hex');
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE TRIGGER hash_api_key_trigger
  BEFORE INSERT OR UPDATE ON public.user_api_keys
  FOR EACH ROW EXECUTE FUNCTION public.hash_api_key();