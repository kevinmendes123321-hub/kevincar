-- 1. Bloqueios da agenda: validação própria (só responsavel_id)
CREATE OR REPLACE FUNCTION public.validar_vinculos_bloqueio()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE org_resp uuid;
BEGIN
  IF NEW.responsavel_id IS NOT NULL THEN
    SELECT organization_id INTO org_resp FROM public.funcionarios WHERE id = NEW.responsavel_id;
    IF org_resp IS NULL OR org_resp <> NEW.organization_id THEN
      RAISE EXCEPTION 'Responsavel pertence a outra empresa';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS agenda_bloqueios_validar ON public.agenda_bloqueios;
CREATE TRIGGER agenda_bloqueios_validar
BEFORE INSERT OR UPDATE ON public.agenda_bloqueios
FOR EACH ROW EXECUTE FUNCTION public.validar_vinculos_bloqueio();

-- 2. Expediente exigido dentro de agendar_horario
CREATE OR REPLACE FUNCTION public.agendar_horario(_inicio timestamp with time zone, _fim timestamp with time zone, _id uuid DEFAULT NULL::uuid, _cliente_id uuid DEFAULT NULL::uuid, _veiculo_id uuid DEFAULT NULL::uuid, _servico_id uuid DEFAULT NULL::uuid, _responsavel_id uuid DEFAULT NULL::uuid, _titulo text DEFAULT NULL::text, _status text DEFAULT 'agendado'::text, _observacao text DEFAULT NULL::text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _org uuid;
  _res uuid;
  _ocupa boolean;
  _antecedencia integer := 0;
  _exigir boolean := false;
  _status_final text;
  _ini_loc timestamp;
  _fim_loc timestamp;
  _tem_exp boolean;
BEGIN
  _org := public.current_org_id();
  IF _org IS NULL THEN RAISE EXCEPTION 'Usuario sem empresa ativa'; END IF;
  IF NOT public.org_tem_recurso('agenda', _org) THEN
    RAISE EXCEPTION 'A Agenda nao esta disponivel no plano atual';
  END IF;
  IF _fim <= _inicio THEN RAISE EXCEPTION 'O horario final precisa ser maior que o inicial'; END IF;

  SELECT COALESCE(c.antecedencia_min_horas, 0), COALESCE(c.exigir_confirmacao, false)
    INTO _antecedencia, _exigir
    FROM public.agenda_config c WHERE c.organization_id = _org;

  IF COALESCE(_antecedencia, 0) > 0 AND _inicio < now() + make_interval(hours => _antecedencia) THEN
    RAISE EXCEPTION 'Esta empresa exige pelo menos % hora(s) de antecedencia para agendar.', _antecedencia;
  END IF;

  IF _id IS NOT NULL THEN
    PERFORM 1 FROM public.agendamentos WHERE id = _id AND organization_id = _org;
    IF NOT FOUND THEN RAISE EXCEPTION 'Agendamento nao encontrado'; END IF;
  END IF;

  _status_final := COALESCE(_status, 'agendado');
  IF _id IS NULL AND COALESCE(_exigir, false) AND _status_final = 'confirmado' THEN
    _status_final := 'agendado';
  END IF;

  _ocupa := _status_final IN ('agendado','confirmado','em_atendimento');

  -- Expediente: quando a empresa configurou horarios ativos, o periodo inteiro
  -- precisa caber em um unico periodo do mesmo dia da semana.
  IF _ocupa THEN
    SELECT EXISTS (SELECT 1 FROM public.expediente e WHERE e.organization_id = _org AND e.ativo)
      INTO _tem_exp;
    IF _tem_exp THEN
      _ini_loc := _inicio AT TIME ZONE 'America/Bahia';
      _fim_loc := _fim AT TIME ZONE 'America/Bahia';
      IF _ini_loc::date <> _fim_loc::date THEN
        RAISE EXCEPTION 'Horario fora do expediente da empresa.';
      END IF;
      IF NOT EXISTS (
        SELECT 1 FROM public.expediente e
        WHERE e.organization_id = _org
          AND e.ativo
          AND e.dia_semana = EXTRACT(dow FROM _ini_loc)::smallint
          AND _ini_loc::time >= e.inicio
          AND _fim_loc::time <= e.fim
      ) THEN
        RAISE EXCEPTION 'Horario fora do expediente da empresa.';
      END IF;
    END IF;
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('agenda_' || _org::text, 0));

  IF _ocupa THEN
    IF EXISTS (
      SELECT 1 FROM public.agendamentos a
      WHERE a.organization_id = _org
        AND (_id IS NULL OR a.id <> _id)
        AND a.status IN ('agendado','confirmado','em_atendimento')
        AND a.inicio < _fim AND a.fim > _inicio
        AND (
          (_responsavel_id IS NOT NULL AND a.responsavel_id = _responsavel_id)
          OR (_responsavel_id IS NULL AND a.responsavel_id IS NULL)
        )
    ) THEN
      RAISE EXCEPTION 'Este horario acabou de ficar indisponivel. Escolha outro horario.';
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.agenda_bloqueios b
      WHERE b.organization_id = _org
        AND b.inicio < _fim AND b.fim > _inicio
        AND (b.responsavel_id IS NULL OR b.responsavel_id = _responsavel_id)
    ) THEN
      RAISE EXCEPTION 'Existe um bloqueio na agenda neste periodo. Escolha outro horario.';
    END IF;
  END IF;

  IF _id IS NULL THEN
    INSERT INTO public.agendamentos (
      organization_id, cliente_id, veiculo_id, servico_id, responsavel_id,
      titulo, inicio, fim, status, observacao, created_by
    ) VALUES (
      _org, _cliente_id, _veiculo_id, _servico_id, _responsavel_id,
      _titulo, _inicio, _fim, _status_final, _observacao, auth.uid()
    ) RETURNING id INTO _res;
  ELSE
    UPDATE public.agendamentos SET
      cliente_id = _cliente_id,
      veiculo_id = _veiculo_id,
      servico_id = _servico_id,
      responsavel_id = _responsavel_id,
      titulo = _titulo,
      inicio = _inicio,
      fim = _fim,
      status = _status_final,
      observacao = _observacao,
      confirmado_em = CASE WHEN _status_final = 'confirmado' THEN COALESCE(confirmado_em, now()) ELSE confirmado_em END,
      cancelado_em = CASE WHEN _status_final = 'cancelado' THEN COALESCE(cancelado_em, now()) ELSE cancelado_em END,
      cancelado_por = CASE WHEN _status_final = 'cancelado' THEN COALESCE(cancelado_por, 'equipe') ELSE cancelado_por END
    WHERE id = _id AND organization_id = _org
    RETURNING id INTO _res;
  END IF;

  RETURN _res;
END $function$;

-- 3. Gates de plano tambem na escrita
DROP POLICY IF EXISTS "produtos escrita" ON public.produtos;
CREATE POLICY "produtos escrita" ON public.produtos FOR INSERT TO authenticated
  WITH CHECK (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('estoque', organization_id));
DROP POLICY IF EXISTS "produtos atualizacao" ON public.produtos;
CREATE POLICY "produtos atualizacao" ON public.produtos FOR UPDATE TO authenticated
  USING (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('estoque', organization_id))
  WITH CHECK (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('estoque', organization_id));
DROP POLICY IF EXISTS "produtos remocao" ON public.produtos;
CREATE POLICY "produtos remocao" ON public.produtos FOR DELETE TO authenticated
  USING (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('estoque', organization_id));

DROP POLICY IF EXISTS "movimentacoes escrita" ON public.estoque_movimentacoes;
CREATE POLICY "movimentacoes escrita" ON public.estoque_movimentacoes FOR INSERT TO authenticated
  WITH CHECK (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('estoque', organization_id));

DROP POLICY IF EXISTS "funcionarios escrita" ON public.funcionarios;
CREATE POLICY "funcionarios escrita" ON public.funcionarios FOR INSERT TO authenticated
  WITH CHECK (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('equipe', organization_id));
DROP POLICY IF EXISTS "funcionarios atualizacao" ON public.funcionarios;
CREATE POLICY "funcionarios atualizacao" ON public.funcionarios FOR UPDATE TO authenticated
  USING (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('equipe', organization_id))
  WITH CHECK (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('equipe', organization_id));
DROP POLICY IF EXISTS "funcionarios remocao" ON public.funcionarios;
CREATE POLICY "funcionarios remocao" ON public.funcionarios FOR DELETE TO authenticated
  USING (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('equipe', organization_id));

DROP POLICY IF EXISTS "anexos escrita" ON public.os_anexos;
CREATE POLICY "anexos escrita" ON public.os_anexos FOR INSERT TO authenticated
  WITH CHECK (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('anexos_os', organization_id));
DROP POLICY IF EXISTS "anexos atualizacao" ON public.os_anexos;
CREATE POLICY "anexos atualizacao" ON public.os_anexos FOR UPDATE TO authenticated
  USING (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('anexos_os', organization_id))
  WITH CHECK (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('anexos_os', organization_id));
DROP POLICY IF EXISTS "anexos remocao" ON public.os_anexos;
CREATE POLICY "anexos remocao" ON public.os_anexos FOR DELETE TO authenticated
  USING (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('anexos_os', organization_id));

-- 4. Despesas exigem permissao financeira; produtos com custo exigem financeiro.ver
DROP POLICY IF EXISTS "despesas leitura" ON public.despesas;
CREATE POLICY "despesas leitura" ON public.despesas FOR SELECT TO authenticated
  USING (can_access_org(organization_id) AND org_tem_recurso('financeiro_avancado', organization_id) AND has_permission('financeiro.ver'));
DROP POLICY IF EXISTS "despesas escrita" ON public.despesas;
CREATE POLICY "despesas escrita" ON public.despesas FOR INSERT TO authenticated
  WITH CHECK (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('financeiro_avancado', organization_id) AND has_permission('financeiro.editar'));
DROP POLICY IF EXISTS "despesas atualizacao" ON public.despesas;
CREATE POLICY "despesas atualizacao" ON public.despesas FOR UPDATE TO authenticated
  USING (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('financeiro_avancado', organization_id) AND has_permission('financeiro.editar'))
  WITH CHECK (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('financeiro_avancado', organization_id) AND has_permission('financeiro.editar'));
DROP POLICY IF EXISTS "despesas remocao" ON public.despesas;
CREATE POLICY "despesas remocao" ON public.despesas FOR DELETE TO authenticated
  USING (can_access_org(organization_id) AND org_ativa(organization_id) AND org_tem_recurso('financeiro_avancado', organization_id) AND has_permission('financeiro.editar'));

DROP POLICY IF EXISTS "produtos leitura" ON public.produtos;
CREATE POLICY "produtos leitura financeira" ON public.produtos FOR SELECT TO authenticated
  USING (can_access_org(organization_id) AND org_tem_recurso('estoque', organization_id) AND has_permission('financeiro.ver'));

CREATE OR REPLACE VIEW public.produtos_operacional AS
  SELECT id, organization_id, nome, sku, categoria, quantidade, estoque_minimo,
         observacao, ativo, created_at, updated_at
  FROM public.produtos p
  WHERE can_access_org(organization_id)
    AND org_tem_recurso('estoque', organization_id);

GRANT SELECT ON public.produtos_operacional TO authenticated;