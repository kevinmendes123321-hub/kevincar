CREATE TABLE public.despesas (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id uuid NOT NULL DEFAULT COALESCE(public.current_org_id(), public.default_org_id()) REFERENCES public.organizations(id),
  descricao text NOT NULL,
  categoria text,
  valor numeric NOT NULL DEFAULT 0 CHECK (valor >= 0),
  data date NOT NULL DEFAULT CURRENT_DATE,
  observacao text,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.despesas TO authenticated;
GRANT ALL ON public.despesas TO service_role;

ALTER TABLE public.despesas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "acesso por oficina" ON public.despesas
  FOR ALL TO authenticated
  USING (public.can_access_org(organization_id))
  WITH CHECK (public.can_access_org(organization_id));

CREATE TRIGGER despesas_set_org BEFORE INSERT ON public.despesas
  FOR EACH ROW EXECUTE FUNCTION public.set_org_id();

CREATE INDEX despesas_org_data_idx ON public.despesas (organization_id, data);

ALTER TABLE public.lancamentos ADD COLUMN forma_pagamento text;
ALTER TABLE public.lancamentos ADD CONSTRAINT lancamentos_forma_pagamento_check
  CHECK (forma_pagamento IS NULL OR forma_pagamento IN ('dinheiro','pix','debito','credito','transferencia','outro'));

ALTER TABLE public.organizations ADD COLUMN meta_faturamento_mensal numeric;