-- Restore the dashboard grants lost during the database import. Keep the
-- existing own-role/admin read policies and enforce admin-only writes.
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

ALTER POLICY "Admins can insert roles" ON public.user_roles
  TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
ALTER POLICY "Admins can delete roles" ON public.user_roles
  TO authenticated USING (public.has_role(auth.uid(), 'admin'));

GRANT SELECT, INSERT (user_id, role), DELETE ON public.user_roles TO authenticated;
