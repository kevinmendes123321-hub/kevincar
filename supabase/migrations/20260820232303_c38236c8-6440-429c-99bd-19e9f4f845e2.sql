CREATE TABLE public.servicos_catalogo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT COALESCE(public.current_org_id(), public.default_org_id()) REFERENCES public.organizations(id) ON DELETE CASCADE,
  nome text NOT NULL,
  categoria text,
  descricao text,
  valor_padrao numeric NOT NULL DEFAULT 0,
  tempo_estimado_min integer,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.servicos_catalogo TO authenticated;
GRANT ALL ON public.servicos_catalogo TO service_role;
ALTER TABLE public.servicos_catalogo ENABLE ROW LEVEL SECURITY;
CREATE POLICY "acesso por oficina" ON public.servicos_catalogo FOR ALL TO authenticated
  USING (public.can_access_org(organization_id)) WITH CHECK (public.can_access_org(organization_id));
CREATE TRIGGER servicos_catalogo_set_org BEFORE INSERT ON public.servicos_catalogo FOR EACH ROW EXECUTE FUNCTION public.set_org_id();
CREATE TRIGGER servicos_catalogo_updated_at BEFORE UPDATE ON public.servicos_catalogo FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE UNIQUE INDEX servicos_catalogo_org_nome_idx ON public.servicos_catalogo (organization_id, lower(nome));

CREATE TABLE public.lancamento_itens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT COALESCE(public.current_org_id(), public.default_org_id()) REFERENCES public.organizations(id) ON DELETE CASCADE,
  lancamento_id uuid NOT NULL REFERENCES public.lancamentos(id) ON DELETE CASCADE,
  servico_id uuid REFERENCES public.servicos_catalogo(id) ON DELETE SET NULL,
  nome text NOT NULL,
  valor numeric NOT NULL DEFAULT 0,
  quantidade integer NOT NULL DEFAULT 1,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lancamento_itens TO authenticated;
GRANT ALL ON public.lancamento_itens TO service_role;
ALTER TABLE public.lancamento_itens ENABLE ROW LEVEL SECURITY;
CREATE POLICY "acesso por oficina" ON public.lancamento_itens FOR ALL TO authenticated
  USING (public.can_access_org(organization_id)) WITH CHECK (public.can_access_org(organization_id));
CREATE TRIGGER lancamento_itens_set_org BEFORE INSERT ON public.lancamento_itens FOR EACH ROW EXECUTE FUNCTION public.set_org_id();
CREATE INDEX lancamento_itens_lancamento_idx ON public.lancamento_itens (lancamento_id);

ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS tipo_negocio text;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS tipo_negocio_outro text;
ALTER TABLE public.lancamentos ADD COLUMN IF NOT EXISTS desconto numeric NOT NULL DEFAULT 0;