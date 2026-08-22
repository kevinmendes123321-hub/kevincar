ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS cep text,
  ADD COLUMN IF NOT EXISTS endereco text,
  ADD COLUMN IF NOT EXISTS endereco_numero text,
  ADD COLUMN IF NOT EXISTS endereco_complemento text,
  ADD COLUMN IF NOT EXISTS bairro text,
  ADD COLUMN IF NOT EXISTS cidade text,
  ADD COLUMN IF NOT EXISTS uf text;

ALTER TABLE public.organizations
  DROP CONSTRAINT IF EXISTS organizations_cep_formato;
ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_cep_formato
  CHECK (cep IS NULL OR cep ~ '^[0-9]{8}$');

ALTER TABLE public.organizations
  DROP CONSTRAINT IF EXISTS organizations_uf_formato;
ALTER TABLE public.organizations
  ADD CONSTRAINT organizations_uf_formato
  CHECK (uf IS NULL OR uf ~ '^[A-Z]{2}$');