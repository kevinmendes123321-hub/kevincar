# Correção de ordem de dependências no pacote de migração

Confirmei o problema que você apontou, lendo os arquivos:

- `01-schema.sql` usa `COALESCE(current_org_id(), default_org_id())` como DEFAULT de `organization_id` em **11 tabelas**.
- Essas duas funções só nascem em `02-funcoes-triggers.sql` (linhas 282 e 302).
- Num Supabase novo e vazio, `01-schema.sql` falha na primeira dessas tabelas com `function current_org_id() does not exist`.

Varri o `01-schema.sql` inteiro atrás de outras dependências: as únicas funções externas são essas duas. O resto é nativo (`now()`, `gen_random_uuid()`, `regexp_replace`, `lower`, `btrim`, `date_trunc`). Nenhum CHECK ou coluna gerada chama função do projeto.

Também não dá para simplesmente rodar o `02` antes do `01`: as funções reais leem `organization_members` e `organizations`, são `LANGUAGE sql` (corpo validado na criação) e o `02` ainda cria 3 views e 38 triggers que exigem as tabelas existindo.

## Correção

**1. Bloco de bootstrap no topo do `01-schema.sql`** (depois das extensões e enums, antes das tabelas): criar `public.current_org_id()` e `public.default_org_id()` em `LANGUAGE plpgsql`, com o mesmo nome, assinatura e tipo de retorno. Em plpgsql o corpo não é validado na criação, então as funções são aceitas mesmo sem as tabelas existirem — e já servem como DEFAULT válido.

**2. `02-funcoes-triggers.sql` continua igual na prática**: ele já usa `CREATE OR REPLACE FUNCTION` e vai substituir os dois stubs pelas versões canônicas em `LANGUAGE sql`, idênticas às do banco atual. Vou apenas acrescentar um comentário no cabeçalho explicando essa substituição, para não parecer duplicação acidental.

**3. `00-INSTRUCOES.md`**: nota explicando o bootstrap e reafirmando a ordem (que não muda de numeração).

## Validação de ponta a ponta em banco vazio

Vou subir um PostgreSQL efêmero local (em `/tmp`, descartado no fim), criar os papéis `anon`, `authenticated`, `service_role` e um `auth.uid()` de mentira — o que o Supabase já tem pronto — e rodar na ordem:

```text
01-schema.sql  →  02-funcoes-triggers.sql  →  03-grants-rls.sql
07-desativar-triggers.sql  →  09-reativar-triggers.sql  →  10-validar.sql (sintaxe)
```

Tudo com `ON_ERROR_STOP=1`. Se qualquer outro erro de ordem aparecer (policy citando função, view citando tabela, trigger citando função), corrijo no mesmo passo e rodo de novo até passar limpo. No fim confiro que `current_org_id()` ficou em `LANGUAGE sql` (versão final, não o stub).

O `08-importar.sql` não entra nessa validação porque depende dos usuários criados no passo 7; valido só a sintaxe dos `\copy` e a ordem das tabelas.

## Garantias

- Nada é executado no banco atual do Lovable Cloud — só leitura, já feita.
- Nada é executado no Supabase novo.
- O teste roda num Postgres local descartável.

## Entrega

- Arquivos alterados, com o motivo de cada alteração.
- A ordem exata de execução reconfirmada, agora comprovada num banco vazio de verdade.
