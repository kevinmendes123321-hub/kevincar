ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS cnpj_digitos text
  GENERATED ALWAYS AS (nullif(regexp_replace(coalesce(cnpj, ''), '[^0-9]', '', 'g'), '')) STORED;

CREATE UNIQUE INDEX IF NOT EXISTS organizations_cnpj_digitos_key
  ON public.organizations (cnpj_digitos)
  WHERE cnpj_digitos IS NOT NULL;

ALTER TYPE public.org_member_role ADD VALUE IF NOT EXISTS 'gerente';
ALTER TYPE public.org_member_role ADD VALUE IF NOT EXISTS 'mecanico';
ALTER TYPE public.org_member_role ADD VALUE IF NOT EXISTS 'recepcao';
ALTER TYPE public.org_member_role ADD VALUE IF NOT EXISTS 'financeiro';