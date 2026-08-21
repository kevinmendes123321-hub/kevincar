CREATE TABLE public.expediente (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  dia_semana smallint NOT NULL,
  inicio time NOT NULL,
  fim time NOT NULL,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT expediente_dia_valido CHECK (dia_semana BETWEEN 0 AND 6),
  CONSTRAINT expediente_intervalo_valido CHECK (fim > inicio)
);

CREATE INDEX expediente_org_dia_idx ON public.expediente (organization_id, dia_semana);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.expediente TO authenticated;
GRANT ALL ON public.expediente TO service_role;

ALTER TABLE public.expediente ENABLE ROW LEVEL SECURITY;

CREATE POLICY "expediente leitura" ON public.expediente FOR SELECT TO authenticated
  USING (can_access_org(organization_id) AND org_tem_recurso('agenda', organization_id));

CREATE POLICY "expediente escrita" ON public.expediente FOR INSERT TO authenticated
  WITH CHECK (can_access_org(organization_id) AND org_tem_recurso('agenda', organization_id));

CREATE POLICY "expediente atualizacao" ON public.expediente FOR UPDATE TO authenticated
  USING (can_access_org(organization_id) AND org_tem_recurso('agenda', organization_id))
  WITH CHECK (can_access_org(organization_id));

CREATE POLICY "expediente remocao" ON public.expediente FOR DELETE TO authenticated
  USING (can_access_org(organization_id) AND org_tem_recurso('agenda', organization_id));

CREATE TRIGGER expediente_set_org BEFORE INSERT ON public.expediente
  FOR EACH ROW EXECUTE FUNCTION public.set_org_id();

CREATE TRIGGER expediente_updated_at BEFORE UPDATE ON public.expediente
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();