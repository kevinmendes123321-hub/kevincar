ALTER TABLE public.lancamentos ADD COLUMN IF NOT EXISTS numero integer;
ALTER TABLE public.clientes ADD COLUMN IF NOT EXISTS ativo boolean NOT NULL DEFAULT true;

WITH numerados AS (
  SELECT id, row_number() OVER (PARTITION BY organization_id ORDER BY created_at, id) AS n
  FROM public.lancamentos
)
UPDATE public.lancamentos l
SET numero = numerados.n
FROM numerados
WHERE l.id = numerados.id AND l.numero IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS lancamentos_org_numero_uidx
  ON public.lancamentos (organization_id, numero);

CREATE OR REPLACE FUNCTION public.set_lancamento_numero()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.numero IS NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('lancamento_numero', 0), hashtextextended(NEW.organization_id::text, 0));
    SELECT COALESCE(MAX(numero), 0) + 1 INTO NEW.numero
    FROM public.lancamentos
    WHERE organization_id = NEW.organization_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS lancamentos_set_numero ON public.lancamentos;
CREATE TRIGGER lancamentos_set_numero
BEFORE INSERT ON public.lancamentos
FOR EACH ROW EXECUTE FUNCTION public.set_lancamento_numero();