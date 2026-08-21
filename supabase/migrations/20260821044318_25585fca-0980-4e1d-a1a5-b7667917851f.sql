-- 1. Acesso ativo/suspenso por membro
ALTER TABLE public.organization_members
  ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true;

-- 2. Funções de contexto passam a exigir acesso ativo
CREATE OR REPLACE FUNCTION public.current_org_id()
 RETURNS uuid
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT organization_id FROM public.organization_members
   WHERE user_id = auth.uid() AND ativo LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.current_org_role(_user_id uuid DEFAULT auth.uid())
 RETURNS org_member_role
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT role FROM public.organization_members
   WHERE user_id = _user_id AND ativo LIMIT 1;
$function$;

CREATE OR REPLACE FUNCTION public.has_permission(_permission text, _user_id uuid DEFAULT auth.uid())
 RETURNS boolean
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT public.is_super_admin(_user_id)
    OR EXISTS (
      SELECT 1
      FROM public.organization_members m
      JOIN public.role_permissions rp ON rp.role = m.role
      WHERE m.user_id = _user_id AND m.ativo AND rp.permission = _permission
    );
$function$;

-- 3. Convites de acesso
CREATE TABLE IF NOT EXISTS public.convites_acesso (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  email text NOT NULL,
  role org_member_role NOT NULL,
  funcionario_id uuid REFERENCES public.funcionarios(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'pendente',
  convidado_por uuid,
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  expira_em timestamptz NOT NULL DEFAULT now() + interval '7 days',
  aceito_em timestamptz,
  CONSTRAINT convites_acesso_status_check
    CHECK (status IN ('pendente','aceito','cancelado','expirado')),
  CONSTRAINT convites_acesso_role_check CHECK (role <> 'owner')
);

CREATE UNIQUE INDEX IF NOT EXISTS convites_acesso_pendente_unico
  ON public.convites_acesso (organization_id, lower(email))
  WHERE status = 'pendente';

GRANT SELECT ON public.convites_acesso TO authenticated;
GRANT ALL ON public.convites_acesso TO service_role;
ALTER TABLE public.convites_acesso ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "convites leitura" ON public.convites_acesso;
CREATE POLICY "convites leitura" ON public.convites_acesso
  FOR SELECT TO authenticated
  USING (public.can_access_org(organization_id));

-- 4. Limites de usuários com login por plano efetivo
CREATE OR REPLACE FUNCTION public.limite_usuarios(_org uuid DEFAULT public.current_org_id())
 RETURNS integer
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT CASE public.plano_efetivo(_org)
    WHEN 'basico' THEN 2
    WHEN 'profissional' THEN 5
    WHEN 'premium' THEN 10
    ELSE 1
  END;
$function$;

CREATE OR REPLACE FUNCTION public.ocupacao_acessos(_org uuid DEFAULT public.current_org_id())
 RETURNS integer
 LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
  SELECT (
    SELECT count(*) FROM public.organization_members m
     WHERE m.organization_id = _org AND m.ativo
  ) + (
    SELECT count(*) FROM public.convites_acesso c
     WHERE c.organization_id = _org
       AND c.status = 'pendente'
       AND c.expira_em > now()
       AND (
         c.user_id IS NULL
         OR NOT EXISTS (
           SELECT 1 FROM public.organization_members m2
            WHERE m2.organization_id = _org AND m2.user_id = c.user_id AND m2.ativo
         )
       )
  );
$function$;

-- 5. Criação de convite com reserva de vaga (lock + limite na mesma transação)
CREATE OR REPLACE FUNCTION public.criar_convite_com_limite(
  _email text,
  _role org_member_role,
  _funcionario_id uuid DEFAULT NULL
)
 RETURNS uuid
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _org uuid; _id uuid; _limite integer; _ocupado integer; _org_func uuid;
BEGIN
  _org := public.current_org_id();
  IF _org IS NULL THEN RAISE EXCEPTION 'Usuario sem oficina ativa'; END IF;
  IF NOT public.has_permission('funcionarios.gerenciar') THEN
    RAISE EXCEPTION 'Sem permissao para gerenciar acessos';
  END IF;
  IF _role = 'owner' THEN RAISE EXCEPTION 'Nao e permitido conceder o papel de dono por convite'; END IF;
  IF NOT public.org_tem_recurso('equipe', _org) THEN
    RAISE EXCEPTION 'Equipe nao esta disponivel no plano atual';
  END IF;

  IF _funcionario_id IS NOT NULL THEN
    SELECT organization_id INTO _org_func FROM public.funcionarios WHERE id = _funcionario_id;
    IF _org_func IS NULL OR _org_func <> _org THEN
      RAISE EXCEPTION 'Funcionario pertence a outra oficina';
    END IF;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('acessos_' || _org::text, 0));

  UPDATE public.convites_acesso
     SET status = 'expirado'
   WHERE organization_id = _org AND status = 'pendente' AND expira_em <= now();

  _limite := public.limite_usuarios(_org);
  _ocupado := public.ocupacao_acessos(_org);
  IF _ocupado >= _limite THEN
    RAISE EXCEPTION 'Limite de % acessos do plano atingido (% em uso). Remova um acesso ou faça upgrade.', _limite, _ocupado;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.convites_acesso
     WHERE organization_id = _org AND lower(email) = lower(trim(_email)) AND status = 'pendente'
  ) THEN
    RAISE EXCEPTION 'Ja existe um convite pendente para este e-mail';
  END IF;

  INSERT INTO public.convites_acesso (organization_id, email, role, funcionario_id, convidado_por)
  VALUES (_org, lower(trim(_email)), _role, _funcionario_id, auth.uid())
  RETURNING id INTO _id;

  RETURN _id;
END $function$;

-- 6. Ativar/suspender acesso de um membro (limite validado na reativação)
CREATE OR REPLACE FUNCTION public.definir_acesso_membro(_user_id uuid, _ativo boolean)
 RETURNS void
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE _org uuid; _role org_member_role; _limite integer; _ocupado integer;
BEGIN
  _org := public.current_org_id();
  IF _org IS NULL THEN RAISE EXCEPTION 'Usuario sem oficina ativa'; END IF;
  IF NOT public.has_permission('funcionarios.gerenciar') THEN
    RAISE EXCEPTION 'Sem permissao para gerenciar acessos';
  END IF;

  SELECT role INTO _role FROM public.organization_members
   WHERE organization_id = _org AND user_id = _user_id;
  IF _role IS NULL THEN RAISE EXCEPTION 'Membro nao encontrado nesta oficina'; END IF;
  IF _role = 'owner' AND NOT _ativo THEN
    RAISE EXCEPTION 'O acesso do proprietario nao pode ser suspenso';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('acessos_' || _org::text, 0));

  IF _ativo THEN
    _limite := public.limite_usuarios(_org);
    _ocupado := public.ocupacao_acessos(_org);
    IF _ocupado >= _limite THEN
      RAISE EXCEPTION 'Limite de % acessos do plano atingido (% em uso).', _limite, _ocupado;
    END IF;
  END IF;

  UPDATE public.organization_members SET ativo = _ativo
   WHERE organization_id = _org AND user_id = _user_id;
END $function$;

-- 7. Gestão de membros pela própria oficina (sem apagar dados de funcionários)
DROP POLICY IF EXISTS "gestor atualiza membros da oficina" ON public.organization_members;
CREATE POLICY "gestor atualiza membros da oficina" ON public.organization_members
  FOR UPDATE TO authenticated
  USING (public.can_access_org(organization_id) AND public.has_permission('funcionarios.gerenciar'))
  WITH CHECK (public.can_access_org(organization_id) AND public.has_permission('funcionarios.gerenciar'));

DROP POLICY IF EXISTS "gestor remove membros da oficina" ON public.organization_members;
CREATE POLICY "gestor remove membros da oficina" ON public.organization_members
  FOR DELETE TO authenticated
  USING (
    public.can_access_org(organization_id)
    AND public.has_permission('funcionarios.gerenciar')
    AND role <> 'owner'
  );