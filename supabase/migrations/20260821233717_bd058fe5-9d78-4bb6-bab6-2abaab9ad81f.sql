-- Carência de 3 dias após vencimento do pagamento.
CREATE OR REPLACE FUNCTION public.plano_efetivo(_org uuid)
 RETURNS plan_tier
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select case
    when s.status = 'teste' and (s.teste_fim is null or s.teste_fim >= current_date) then 'premium'::plan_tier
    when s.status = 'ativa'
     and s.status_pagamento = 'vencido'
     and s.data_vencimento is not null
     and s.data_vencimento + 3 < current_date then null::plan_tier
    when s.status = 'ativa' then s.plano
    else null::plan_tier
  end
  from public.subscriptions s
  where s.organization_id = _org
  limit 1;
$function$;

-- Persiste a mudança para 'vencida' quando a carência estoura. Idempotente.
CREATE OR REPLACE FUNCTION public.sincronizar_vencimento_assinatura(_org uuid DEFAULT public.current_org_id())
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE s record;
BEGIN
  IF _org IS NULL THEN RETURN; END IF;

  SELECT * INTO s FROM public.subscriptions
   WHERE organization_id = _org FOR UPDATE;
  IF s IS NULL THEN RETURN; END IF;

  IF s.status = 'ativa'
     AND s.status_pagamento = 'vencido'
     AND s.data_vencimento IS NOT NULL
     AND s.data_vencimento + 3 < current_date THEN
    UPDATE public.subscriptions
       SET status = 'vencida'
     WHERE id = s.id;

    INSERT INTO public.subscription_history (
      organization_id, acao, plano_anterior, plano_novo,
      status_anterior, status_novo, detalhes
    ) VALUES (
      _org, 'vencimento_automatico', s.plano, s.plano,
      'ativa'::subscription_status, 'vencida'::subscription_status,
      'Pagamento vencido há mais de 3 dias (carência encerrada).'
    );
  END IF;
END $function$;

GRANT EXECUTE ON FUNCTION public.sincronizar_vencimento_assinatura(uuid) TO authenticated, service_role;