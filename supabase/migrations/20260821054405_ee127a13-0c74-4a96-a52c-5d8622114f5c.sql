CREATE TABLE public.assinatura_pagamentos (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  valor numeric NOT NULL DEFAULT 0 CHECK (valor >= 0),
  data_pagamento date NOT NULL DEFAULT current_date,
  competencia date NOT NULL DEFAULT date_trunc('month', current_date)::date,
  plano plan_tier,
  forma text,
  observacao text,
  registrado_por uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX assinatura_pagamentos_org_idx ON public.assinatura_pagamentos (organization_id);
CREATE INDEX assinatura_pagamentos_data_idx ON public.assinatura_pagamentos (data_pagamento);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.assinatura_pagamentos TO authenticated;
GRANT ALL ON public.assinatura_pagamentos TO service_role;

ALTER TABLE public.assinatura_pagamentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Somente admin geral gerencia pagamentos"
  ON public.assinatura_pagamentos FOR ALL TO authenticated
  USING (public.is_super_admin())
  WITH CHECK (public.is_super_admin());

ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS arquivada_em timestamp with time zone;