ALTER TABLE public.subscriptions
  ADD COLUMN IF NOT EXISTS metodo_pagamento text,
  ADD COLUMN IF NOT EXISTS status_pagamento text,
  ADD COLUMN IF NOT EXISTS ultimo_pagamento_em date,
  ADD COLUMN IF NOT EXISTS cancelada_em timestamptz;

ALTER TABLE public.assinatura_pagamentos
  ADD COLUMN IF NOT EXISTS provedor_pagamento_id text,
  ADD COLUMN IF NOT EXISTS status text;

CREATE UNIQUE INDEX IF NOT EXISTS assinatura_pagamentos_provedor_pagamento_id_key
  ON public.assinatura_pagamentos (provedor_pagamento_id)
  WHERE provedor_pagamento_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS public.asaas_webhook_eventos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id text NOT NULL,
  evento text NOT NULL,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  recebido_em timestamptz NOT NULL DEFAULT now(),
  processado_em timestamptz,
  erro text
);

CREATE UNIQUE INDEX IF NOT EXISTS asaas_webhook_eventos_event_id_key
  ON public.asaas_webhook_eventos (event_id);

GRANT SELECT ON public.asaas_webhook_eventos TO authenticated;
GRANT ALL ON public.asaas_webhook_eventos TO service_role;

ALTER TABLE public.asaas_webhook_eventos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "asaas_webhook_eventos_admin_select" ON public.asaas_webhook_eventos;
CREATE POLICY "asaas_webhook_eventos_admin_select"
  ON public.asaas_webhook_eventos
  FOR SELECT
  TO authenticated
  USING (public.is_super_admin());