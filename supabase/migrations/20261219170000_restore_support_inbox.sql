-- The inbox selects the whole row, including private notes and IP hashes.
-- Customers submit via create_contact_inquiry and do not query this table.
ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view their own inquiries" ON public.contact_inquiries;

ALTER POLICY "Admins can view contact inquiries" ON public.contact_inquiries
  TO authenticated USING (public.has_role(auth.uid(), 'admin'));
ALTER POLICY "Admins can update contact inquiries" ON public.contact_inquiries
  TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

REVOKE UPDATE ON public.contact_inquiries FROM authenticated;
GRANT SELECT, UPDATE (status, responded_at, admin_notes)
  ON public.contact_inquiries TO authenticated;
