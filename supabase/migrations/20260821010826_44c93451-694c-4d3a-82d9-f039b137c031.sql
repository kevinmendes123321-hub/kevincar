ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS cpf text,
  ADD COLUMN IF NOT EXISTS documento_tipo text;

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS cpf_digitos text
  GENERATED ALWAYS AS (NULLIF(regexp_replace(COALESCE(cpf, ''), '[^0-9]', '', 'g'), '')) STORED;

CREATE UNIQUE INDEX IF NOT EXISTS organizations_cpf_digitos_key
  ON public.organizations (cpf_digitos) WHERE cpf_digitos IS NOT NULL;

ALTER TABLE public.organizations
  DROP CONSTRAINT IF EXISTS organizations_documento_tipo_check;
ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_documento_tipo_check
  CHECK (documento_tipo IS NULL OR documento_tipo IN ('cpf', 'cnpj'));

CREATE OR REPLACE FUNCTION public.email_ja_cadastrado(_email text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM auth.users WHERE lower(email) = lower(trim(_email))
  );
$$;

REVOKE ALL ON FUNCTION public.email_ja_cadastrado(text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.email_ja_cadastrado(text) TO service_role;

CREATE TABLE IF NOT EXISTS public.verificacao_rate_limit (
  chave text NOT NULL,
  janela timestamptz NOT NULL,
  tentativas integer NOT NULL DEFAULT 0,
  PRIMARY KEY (chave, janela)
);

CREATE INDEX IF NOT EXISTS verificacao_rate_limit_janela_idx
  ON public.verificacao_rate_limit (janela);

ALTER TABLE public.verificacao_rate_limit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.verificacao_rate_limit FROM anon, authenticated;
GRANT ALL ON public.verificacao_rate_limit TO service_role;