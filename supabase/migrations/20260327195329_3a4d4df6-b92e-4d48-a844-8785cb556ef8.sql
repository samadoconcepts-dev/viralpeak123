-- Fix overly permissive insert policy - restrict to referrer or system
DROP POLICY IF EXISTS "System can insert referrals" ON public.referrals;

CREATE POLICY "Authenticated users can insert referrals for themselves"
  ON public.referrals FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = referrer_id);