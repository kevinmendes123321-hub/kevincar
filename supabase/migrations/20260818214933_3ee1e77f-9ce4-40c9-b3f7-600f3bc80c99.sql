CREATE TABLE public.emergencia_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  taxa_ate_18 numeric NOT NULL DEFAULT 80,
  taxa_18_22 numeric NOT NULL DEFAULT 100,
  taxa_22_00 numeric NOT NULL DEFAULT 130,
  taxa_00_03 numeric NOT NULL DEFAULT 160,
  km_incluido numeric NOT NULL DEFAULT 10,
  valor_km_adicional numeric NOT NULL DEFAULT 3,
  oficina_lat double precision,
  oficina_lng double precision,
  pix_chave text,
  pix_nome text,
  whatsapp_oficina text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emergencia_config TO authenticated;
GRANT ALL ON public.emergencia_config TO service_role;
ALTER TABLE public.emergencia_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin gerencia config" ON public.emergencia_config FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER emergencia_config_updated_at BEFORE UPDATE ON public.emergencia_config FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

INSERT INTO public.emergencia_config (id) VALUES (gen_random_uuid());

CREATE TABLE public.chamados_emergencia (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_publico uuid NOT NULL DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  whatsapp text NOT NULL,
  veiculo text NOT NULL,
  modelo text,
  ano text,
  placa text,
  endereco text NOT NULL,
  lat double precision,
  lng double precision,
  distancia_km numeric,
  descricao text NOT NULL,
  painel_acende text,
  motor_gira text,
  pegou_e_morreu text,
  luz_injecao text,
  suspeita_bateria text,
  foto_url text,
  comprovante_url text,
  taxa numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'aguardando_pagamento',
  status_pagamento text NOT NULL DEFAULT 'aguardando',
  aceite_termos boolean NOT NULL DEFAULT false,
  observacao_interna text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX chamados_emergencia_token_idx ON public.chamados_emergencia (token_publico);
CREATE INDEX chamados_emergencia_status_idx ON public.chamados_emergencia (status, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chamados_emergencia TO authenticated;
GRANT ALL ON public.chamados_emergencia TO service_role;
ALTER TABLE public.chamados_emergencia ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin gerencia chamados" ON public.chamados_emergencia FOR ALL TO authenticated USING (true) WITH CHECK (true);
CREATE TRIGGER chamados_emergencia_updated_at BEFORE UPDATE ON public.chamados_emergencia FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE public.push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  endpoint text NOT NULL UNIQUE,
  p256dh text NOT NULL,
  auth text NOT NULL,
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.push_subscriptions TO authenticated;
GRANT ALL ON public.push_subscriptions TO service_role;
ALTER TABLE public.push_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admin gerencia push" ON public.push_subscriptions FOR ALL TO authenticated USING (true) WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE public.chamados_emergencia;