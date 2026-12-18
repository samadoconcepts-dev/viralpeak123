-- Restoring a dump without privileges omitted these grants.
GRANT SELECT ON public.services, public.service_mappings, public.smm_providers,
  public.volume_discount_tiers, public.site_settings, public.user_roles TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.orders, public.social_boost_orders,
  public.provider_orders, public.provider_performance TO service_role;
GRANT SELECT, INSERT ON public.transactions TO service_role;
GRANT INSERT ON public.api_logs TO service_role;

-- Existing owner/admin policies scope reads to the requesting user.
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.social_boost_orders ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.orders, public.social_boost_orders TO authenticated;

-- Both writes commit together. Reuse the wallet lock for concurrent retries.
CREATE FUNCTION public.record_number_purchase(
  _user_id uuid, _amount numeric, _kind text, _external_id text, _phone text, _label text, _metadata jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  saved_order public.social_boost_orders%ROWTYPE;
  ref text := (CASE WHEN _kind = 'otp' THEN 'SB-OTP-' ELSE 'SB-RENT-' END) || _external_id;
  product text := CASE WHEN _kind = 'otp' THEN 'OTP number' ELSE 'Virtual number' END;
  paid boolean;
BEGIN
  IF _kind IS NULL OR _kind NOT IN ('otp','rental') OR nullif(_external_id, '') IS NULL OR nullif(_phone, '') IS NULL THEN
    RAISE EXCEPTION 'Missing provider order details';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text, 731942));
  SELECT * INTO saved_order FROM public.social_boost_orders
  WHERE user_id = _user_id AND kind = _kind
    AND (external_id = _external_id OR metadata->>'client_token' = nullif(_metadata->>'client_token', ''))
  LIMIT 1;
  IF FOUND THEN
    RETURN jsonb_build_object('duplicate', true, 'order', to_jsonb(saved_order));
  END IF;
  IF EXISTS (SELECT 1 FROM public.transactions WHERE user_id = _user_id AND reference = ref) THEN
    RAISE EXCEPTION 'Existing number charge requires review';
  END IF;
  SELECT success INTO paid FROM public.debit_wallet(
    _user_id, _amount, 'spend', 'wallet', product || ' (' || _phone || ')', ref, 'completed'
  );
  IF paid IS NOT TRUE THEN
    RAISE EXCEPTION 'Insufficient wallet balance';
  END IF;
  INSERT INTO public.social_boost_orders
    (user_id, kind, provider, external_id, label, identifier, status, cost_ngn, metadata)
  VALUES (_user_id, _kind, 'otpget', _external_id, _label, _phone,
    CASE WHEN _kind = 'otp' THEN 'waiting' ELSE 'active' END, _amount,
    _metadata || jsonb_build_object('charge_ref', ref))
  RETURNING * INTO saved_order;
  RETURN jsonb_build_object('duplicate', false, 'order', to_jsonb(saved_order));
END;
$$;
REVOKE ALL ON FUNCTION public.record_number_purchase(uuid,numeric,text,text,text,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_number_purchase(uuid,numeric,text,text,text,text,jsonb) TO service_role;
