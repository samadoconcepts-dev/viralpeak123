-- Serialize every wallet debit per user and validate funds in the same
-- transaction that writes the ledger entry.
CREATE OR REPLACE FUNCTION public.debit_wallet(
  _user_id uuid,
  _amount numeric,
  _type text,
  _method text,
  _description text,
  _reference text,
  _status text DEFAULT 'completed'
)
RETURNS TABLE(success boolean, balance numeric)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_balance numeric;
BEGIN
  IF _user_id IS NULL OR _amount IS NULL OR _amount <= 0 THEN
    RAISE EXCEPTION 'Invalid wallet debit';
  END IF;
  IF _type NOT IN ('spend', 'withdraw') THEN
    RAISE EXCEPTION 'Invalid wallet debit type';
  END IF;
  IF (_type = 'withdraw' AND _status NOT IN ('pending', 'completed'))
     OR (_type = 'spend' AND _status <> 'completed') THEN
    RAISE EXCEPTION 'Invalid wallet debit status';
  END IF;

  -- All server-side debit paths use this lock, so concurrent requests for the
  -- same account cannot both pass the funds check against the same balance.
  PERFORM pg_advisory_xact_lock(hashtextextended(_user_id::text, 731942));

  SELECT COALESCE(SUM(
    CASE
      WHEN type = 'deposit' AND status = 'completed' THEN amount
      WHEN type IN ('spend', 'withdraw') AND status = 'completed' THEN -ABS(amount)
      WHEN type = 'withdraw' AND status = 'pending' THEN -ABS(amount)
      ELSE 0
    END
  ), 0)
  INTO current_balance
  FROM public.transactions
  WHERE user_id = _user_id;

  IF current_balance < _amount THEN
    RETURN QUERY SELECT false, current_balance;
    RETURN;
  END IF;

  INSERT INTO public.transactions(user_id, type, amount, method, status, description, reference)
  VALUES (_user_id, _type, _amount, _method, _status, _description, _reference);

  RETURN QUERY SELECT true, current_balance - _amount;
END;
$$;

REVOKE ALL ON FUNCTION public.debit_wallet(uuid, numeric, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.debit_wallet(uuid, numeric, text, text, text, text, text) TO service_role;
