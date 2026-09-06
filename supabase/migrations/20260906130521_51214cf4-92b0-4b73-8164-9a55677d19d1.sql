CREATE TABLE public.volume_discount_tiers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  label text NOT NULL,
  min_spend numeric NOT NULL DEFAULT 0,
  max_spend numeric,
  discount_percent numeric NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.volume_discount_tiers TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.volume_discount_tiers TO authenticated;
GRANT ALL ON public.volume_discount_tiers TO service_role;

ALTER TABLE public.volume_discount_tiers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read discount tiers"
  ON public.volume_discount_tiers FOR SELECT USING (true);

CREATE POLICY "Admins can insert discount tiers"
  ON public.volume_discount_tiers FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update discount tiers"
  ON public.volume_discount_tiers FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete discount tiers"
  ON public.volume_discount_tiers FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_volume_discount_tiers_updated_at
  BEFORE UPDATE ON public.volume_discount_tiers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();