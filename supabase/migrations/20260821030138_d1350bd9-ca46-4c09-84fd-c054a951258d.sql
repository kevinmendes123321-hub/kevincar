ALTER TABLE public.lancamentos
  ADD COLUMN IF NOT EXISTS token_publico uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS link_ativo boolean NOT NULL DEFAULT true;

CREATE UNIQUE INDEX IF NOT EXISTS lancamentos_token_publico_key ON public.lancamentos (token_publico);

CREATE TABLE IF NOT EXISTS public.os_anexos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL DEFAULT COALESCE(current_org_id(), default_org_id()) REFERENCES public.organizations(id),
  lancamento_id uuid NOT NULL REFERENCES public.lancamentos(id) ON DELETE CASCADE,
  tipo_midia text NOT NULL DEFAULT 'imagem',
  mime_type text NOT NULL DEFAULT 'image/jpeg',
  storage_path text NOT NULL,
  etapa text NOT NULL DEFAULT 'entrada',
  legenda text,
  tamanho_bytes integer,
  visivel_cliente boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT os_anexos_tipo_midia_check CHECK (tipo_midia IN ('imagem','video','documento')),
  CONSTRAINT os_anexos_etapa_check CHECK (etapa IN ('entrada','diagnostico','durante','depois','evidencia'))
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.os_anexos TO authenticated;
GRANT ALL ON public.os_anexos TO service_role;

ALTER TABLE public.os_anexos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "acesso por oficina" ON public.os_anexos
  FOR ALL TO authenticated
  USING (can_access_org(organization_id))
  WITH CHECK (can_access_org(organization_id));

CREATE TRIGGER os_anexos_set_org BEFORE INSERT ON public.os_anexos
  FOR EACH ROW EXECUTE FUNCTION public.set_org_id();

CREATE INDEX IF NOT EXISTS os_anexos_lancamento_idx ON public.os_anexos (lancamento_id);