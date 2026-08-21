CREATE TABLE IF NOT EXISTS public.role_permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role public.org_member_role NOT NULL,
  permission text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (role, permission)
);

GRANT SELECT ON public.role_permissions TO authenticated;
GRANT ALL ON public.role_permissions TO service_role;

ALTER TABLE public.role_permissions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "permissoes visiveis para logados"
  ON public.role_permissions FOR SELECT TO authenticated USING (true);

CREATE POLICY "admin geral gerencia permissoes"
  ON public.role_permissions FOR ALL TO authenticated
  USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

INSERT INTO public.role_permissions (role, permission)
SELECT r::public.org_member_role, p
FROM (VALUES
  ('owner','clientes.ver'),('owner','clientes.editar'),
  ('owner','os.criar'),('owner','os.editar'),
  ('owner','financeiro.ver'),('owner','financeiro.editar'),
  ('owner','estoque.ver'),('owner','estoque.editar'),
  ('owner','funcionarios.gerenciar'),('owner','configuracoes.editar'),

  ('gerente','clientes.ver'),('gerente','clientes.editar'),
  ('gerente','os.criar'),('gerente','os.editar'),
  ('gerente','financeiro.ver'),('gerente','financeiro.editar'),
  ('gerente','estoque.ver'),('gerente','estoque.editar'),
  ('gerente','funcionarios.gerenciar'),('gerente','configuracoes.editar'),

  ('mecanico','clientes.ver'),
  ('mecanico','os.criar'),('mecanico','os.editar'),
  ('mecanico','estoque.ver'),

  ('recepcao','clientes.ver'),('recepcao','clientes.editar'),
  ('recepcao','os.criar'),('recepcao','os.editar'),
  ('recepcao','estoque.ver'),

  ('financeiro','clientes.ver'),
  ('financeiro','os.criar'),('financeiro','os.editar'),
  ('financeiro','financeiro.ver'),('financeiro','financeiro.editar'),
  ('financeiro','estoque.ver'),

  ('staff','clientes.ver'),('staff','clientes.editar'),
  ('staff','os.criar'),('staff','os.editar'),
  ('staff','estoque.ver')
) AS t(r, p)
ON CONFLICT (role, permission) DO NOTHING;

CREATE OR REPLACE FUNCTION public.current_org_role(_user_id uuid DEFAULT auth.uid())
RETURNS public.org_member_role
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.organization_members WHERE user_id = _user_id LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.has_permission(_permission text, _user_id uuid DEFAULT auth.uid())
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_super_admin(_user_id)
    OR EXISTS (
      SELECT 1
      FROM public.organization_members m
      JOIN public.role_permissions rp ON rp.role = m.role
      WHERE m.user_id = _user_id AND rp.permission = _permission
    );
$$;