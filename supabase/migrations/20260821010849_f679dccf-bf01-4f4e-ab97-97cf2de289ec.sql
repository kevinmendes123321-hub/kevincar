CREATE OR REPLACE FUNCTION public.consumir_tentativa(_chave text, _janela timestamptz, _limite integer)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _total integer;
BEGIN
  INSERT INTO public.verificacao_rate_limit (chave, janela, tentativas)
  VALUES (_chave, _janela, 1)
  ON CONFLICT (chave, janela)
  DO UPDATE SET tentativas = public.verificacao_rate_limit.tentativas + 1
  RETURNING tentativas INTO _total;

  DELETE FROM public.verificacao_rate_limit WHERE janela < now() - interval '2 hours';

  RETURN _total <= _limite;
END;
$$;

REVOKE ALL ON FUNCTION public.consumir_tentativa(text, timestamptz, integer) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consumir_tentativa(text, timestamptz, integer) TO service_role;