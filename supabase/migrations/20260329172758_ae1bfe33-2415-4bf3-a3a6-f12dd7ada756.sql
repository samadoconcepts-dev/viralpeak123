CREATE OR REPLACE TRIGGER hash_api_key_trigger
  BEFORE INSERT OR UPDATE ON public.user_api_keys
  FOR EACH ROW EXECUTE FUNCTION public.hash_api_key();