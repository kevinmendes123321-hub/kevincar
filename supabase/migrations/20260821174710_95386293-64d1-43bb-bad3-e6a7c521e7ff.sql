ALTER TABLE public.agendamentos
  ADD COLUMN lancamento_id uuid REFERENCES public.lancamentos(id) ON DELETE SET NULL,
  ADD COLUMN token_publico uuid NOT NULL DEFAULT gen_random_uuid(),
  ADD COLUMN confirmado_em timestamptz,
  ADD COLUMN cancelado_em timestamptz,
  ADD COLUMN cancelado_por text,
  ADD COLUMN lembrete_enviado_em timestamptz,
  ADD COLUMN sinal_solicitado boolean NOT NULL DEFAULT false,
  ADD COLUMN sinal_valor numeric NOT NULL DEFAULT 0,
  ADD COLUMN sinal_status text NOT NULL DEFAULT 'pendente';

ALTER TABLE public.agendamentos
  ADD CONSTRAINT agendamentos_sinal_status_check
  CHECK (sinal_status IN ('pendente','pago','dispensado')),
  ADD CONSTRAINT agendamentos_cancelado_por_check
  CHECK (cancelado_por IS NULL OR cancelado_por IN ('cliente','equipe'));

CREATE UNIQUE INDEX agendamentos_lancamento_unico
  ON public.agendamentos (lancamento_id) WHERE lancamento_id IS NOT NULL;
CREATE UNIQUE INDEX agendamentos_token_publico_idx
  ON public.agendamentos (token_publico);

CREATE TABLE public.agenda_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL UNIQUE REFERENCES public.organizations(id) ON DELETE CASCADE,
  exigir_confirmacao boolean NOT NULL DEFAULT false,
  antecedencia_min_horas integer NOT NULL DEFAULT 0,
  cancelamento_limite_horas integer NOT NULL DEFAULT 0,
  sinal_padrao boolean NOT NULL DEFAULT false,
  sinal_valor_padrao numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT agenda_config_antecedencia_check CHECK (antecedencia_min_horas BETWEEN 0 AND 720),
  CONSTRAINT agenda_config_cancelamento_check CHECK (cancelamento_limite_horas BETWEEN 0 AND 720),
  CONSTRAINT agenda_config_sinal_check CHECK (sinal_valor_padrao >= 0)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.agenda_config TO authenticated;
GRANT ALL ON public.agenda_config TO service_role;

ALTER TABLE public.agenda_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "agenda_config leitura" ON public.agenda_config FOR SELECT TO authenticated
  USING (public.can_access_org(organization_id));
CREATE POLICY "agenda_config escrita" ON public.agenda_config FOR INSERT TO authenticated
  WITH CHECK (public.can_access_org(organization_id));
CREATE POLICY "agenda_config atualizacao" ON public.agenda_config FOR UPDATE TO authenticated
  USING (public.can_access_org(organization_id))
  WITH CHECK (public.can_access_org(organization_id));
CREATE POLICY "agenda_config remocao" ON public.agenda_config FOR DELETE TO authenticated
  USING (public.can_access_org(organization_id));

CREATE TRIGGER agenda_config_set_org BEFORE INSERT ON public.agenda_config
  FOR EACH ROW EXECUTE FUNCTION public.set_org_id();
CREATE TRIGGER agenda_config_updated_at BEFORE UPDATE ON public.agenda_config
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Cria a OS a partir do agendamento, uma unica vez.
CREATE OR REPLACE FUNCTION public.criar_os_do_agendamento(_agendamento_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _org uuid; _ag record; _os uuid; _nome_servico text; _valor numeric := 0;
  _descricao text; _item text; _placa text;
BEGIN
  _org := public.current_org_id();
  IF _org IS NULL THEN RAISE EXCEPTION 'Usuario sem empresa ativa'; END IF;
  IF NOT public.has_permission('os.criar') THEN
    RAISE EXCEPTION 'Sem permissao para criar ordens de servico';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('agenda_os_' || _agendamento_id::text, 0));

  SELECT * INTO _ag FROM public.agendamentos
   WHERE id = _agendamento_id AND organization_id = _org FOR UPDATE;
  IF _ag IS NULL THEN RAISE EXCEPTION 'Agendamento nao encontrado'; END IF;
  IF _ag.lancamento_id IS NOT NULL THEN
    RAISE EXCEPTION 'Este agendamento ja possui uma ordem de servico';
  END IF;

  SELECT s.nome, COALESCE(s.valor_padrao, 0) INTO _nome_servico, _valor
    FROM public.servicos_catalogo s WHERE s.id = _ag.servico_id;

  _descricao := COALESCE(NULLIF(_ag.titulo, ''), _nome_servico, 'Atendimento agendado');

  SELECT COALESCE(v.nome_item, trim(COALESCE(v.marca,'') || ' ' || COALESCE(v.modelo,''))), v.placa
    INTO _item, _placa
    FROM public.veiculos v WHERE v.id = _ag.veiculo_id;

  INSERT INTO public.lancamentos (
    organization_id, data, descricao, valor, pago, status,
    cliente_id, veiculo_id, responsavel_id, servico, veiculo, placa, observacoes
  ) VALUES (
    _org, (_ag.inicio AT TIME ZONE 'America/Bahia')::date, _descricao, COALESCE(_valor, 0), false, 'orcamento',
    _ag.cliente_id, _ag.veiculo_id, _ag.responsavel_id, _nome_servico,
    NULLIF(_item, ''), _placa, _ag.observacao
  ) RETURNING id INTO _os;

  IF _nome_servico IS NOT NULL THEN
    INSERT INTO public.lancamento_itens (organization_id, lancamento_id, servico_id, nome, valor, quantidade, tipo, custo_unitario)
    VALUES (_org, _os, _ag.servico_id, _nome_servico, COALESCE(_valor, 0), 1, 'servico', 0);
  END IF;

  UPDATE public.agendamentos SET lancamento_id = _os WHERE id = _agendamento_id;

  RETURN _os;
END $$;

REVOKE EXECUTE ON FUNCTION public.criar_os_do_agendamento(uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.criar_os_do_agendamento(uuid) TO authenticated;

-- Confirmacao / cancelamento pelo link publico (chamada apenas pelo servidor).
CREATE OR REPLACE FUNCTION public.responder_agendamento_publico(_token uuid, _acao text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE _ag record; _limite integer;
BEGIN
  IF _acao NOT IN ('confirmar','cancelar') THEN RAISE EXCEPTION 'Acao invalida'; END IF;

  SELECT * INTO _ag FROM public.agendamentos WHERE token_publico = _token FOR UPDATE;
  IF _ag IS NULL THEN RAISE EXCEPTION 'Link invalido.'; END IF;

  IF _acao = 'confirmar' THEN
    IF _ag.status <> 'agendado' THEN
      RAISE EXCEPTION 'Este horario nao esta aguardando confirmacao.';
    END IF;
    UPDATE public.agendamentos
       SET status = 'confirmado', confirmado_em = now()
     WHERE id = _ag.id;
    RETURN 'confirmado';
  END IF;

  IF _ag.status NOT IN ('agendado','confirmado') THEN
    RAISE EXCEPTION 'Este horario nao pode mais ser cancelado.';
  END IF;

  SELECT COALESCE(c.cancelamento_limite_horas, 0) INTO _limite
    FROM public.agenda_config c WHERE c.organization_id = _ag.organization_id;

  IF COALESCE(_limite, 0) > 0 AND _ag.inicio - make_interval(hours => _limite) < now() THEN
    RAISE EXCEPTION 'O cancelamento pelo link so e permitido ate % hora(s) antes. Fale com a empresa.', _limite;
  END IF;

  UPDATE public.agendamentos
     SET status = 'cancelado', cancelado_em = now(), cancelado_por = 'cliente'
   WHERE id = _ag.id;
  RETURN 'cancelado';
END $$;

REVOKE EXECUTE ON FUNCTION public.responder_agendamento_publico(uuid, text) FROM anon, public, authenticated;
GRANT EXECUTE ON FUNCTION public.responder_agendamento_publico(uuid, text) TO service_role;

-- Reserva de horario: agora respeita antecedencia minima e exigencia de confirmacao.
CREATE OR REPLACE FUNCTION public.agendar_horario(
  _inicio timestamptz,
  _fim timestamptz,
  _id uuid DEFAULT NULL,
  _cliente_id uuid DEFAULT NULL,
  _veiculo_id uuid DEFAULT NULL,
  _servico_id uuid DEFAULT NULL,
  _responsavel_id uuid DEFAULT NULL,
  _titulo text DEFAULT NULL,
  _status text DEFAULT 'agendado',
  _observacao text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _org uuid;
  _res uuid;
  _ocupa boolean;
  _antecedencia integer := 0;
  _exigir boolean := false;
  _status_final text;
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
END $$;