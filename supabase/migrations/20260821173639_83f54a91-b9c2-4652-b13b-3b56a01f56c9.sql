CREATE TABLE public.agenda_bloqueios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  responsavel_id uuid REFERENCES public.funcionarios(id) ON DELETE CASCADE,
  inicio timestamptz NOT NULL,
  fim timestamptz NOT NULL,
  motivo text NOT NULL DEFAULT 'outro',
  descricao text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT agenda_bloqueios_periodo CHECK (fim > inicio)
);

CREATE INDEX agenda_bloqueios_org_periodo_idx ON public.agenda_bloqueios (organization_id, inicio, fim);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.agenda_bloqueios TO authenticated;
GRANT ALL ON public.agenda_bloqueios TO service_role;

ALTER TABLE public.agenda_bloqueios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "agenda_bloqueios leitura" ON public.agenda_bloqueios FOR SELECT TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_tem_recurso('agenda', organization_id));
CREATE POLICY "agenda_bloqueios escrita" ON public.agenda_bloqueios FOR INSERT TO authenticated
  WITH CHECK (public.can_access_org(organization_id) AND public.org_tem_recurso('agenda', organization_id));
CREATE POLICY "agenda_bloqueios atualizacao" ON public.agenda_bloqueios FOR UPDATE TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_tem_recurso('agenda', organization_id))
  WITH CHECK (public.can_access_org(organization_id));
CREATE POLICY "agenda_bloqueios remocao" ON public.agenda_bloqueios FOR DELETE TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_tem_recurso('agenda', organization_id));

CREATE TRIGGER agenda_bloqueios_set_org BEFORE INSERT ON public.agenda_bloqueios
  FOR EACH ROW EXECUTE FUNCTION public.set_org_id();

CREATE TRIGGER agenda_bloqueios_validar BEFORE INSERT OR UPDATE ON public.agenda_bloqueios
  FOR EACH ROW EXECUTE FUNCTION public.validar_vinculos_agendamento();

CREATE OR REPLACE FUNCTION public.agendamentos_no_periodo(_inicio timestamptz, _fim timestamptz, _responsavel uuid DEFAULT NULL)
RETURNS integer
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT count(*)::int
  FROM public.agendamentos a
  WHERE a.organization_id = public.current_org_id()
    AND a.status IN ('agendado','confirmado','em_atendimento')
    AND a.inicio < _fim AND a.fim > _inicio
    AND (_responsavel IS NULL OR a.responsavel_id = _responsavel);
$$;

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
BEGIN
  _org := public.current_org_id();
  IF _org IS NULL THEN RAISE EXCEPTION 'Usuario sem empresa ativa'; END IF;
  IF NOT public.org_tem_recurso('agenda', _org) THEN
    RAISE EXCEPTION 'A Agenda nao esta disponivel no plano atual';
  END IF;
  IF _fim <= _inicio THEN RAISE EXCEPTION 'O horario final precisa ser maior que o inicial'; END IF;

  IF _id IS NOT NULL THEN
    PERFORM 1 FROM public.agendamentos WHERE id = _id AND organization_id = _org;
    IF NOT FOUND THEN RAISE EXCEPTION 'Agendamento nao encontrado'; END IF;
  END IF;

  _ocupa := COALESCE(_status, 'agendado') IN ('agendado','confirmado','em_atendimento');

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
      _titulo, _inicio, _fim, COALESCE(_status,'agendado'), _observacao, auth.uid()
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
      status = COALESCE(_status,'agendado'),
      observacao = _observacao
    WHERE id = _id AND organization_id = _org
    RETURNING id INTO _res;
  END IF;

  RETURN _res;
END $$;