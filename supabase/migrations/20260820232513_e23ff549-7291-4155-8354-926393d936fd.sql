CREATE POLICY "oficina atualiza propria org" ON public.organizations
FOR UPDATE TO authenticated
USING (public.can_access_org(id))
WITH CHECK (public.can_access_org(id));