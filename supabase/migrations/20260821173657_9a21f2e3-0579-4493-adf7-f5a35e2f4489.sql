REVOKE EXECUTE ON FUNCTION public.agendar_horario(timestamptz, timestamptz, uuid, uuid, uuid, uuid, uuid, text, text, text) FROM anon, public;
REVOKE EXECUTE ON FUNCTION public.agendamentos_no_periodo(timestamptz, timestamptz, uuid) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.agendar_horario(timestamptz, timestamptz, uuid, uuid, uuid, uuid, uuid, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.agendamentos_no_periodo(timestamptz, timestamptz, uuid) TO authenticated;