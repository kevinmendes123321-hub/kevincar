
-- Corrigir policy de message_templates para evitar recursão e permitir leitura para membros da oficina
DROP POLICY IF EXISTS "Users can manage their own organization's templates" ON public.message_templates;
DROP POLICY IF EXISTS "membros leem message_templates" ON public.message_templates;

CREATE POLICY "Membros leem message_templates"
ON public.message_templates
FOR SELECT
TO authenticated
USING (can_access_org(organization_id));

CREATE POLICY "Donos e autorizados gerenciam message_templates"
ON public.message_templates
FOR ALL
TO authenticated
USING (
  can_access_org(organization_id) AND 
  (
    (SELECT role FROM public.organization_members WHERE user_id = auth.uid() AND ativo LIMIT 1) = 'owner' OR 
    has_permission('configuracoes.editar')
  )
)
WITH CHECK (
  can_access_org(organization_id) AND 
  (
    (SELECT role FROM public.organization_members WHERE user_id = auth.uid() AND ativo LIMIT 1) = 'owner' OR 
    has_permission('configuracoes.editar')
  )
);
