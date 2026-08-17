CREATE TABLE public.veiculos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  placa TEXT NOT NULL UNIQUE,
  marca TEXT,
  modelo TEXT,
  ano INTEGER,
  cor TEXT,
  combustivel TEXT,
  categoria TEXT,
  chassi TEXT,
  renavam TEXT,
  municipio TEXT,
  uf TEXT,
  cliente TEXT,
  observacoes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.veiculos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.veiculos TO authenticated;
GRANT ALL ON public.veiculos TO service_role;
ALTER TABLE public.veiculos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso livre aos veiculos" ON public.veiculos FOR ALL USING (true) WITH CHECK (true);

CREATE TABLE public.servicos_veiculo (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  veiculo_id UUID NOT NULL REFERENCES public.veiculos(id) ON DELETE CASCADE,
  data DATE NOT NULL DEFAULT current_date,
  descricao TEXT NOT NULL,
  valor NUMERIC(10,2) NOT NULL DEFAULT 0,
  pago BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.servicos_veiculo TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.servicos_veiculo TO authenticated;
GRANT ALL ON public.servicos_veiculo TO service_role;
ALTER TABLE public.servicos_veiculo ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso livre aos servicos" ON public.servicos_veiculo FOR ALL USING (true) WITH CHECK (true);

CREATE INDEX idx_servicos_veiculo_veiculo_id ON public.servicos_veiculo(veiculo_id);

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_veiculos_updated_at
BEFORE UPDATE ON public.veiculos
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();