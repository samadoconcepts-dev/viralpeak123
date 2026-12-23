-- Allow the admin dropdown to change status without opening up financial fields.
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER POLICY "Admins can update all orders" ON public.orders
  TO authenticated USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));
GRANT UPDATE (status) ON public.orders TO authenticated;
