# Correção do 05-usuarios.csv

## Problema
Nas 12 linhas, o valor `sim`/`nao` (que indica quem é super admin) ficou na coluna `super_admin` no formato errado e a coluna `email_confirmado_por_voce` ficou vazia, então o script `06-criar-usuarios.ts` aborta pedindo confirmação dos e-mails.

## Correção
Gerar `05-usuarios_v2.csv` com as mesmas 12 linhas e as mesmas 9 colunas:

- `super_admin`: `true` apenas para kevinmendes123321@gmail.com (era `sim`), `false` para os outros 11 (eram `nao`).
- `email_confirmado_por_voce`: `sim` nas 12 linhas.
- `user_id_novo`: continua vazio (preenchido pelo script).
- `user_id_antigo`, `email`, `organization_id`, `organizacao`, `role`, `ativo`: inalterados, byte a byte.

## Validação
Contagem automática confirmando: 1 cabeçalho + 12 linhas, exatamente 9 colunas por linha, 12 UUIDs distintos, 12 e-mails distintos, e comparação campo a campo com o CSV original nas 6 colunas que não mudam.

## Escopo
Nenhuma alteração no banco atual, no Supabase novo ou no código do app. Entrega apenas do CSV corrigido para download.
