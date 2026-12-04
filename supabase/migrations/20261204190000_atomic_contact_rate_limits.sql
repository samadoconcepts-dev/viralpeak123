-- Store only a keyed hash of the caller IP and apply IP/email throttles in the
-- same transaction that creates the ticket.
ALTER TABLE public.contact_inquiries
  ADD COLUMN IF NOT EXISTS client_ip_hash text;

CREATE INDEX IF NOT EXISTS contact_inquiries_ip_created_idx
  ON public.contact_inquiries (client_ip_hash, created_at DESC)
  WHERE client_ip_hash IS NOT NULL;

CREATE OR REPLACE FUNCTION public.create_contact_inquiry(
  _ip_hash text,
  _user_id uuid,
  _name text,
  _email text,
  _subject text,
  _message text
)
RETURNS TABLE(accepted boolean, ticket_id uuid, ticket_created_at timestamptz)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  created_ticket public.contact_inquiries%ROWTYPE;
  hour_start timestamptz := now() - interval '1 hour';
  email_count integer;
  ip_count integer;
BEGIN
  IF _ip_hash IS NULL OR length(_ip_hash) < 32 THEN
    RAISE EXCEPTION 'Client address is required';
  END IF;

  -- Serialize both dimensions to prevent concurrent submissions from racing
  -- past either limit. Lock ordering is fixed to avoid deadlocks.
  PERFORM pg_advisory_xact_lock(hashtextextended('ip:' || _ip_hash, 21041));
  PERFORM pg_advisory_xact_lock(hashtextextended('email:' || lower(_email), 21041));

  SELECT count(*) INTO email_count
  FROM public.contact_inquiries
  WHERE lower(email) = lower(_email) AND created_at >= hour_start;

  SELECT count(*) INTO ip_count
  FROM public.contact_inquiries
  WHERE client_ip_hash = _ip_hash AND created_at >= hour_start;

  IF email_count >= 5 OR ip_count >= 10 THEN
    RETURN QUERY SELECT false, NULL::uuid, NULL::timestamptz;
    RETURN;
  END IF;

  INSERT INTO public.contact_inquiries (
    user_id, name, email, subject, message, status, client_ip_hash
  ) VALUES (
    _user_id, _name, lower(_email), _subject, _message, 'open', _ip_hash
  )
  RETURNING * INTO created_ticket;

  RETURN QUERY SELECT true, created_ticket.id, created_ticket.created_at;
END;
$$;

REVOKE ALL ON FUNCTION public.create_contact_inquiry(text, uuid, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_contact_inquiry(text, uuid, text, text, text, text) TO service_role;
