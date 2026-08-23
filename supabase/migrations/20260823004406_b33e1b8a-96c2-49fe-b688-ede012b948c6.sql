ALTER VIEW public.os_operacional SET (security_invoker = true);
ALTER VIEW public.os_itens_operacional SET (security_invoker = true);
ALTER VIEW public.produtos_operacional SET (security_invoker = true);

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', r.sig);
  END LOOP;
END $$;

DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.proname IN (
        'can_access_org','current_org_id','current_org_role','default_org_id',
        'has_permission','is_super_admin','org_ativa','org_tem_recurso','plano_efetivo',
        'limite_usuarios','ocupacao_acessos','agendamentos_no_periodo','agendar_horario',
        'criar_convite_com_limite','criar_os_do_agendamento','definir_acesso_membro',
        'movimentar_estoque','reconciliar_estoque_os','sincronizar_vencimento_assinatura'
      )
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', r.sig);
  END LOOP;
END $$;
