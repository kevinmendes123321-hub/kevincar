ALTER TABLE public.lancamentos
  ADD COLUMN IF NOT EXISTS status text,
  ADD COLUMN IF NOT EXISTS aprovacao_status text,
  ADD COLUMN IF NOT EXISTS aprovacao_em timestamptz,
  ADD COLUMN IF NOT EXISTS aprovacao_motivo text;

UPDATE public.lancamentos SET status = 'concluido' WHERE status IS NULL;

ALTER TABLE public.lancamentos
  ALTER COLUMN status SET DEFAULT 'em_servico',
  ALTER COLUMN status SET NOT NULL;

ALTER TABLE public.lancamento_itens
  ADD COLUMN IF NOT EXISTS tipo text NOT NULL DEFAULT 'servico',
  ADD COLUMN IF NOT EXISTS custo_unitario numeric NOT NULL DEFAULT 0;