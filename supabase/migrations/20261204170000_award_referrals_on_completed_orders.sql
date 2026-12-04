-- Award referral credit only when an order actually reaches completed status.
-- The unique referral order index makes both the referral row and wallet credit
-- idempotent across repeated provider syncs and admin status updates.
CREATE OR REPLACE FUNCTION public.award_referral_commission_on_order_complete()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  referrer_user_id uuid;
  referral_id uuid;
  commission numeric;
BEGIN
  IF NEW.status <> 'completed' OR OLD.status = 'completed' THEN
    RETURN NEW;
  END IF;

  SELECT referred_by INTO referrer_user_id
  FROM public.profiles
  WHERE user_id = NEW.user_id;

  IF referrer_user_id IS NULL OR referrer_user_id = NEW.user_id THEN
    RETURN NEW;
  END IF;

  commission := ROUND(GREATEST(COALESCE(NEW.cost, 0), 0) * 0.10, 2);
  IF commission <= 0 THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.referrals (
    referrer_id, referred_user_id, order_id, commission_amount, commission_rate, status
  ) VALUES (
    referrer_user_id, NEW.user_id, NEW.id, commission, 0.10, 'completed'
  )
  ON CONFLICT (order_id) WHERE order_id IS NOT NULL DO NOTHING
  RETURNING id INTO referral_id;

  IF referral_id IS NOT NULL THEN
    INSERT INTO public.transactions (
      user_id, type, amount, method, status, description, reference
    ) VALUES (
      referrer_user_id,
      'deposit',
      commission,
      'referral',
      'completed',
      'Referral commission from completed order',
      'REF-' || NEW.id::text
    );
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.award_referral_commission_on_order_complete() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS award_referral_commission_on_order_complete ON public.orders;
CREATE TRIGGER award_referral_commission_on_order_complete
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW
  WHEN (NEW.status = 'completed' AND OLD.status IS DISTINCT FROM 'completed')
  EXECUTE FUNCTION public.award_referral_commission_on_order_complete();
