# Passo 08 — gerar e entregar a pasta `dados/` em ZIP

Os 29 CSVs já existem no pacote de migração, mas foram gerados como arquivos soltos e não chegaram até você como pasta. Vou reexportar todos a partir do banco atual (somente leitura) e entregar um ZIP único.

## O que será feito

1. Reexportar os 29 CSVs direto do banco atual, um por tabela, usando exatamente a mesma lista de colunas e a mesma ordem já escritas em cada `\copy` do `08-importar.sql` (inclusive omitindo as colunas geradas `cnpj_digitos` e `cpf_digitos`, que o banco recalcula sozinho).
2. Tabelas sem registros: gerar o CSV apenas com a linha de cabeçalho correta, para o `\copy` rodar sem erro.
3. Conferência automática: para cada arquivo, comparar o cabeçalho gerado com a lista de colunas do `08-importar.sql` e comparar a contagem de linhas com a contagem real da tabela no banco. Qualquer divergência é corrigida antes da entrega.
4. Compactar tudo em `migracao/dados.zip`, com a estrutura interna `dados/<tabela>.csv`, e disponibilizar para download.
5. Informar no final a quantidade de registros de cada um dos 29 CSVs.

## Garantias

- Nenhuma escrita, alteração ou exclusão no banco atual — apenas consultas de leitura.
- Nada é executado no Supabase novo.
- Nenhum dado inventado: o conteúdo vem integralmente das tabelas atuais.
- Não avanço para a importação; paro após a entrega do ZIP.

## Detalhes técnicos

- Exportação via `COPY (SELECT <colunas na ordem do 08>) TO STDOUT WITH CSV HEADER` no banco atual.
- Formato CSV padrão do Postgres (aspas duplas, escape por duplicação), compatível com `with (format csv, header true)` do `08-importar.sql`.
- `jsonb` (ex.: `veiculos.atributos`) e timestamps saem no formato textual nativo do Postgres, que o `\copy` reimporta sem conversão.
