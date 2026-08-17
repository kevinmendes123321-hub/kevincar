ALTER TABLE public.lancamentos
  ADD COLUMN IF NOT EXISTS veiculo text,
  ADD COLUMN IF NOT EXISTS placa text,
  ADD COLUMN IF NOT EXISTS servico text,
  ADD COLUMN IF NOT EXISTS usou_scanner boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS valor_scanner numeric NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS observacoes text;