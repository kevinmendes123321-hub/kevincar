CREATE TABLE public.agendamentos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id),
  cliente_id uuid REFERENCES public.clientes(id),
  veiculo_id uuid REFERENCES public.veiculos(id),
  servico_id uuid REFERENCES public.servicos_catalogo(id),
  responsavel_id uuid REFERENCES public.funcionarios(id),
  titulo text,
  inicio timestamptz NOT NULL,
  fim timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'agendado',
  origem text NOT NULL DEFAULT 'interno',
  observacao text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT agendamentos_status_valido CHECK (status IN ('agendado','confirmado','em_atendimento','concluido','cancelado','nao_compareceu')),
  CONSTRAINT agendamentos_origem_valida CHECK (origem IN ('interno','cliente')),
  CONSTRAINT agendamentos_periodo_valido CHECK (fim > inicio)
);

CREATE INDEX agendamentos_org_inicio_idx ON public.agendamentos (organization_id, inicio);
CREATE INDEX agendamentos_cliente_idx ON public.agendamentos (cliente_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.agendamentos TO authenticated;
GRANT ALL ON public.agendamentos TO service_role;

ALTER TABLE public.agendamentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "agendamentos leitura" ON public.agendamentos FOR SELECT TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_tem_recurso('agenda', organization_id));
CREATE POLICY "agendamentos escrita" ON public.agendamentos FOR INSERT TO authenticated
  WITH CHECK (public.can_access_org(organization_id) AND public.org_tem_recurso('agenda', organization_id));
CREATE POLICY "agendamentos atualizacao" ON public.agendamentos FOR UPDATE TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_tem_recurso('agenda', organization_id))
  WITH CHECK (public.can_access_org(organization_id));
CREATE POLICY "agendamentos remocao" ON public.agendamentos FOR DELETE TO authenticated
  USING (public.can_access_org(organization_id) AND public.org_tem_recurso('agenda', organization_id));

CREATE TRIGGER agendamentos_set_org BEFORE INSERT ON public.agendamentos
  FOR EACH ROW EXECUTE FUNCTION public.set_org_id();
CREATE TRIGGER agendamentos_updated_at BEFORE UPDATE ON public.agendamentos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.validar_vinculos_agendamento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE org_cliente uuid; org_veiculo uuid; org_servico uuid; org_resp uuid;
BEGIN
  IF NEW.cliente_id IS NOT NULL THEN
    SELECT organization_id INTO org_cliente FROM public.clientes WHERE id = NEW.cliente_id;
    IF org_cliente IS NULL OR org_cliente <> NEW.organization_id THEN
      RAISE EXCEPTION 'Cliente pertence a outra empresa';
    END IF;
  END IF;
  IF NEW.veiculo_id IS NOT NULL THEN
    SELECT organization_id INTO org_veiculo FROM public.veiculos WHERE id = NEW.veiculo_id;
    IF org_veiculo IS NULL OR org_veiculo <> NEW.organization_id THEN
      RAISE EXCEPTION 'Item pertence a outra empresa';
    END IF;
  END IF;
  IF NEW.servico_id IS NOT NULL THEN
    SELECT organization_id INTO org_servico FROM public.servicos_catalogo WHERE id = NEW.servico_id;
    IF org_servico IS NULL OR org_servico <> NEW.organization_id THEN
      RAISE EXCEPTION 'Servico pertence a outra empresa';
    END IF;
  END IF;
  IF NEW.responsavel_id IS NOT NULL THEN
    SELECT organization_id INTO org_resp FROM public.funcionarios WHERE id = NEW.responsavel_id;
    IF org_resp IS NULL OR org_resp <> NEW.organization_id THEN
      RAISE EXCEPTION 'Responsavel pertence a outra empresa';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER agendamentos_validar_vinculos BEFORE INSERT OR UPDATE ON public.agendamentos
  FOR EACH ROW EXECUTE FUNCTION public.validar_vinculos_agendamento();