-- Public contact submissions must pass through support-ticket validation and
-- throttling; direct table inserts bypass those protections.
DROP POLICY IF EXISTS "Anyone can submit a contact inquiry" ON public.contact_inquiries;
REVOKE INSERT ON public.contact_inquiries FROM anon, authenticated;
