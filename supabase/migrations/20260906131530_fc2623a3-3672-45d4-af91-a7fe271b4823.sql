ALTER TABLE public.contact_inquiries
  ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN IF NOT EXISTS admin_notes text,
  ADD COLUMN IF NOT EXISTS responded_at timestamptz;

UPDATE public.contact_inquiries SET status = 'open' WHERE status NOT IN ('open','in_progress','resolved','closed');

ALTER TABLE public.contact_inquiries ALTER COLUMN status SET DEFAULT 'open';

ALTER TABLE public.contact_inquiries DROP CONSTRAINT IF EXISTS contact_inquiries_status_check;
ALTER TABLE public.contact_inquiries
  ADD CONSTRAINT contact_inquiries_status_check
  CHECK (status IN ('open','in_progress','resolved','closed'));

DROP TRIGGER IF EXISTS update_contact_inquiries_updated_at ON public.contact_inquiries;
CREATE TRIGGER update_contact_inquiries_updated_at
  BEFORE UPDATE ON public.contact_inquiries
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP POLICY IF EXISTS "Users can view their own inquiries" ON public.contact_inquiries;
CREATE POLICY "Users can view their own inquiries"
  ON public.contact_inquiries FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_contact_inquiries_status_created
  ON public.contact_inquiries (status, created_at DESC);

GRANT SELECT, INSERT, UPDATE ON public.contact_inquiries TO authenticated;
GRANT INSERT ON public.contact_inquiries TO anon;
GRANT ALL ON public.contact_inquiries TO service_role;