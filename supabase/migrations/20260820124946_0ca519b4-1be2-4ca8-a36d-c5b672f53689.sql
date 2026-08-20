-- =========== Tipos ===========
DO $$ BEGIN CREATE TYPE public.app_role AS ENUM ('super_admin'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.org_member_role AS ENUM ('owner','staff'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.plan_tier AS ENUM ('basico','profissional','premium'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE public.subscription_status AS ENUM ('teste','ativa','vencida','suspensa','cancelada'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- =========== Organizações ===========
CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  responsavel text,
  telefone text,
  email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organizations TO authenticated;
GRANT ALL ON public.organizations TO service_role;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  role public.org_member_role NOT NULL DEFAULT 'staff',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.organization_members TO authenticated;
GRANT ALL ON public.organization_members TO service_role;
ALTER TABLE public.organization_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.app_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.app_roles TO authenticated;
GRANT ALL ON public.app_roles TO service_role;
ALTER TABLE public.app_roles ENABLE ROW LEVEL SECURITY;

-- =========== Funções de segurança ===========
CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid DEFAULT auth.uid())
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.app_roles WHERE user_id = _user_id AND role = 'super_admin');
$$;

CREATE OR REPLACE FUNCTION public.current_org_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT organization_id FROM public.organization_members WHERE user_id = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.default_org_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT id FROM public.organizations ORDER BY created_at LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.can_access_org(_org uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT public.is_super_admin() OR (_org IS NOT NULL AND _org = public.current_org_id());
$$;

CREATE OR REPLACE FUNCTION public.set_org_id()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.organization_id IS NULL THEN
    NEW.organization_id := COALESCE(public.current_org_id(), public.default_org_id());
  END IF;
  RETURN NEW;
END;
$$;

CREATE POLICY "org visivel para membros e admin" ON public.organizations
  FOR SELECT TO authenticated USING (public.can_access_org(id));
CREATE POLICY "admin geral gerencia oficinas" ON public.organizations
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY "membros visiveis na oficina" ON public.organization_members
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.can_access_org(organization_id));
CREATE POLICY "admin geral gerencia membros" ON public.organization_members
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE POLICY "ver proprio papel" ON public.app_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_super_admin());

-- =========== Assinaturas ===========
CREATE TABLE public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL UNIQUE REFERENCES public.organizations(id) ON DELETE CASCADE,
  plano public.plan_tier NOT NULL DEFAULT 'basico',
  status public.subscription_status NOT NULL DEFAULT 'teste',
  valor_mensal numeric NOT NULL DEFAULT 0,
  data_inicio date NOT NULL DEFAULT CURRENT_DATE,
  data_vencimento date,
  proxima_cobranca date,
  teste_fim date,
  provedor text,
  provedor_assinatura_id text,
  provedor_cliente_id text,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.subscriptions TO authenticated;
GRANT ALL ON public.subscriptions TO service_role;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "oficina ve propria assinatura" ON public.subscriptions
  FOR SELECT TO authenticated USING (public.can_access_org(organization_id));
CREATE POLICY "admin geral gerencia assinaturas" ON public.subscriptions
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());
CREATE TRIGGER subscriptions_updated_at BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.subscription_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  acao text NOT NULL,
  plano_anterior public.plan_tier,
  plano_novo public.plan_tier,
  status_anterior public.subscription_status,
  status_novo public.subscription_status,
  detalhes text,
  admin_user_id uuid,
  admin_email text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.subscription_history TO authenticated;
GRANT ALL ON public.subscription_history TO service_role;
ALTER TABLE public.subscription_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "historico visivel" ON public.subscription_history
  FOR SELECT TO authenticated USING (public.can_access_org(organization_id));
CREATE POLICY "admin geral registra historico" ON public.subscription_history
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

CREATE TABLE public.plan_features (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plano public.plan_tier NOT NULL,
  feature text NOT NULL,
  habilitado boolean NOT NULL DEFAULT true,
  descricao text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (plano, feature)
);
GRANT SELECT ON public.plan_features TO anon;
GRANT SELECT ON public.plan_features TO authenticated;
GRANT ALL ON public.plan_features TO service_role;
ALTER TABLE public.plan_features ENABLE ROW LEVEL SECURITY;
CREATE POLICY "planos sao publicos para leitura" ON public.plan_features
  FOR SELECT USING (true);
CREATE POLICY "admin geral gerencia planos" ON public.plan_features
  FOR ALL TO authenticated USING (public.is_super_admin()) WITH CHECK (public.is_super_admin());

INSERT INTO public.plan_features (plano, feature, descricao) VALUES
  ('basico','clientes','Cadastro de clientes'),
  ('basico','veiculos','Cadastro de veículos'),
  ('basico','ordens','Ordens de serviço'),
  ('profissional','clientes','Cadastro de clientes'),
  ('profissional','veiculos','Cadastro de veículos'),
  ('profissional','ordens','Ordens de serviço'),
  ('profissional','relatorios','Relatórios'),
  ('profissional','leitura_placa','Leitura de placa'),
  ('premium','clientes','Cadastro de clientes'),
  ('premium','veiculos','Cadastro de veículos'),
  ('premium','ordens','Ordens de serviço'),
  ('premium','relatorios','Relatórios'),
  ('premium','leitura_placa','Leitura de placa'),
  ('premium','emergencia','Atendimento emergencial');

-- =========== Oficina inicial + admin geral ===========
INSERT INTO public.organizations (nome, responsavel, email)
VALUES ('Kevin Car', 'Kevin Mendes', 'kevinmendes123321@gmail.com');

INSERT INTO public.subscriptions (organization_id, plano, status, valor_mensal, data_vencimento, proxima_cobranca)
SELECT id, 'premium', 'ativa', 0, CURRENT_DATE + INTERVAL '1 year', CURRENT_DATE + INTERVAL '1 year'
FROM public.organizations WHERE nome = 'Kevin Car';

INSERT INTO public.app_roles (user_id, role)
SELECT u.id, 'super_admin' FROM auth.users u WHERE u.email = 'kevinmendes123321@gmail.com'
ON CONFLICT DO NOTHING;

INSERT INTO public.organization_members (organization_id, user_id, role)
SELECT o.id, u.id, 'owner'
FROM public.organizations o, auth.users u
WHERE o.nome = 'Kevin Car' AND u.email = 'kevinmendes123321@gmail.com'
ON CONFLICT DO NOTHING;

-- =========== Vincular tabelas existentes ===========
DO $$
DECLARE t text; org uuid;
BEGIN
  SELECT id INTO org FROM public.organizations WHERE nome = 'Kevin Car';
  FOREACH t IN ARRAY ARRAY['clientes','veiculos','servicos_veiculo','lancamentos','chamados_emergencia','emergencia_config','push_subscriptions']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE', t);
    EXECUTE format('UPDATE public.%I SET organization_id = %L WHERE organization_id IS NULL', t, org);
    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN organization_id SET NOT NULL', t);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I ON public.%I (organization_id)', t || '_org_idx', t);
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', t || '_set_org', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE INSERT ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_org_id()', t || '_set_org', t);
  END LOOP;
END $$;

-- =========== Substituir políticas abertas ===========
DO $$
DECLARE r record; t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['clientes','veiculos','servicos_veiculo','lancamentos','chamados_emergencia','emergencia_config','push_subscriptions']
  LOOP
    FOR r IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename=t LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', r.policyname, t);
    END LOOP;
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format($f$CREATE POLICY "acesso por oficina" ON public.%I FOR ALL TO authenticated USING (public.can_access_org(organization_id)) WITH CHECK (public.can_access_org(organization_id))$f$, t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
  END LOOP;
END $$;