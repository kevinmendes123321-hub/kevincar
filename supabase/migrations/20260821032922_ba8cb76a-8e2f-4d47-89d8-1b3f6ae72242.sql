CREATE TABLE public.funcionarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations(id) ON DELETE CASCADE,
  nome text NOT NULL,
  funcao text,
  telefone text,
  email text,
  ativo boolean NOT NULL DEFAULT true,
  user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.funcionarios TO authenticated;
GRANT ALL ON public.funcionarios TO service_role;

ALTER TABLE public.funcionarios ENABLE ROW LEVEL SECURITY;

CREATE POLICY "funcionarios da propria oficina"
ON public.funcionarios FOR ALL TO authenticated
USING (public.can_access_org(organization_id))
WITH CHECK (public.can_access_org(organization_id));

CREATE UNIQUE INDEX funcionarios_org_user_unico
  ON public.funcionarios (organization_id, user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX funcionarios_org_ativo ON public.funcionarios (organization_id, ativo);

CREATE TRIGGER funcionarios_set_org BEFORE INSERT ON public.funcionarios
  FOR EACH ROW EXECUTE FUNCTION public.set_org_id();

CREATE TRIGGER funcionarios_updated_at BEFORE UPDATE ON public.funcionarios
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.validar_funcionario_usuario()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE org_membro uuid;
BEGIN
  IF NEW.user_id IS NOT NULL THEN
    SELECT organization_id INTO org_membro
      FROM public.organization_members WHERE user_id = NEW.user_id;
    IF org_membro IS NULL THEN
      RAISE EXCEPTION 'Usuario informado nao e membro de nenhuma oficina';
    END IF;
    IF org_membro <> NEW.organization_id THEN
      RAISE EXCEPTION 'Usuario pertence a outra oficina';
    END IF;
  END IF;
  RETURN NEW;
END $$;

CREATE TRIGGER funcionarios_validar_usuario
  BEFORE INSERT OR UPDATE ON public.funcionarios
  FOR EACH ROW EXECUTE FUNCTION public.validar_funcionario_usuario();

ALTER TABLE public.lancamentos
  ADD COLUMN responsavel_id uuid REFERENCES public.funcionarios(id) ON DELETE SET NULL;

CREATE INDEX lancamentos_responsavel ON public.lancamentos (responsavel_id);

CREATE OR REPLACE FUNCTION public.validar_vinculos_lancamento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE org_cliente uuid; org_veiculo uuid; dono_veiculo uuid; org_resp uuid;
BEGIN
  IF NEW.cliente_id IS NOT NULL THEN
    SELECT organization_id INTO org_cliente FROM public.clientes WHERE id = NEW.cliente_id;
    IF org_cliente IS NULL OR org_cliente <> NEW.organization_id THEN
      RAISE EXCEPTION 'Cliente pertence a outra oficina';
    END IF;
  END IF;

  IF NEW.veiculo_id IS NOT NULL THEN
    SELECT organization_id, cliente_id INTO org_veiculo, dono_veiculo
      FROM public.veiculos WHERE id = NEW.veiculo_id;
    IF org_veiculo IS NULL OR org_veiculo <> NEW.organization_id THEN
      RAISE EXCEPTION 'Item pertence a outra oficina';
    END IF;
    IF dono_veiculo IS NOT NULL AND NEW.cliente_id IS NOT NULL AND dono_veiculo <> NEW.cliente_id THEN
      RAISE EXCEPTION 'Este item pertence a outro cliente';
    END IF;
  END IF;

  IF NEW.responsavel_id IS NOT NULL THEN
    SELECT organization_id INTO org_resp FROM public.funcionarios WHERE id = NEW.responsavel_id;
    IF org_resp IS NULL OR org_resp <> NEW.organization_id THEN
      RAISE EXCEPTION 'Funcionario pertence a outra oficina';
    END IF;
  END IF;

  RETURN NEW;
END $$;