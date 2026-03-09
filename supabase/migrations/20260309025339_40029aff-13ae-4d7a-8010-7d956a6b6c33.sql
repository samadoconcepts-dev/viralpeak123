
-- Create services table for admin-managed service catalog
CREATE TABLE public.services (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    platform text NOT NULL,
    category text NOT NULL,
    name text NOT NULL,
    description text NOT NULL DEFAULT '',
    price numeric(10,4) NOT NULL DEFAULT 0,
    unit text NOT NULL DEFAULT '1K',
    min_order integer NOT NULL DEFAULT 50,
    max_order integer NOT NULL DEFAULT 100000,
    speed text NOT NULL DEFAULT '0-12h',
    quality text NOT NULL DEFAULT 'Standard',
    rating numeric(2,1) NOT NULL DEFAULT 4.5,
    is_active boolean NOT NULL DEFAULT true,
    sort_order integer NOT NULL DEFAULT 0,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;

-- Anyone can read active services
CREATE POLICY "Anyone can read services"
ON public.services FOR SELECT
USING (true);

-- Only admins can manage services
CREATE POLICY "Admins can insert services"
ON public.services FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update services"
ON public.services FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete services"
ON public.services FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Create pricing_plans table
CREATE TABLE public.pricing_plans (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL,
    description text NOT NULL DEFAULT '',
    price numeric(10,2) NOT NULL DEFAULT 0,
    period text NOT NULL DEFAULT '/mo',
    is_highlighted boolean NOT NULL DEFAULT false,
    badge text,
    features jsonb NOT NULL DEFAULT '[]',
    cta_text text NOT NULL DEFAULT 'Get Started',
    sort_order integer NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamp with time zone NOT NULL DEFAULT now(),
    updated_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.pricing_plans ENABLE ROW LEVEL SECURITY;

-- Anyone can read active plans
CREATE POLICY "Anyone can read pricing plans"
ON public.pricing_plans FOR SELECT
USING (true);

-- Only admins can manage plans
CREATE POLICY "Admins can insert plans"
ON public.pricing_plans FOR INSERT TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update plans"
ON public.pricing_plans FOR UPDATE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete plans"
ON public.pricing_plans FOR DELETE TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Add triggers
CREATE TRIGGER update_services_updated_at
    BEFORE UPDATE ON public.services
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_pricing_plans_updated_at
    BEFORE UPDATE ON public.pricing_plans
    FOR EACH ROW
    EXECUTE FUNCTION public.update_updated_at_column();

-- Allow public read of site_settings (unauthenticated too)
DROP POLICY IF EXISTS "Anyone can read site settings" ON public.site_settings;
CREATE POLICY "Public can read site settings"
ON public.site_settings FOR SELECT
USING (true);
