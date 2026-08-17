CREATE TABLE public.lancamentos (
  id uuid primary key default gen_random_uuid(),
  data date not null default current_date,
  descricao text not null,
  valor numeric not null default 0,
  pago boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lancamentos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lancamentos TO authenticated;
GRANT ALL ON public.lancamentos TO service_role;
ALTER TABLE public.lancamentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Acesso livre aos lancamentos" ON public.lancamentos FOR ALL USING (true) WITH CHECK (true);
CREATE TRIGGER set_lancamentos_updated_at BEFORE UPDATE ON public.lancamentos FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();