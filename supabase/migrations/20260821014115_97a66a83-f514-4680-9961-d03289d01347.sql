DO $$
DECLARE conflitos text;
BEGIN
  SELECT string_agg(format('org %s / placa %s (%s registros)', organization_id, p, c), '; ')
    INTO conflitos
  FROM (
    SELECT organization_id,
           upper(regexp_replace(placa, '[^A-Za-z0-9]', '', 'g')) AS p,
           count(*) AS c
    FROM public.veiculos
    WHERE placa IS NOT NULL AND btrim(placa) <> ''
    GROUP BY 1, 2
    HAVING count(*) > 1
  ) d;
  IF conflitos IS NOT NULL THEN
    RAISE EXCEPTION 'Placas duplicadas na mesma oficina, migration abortada: %', conflitos;
  END IF;
END $$;

ALTER TABLE public.veiculos ALTER COLUMN placa DROP NOT NULL;
UPDATE public.veiculos SET placa = NULL WHERE placa IS NOT NULL AND btrim(placa) = '';

ALTER TABLE public.veiculos
  ADD COLUMN IF NOT EXISTS tipo_item text NOT NULL DEFAULT 'carro',
  ADD COLUMN IF NOT EXISTS cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS nome_item text,
  ADD COLUMN IF NOT EXISTS identificador text,
  ADD COLUMN IF NOT EXISTS km numeric,
  ADD COLUMN IF NOT EXISTS atributos jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.veiculos
  ADD CONSTRAINT veiculos_tipo_item_check CHECK (tipo_item IN ('carro','moto','bicicleta','outro')),
  ADD CONSTRAINT veiculos_km_check CHECK (km IS NULL OR km >= 0);

ALTER TABLE public.veiculos DROP CONSTRAINT IF EXISTS veiculos_placa_key;
DROP INDEX IF EXISTS public.veiculos_placa_key;

CREATE UNIQUE INDEX veiculos_org_placa_uidx
  ON public.veiculos (organization_id, upper(regexp_replace(placa, '[^A-Za-z0-9]', '', 'g')))
  WHERE placa IS NOT NULL AND btrim(placa) <> '';

CREATE INDEX IF NOT EXISTS veiculos_cliente_idx ON public.veiculos (cliente_id);

ALTER TABLE public.lancamentos
  ADD COLUMN IF NOT EXISTS cliente_id uuid REFERENCES public.clientes(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS veiculo_id uuid REFERENCES public.veiculos(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS lancamentos_cliente_idx ON public.lancamentos (cliente_id);
CREATE INDEX IF NOT EXISTS lancamentos_veiculo_idx ON public.lancamentos (veiculo_id);

CREATE OR REPLACE FUNCTION public.validar_vinculos_veiculo()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE org_cliente uuid;
BEGIN
  IF NEW.cliente_id IS NOT NULL THEN
    SELECT organization_id INTO org_cliente FROM public.clientes WHERE id = NEW.cliente_id;
    IF org_cliente IS NULL OR org_cliente <> NEW.organization_id THEN
      RAISE EXCEPTION 'Cliente pertence a outra oficina';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS veiculos_validar_vinculos ON public.veiculos;
CREATE TRIGGER veiculos_validar_vinculos
  BEFORE INSERT OR UPDATE ON public.veiculos
  FOR EACH ROW EXECUTE FUNCTION public.validar_vinculos_veiculo();

CREATE OR REPLACE FUNCTION public.validar_vinculos_lancamento()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE org_cliente uuid; org_veiculo uuid; dono_veiculo uuid;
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

  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS lancamentos_validar_vinculos ON public.lancamentos;
CREATE TRIGGER lancamentos_validar_vinculos
  BEFORE INSERT OR UPDATE ON public.lancamentos
  FOR EACH ROW EXECUTE FUNCTION public.validar_vinculos_lancamento();