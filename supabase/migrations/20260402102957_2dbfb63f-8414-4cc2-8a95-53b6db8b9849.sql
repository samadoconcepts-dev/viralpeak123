
-- Insert exchange rate setting
INSERT INTO public.site_settings (key, value, is_public)
VALUES ('exchange_rate', '{"usd_to_ngn": 1600}'::jsonb, false)
ON CONFLICT (key) DO UPDATE SET value = '{"usd_to_ngn": 1600}'::jsonb;
