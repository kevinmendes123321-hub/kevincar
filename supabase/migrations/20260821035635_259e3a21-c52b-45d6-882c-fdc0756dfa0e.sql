CREATE OR REPLACE FUNCTION public.set_lancamento_numero()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF NEW.numero IS NULL THEN
    PERFORM pg_advisory_xact_lock(hashtextextended('lancamento_numero' || NEW.organization_id::text, 0));
    SELECT COALESCE(MAX(numero), 0) + 1 INTO NEW.numero
    FROM public.lancamentos
    WHERE organization_id = NEW.organization_id;
  END IF;
  RETURN NEW;
END;
$function$;