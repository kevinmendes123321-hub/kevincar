-- Permite que qualquer membro ativo leia as configurações da organização
DROP POLICY IF EXISTS "oficina le propria org" ON public.organizations;
CREATE POLICY "oficina le propria org"
  ON public.organizations
  FOR SELECT
  TO authenticated
  USING (can_access_org(id));

-- Permite leitura de expediente para membros
ALTER TABLE public.expediente ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.expediente TO authenticated;
DROP POLICY IF EXISTS "membros leem expediente" ON public.expediente;
CREATE POLICY "membros leem expediente"
  ON public.expediente
  FOR SELECT
  TO authenticated
  USING (can_access_org(organization_id));

-- Permite leitura de agenda_config para membros
ALTER TABLE public.agenda_config ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.agenda_config TO authenticated;
DROP POLICY IF EXISTS "membros leem agenda_config" ON public.agenda_config;
CREATE POLICY "membros leem agenda_config"
  ON public.agenda_config
  FOR SELECT
  TO authenticated
  USING (can_access_org(organization_id));

-- Permite leitura de message_templates para membros
ALTER TABLE public.message_templates ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.message_templates TO authenticated;
DROP POLICY IF EXISTS "membros leem message_templates" ON public.message_templates;
CREATE POLICY "membros leem message_templates"
  ON public.message_templates
  FOR SELECT
  TO authenticated
  USING (can_access_org(organization_id));
