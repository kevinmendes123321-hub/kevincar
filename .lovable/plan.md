# Correção de 06-criar-usuarios.ts

## Contexto
Script do pacote de migração para criação dos 12 usuários no Supabase novo. O ambiente do usuário é Windows + Node + tsx em CommonJS, onde top-level await falha.

## Alterações

1. **Remover top-level await**
   - Envolver toda a lógica assíncrona em `async function main()`.
   - Finalizar com `main().catch((err) => { console.error(err); process.exit(1); });`.

2. **Manter CAMINHO A**
   - Preservar UUIDs antigos (`id: u.user_id_antigo`).
   - No final, validar que todos os `user_id_novo` são iguais aos `user_id_antigo`.

3. **Pré-validação no Auth do projeto novo**
   - Antes de criar qualquer usuário, consultar `admin.auth.admin.listUsers()` filtrando por e-mail (ou iterar) para detectar se algum dos 12 e-mails já existe.
   - Também verificar se algum dos 12 UUIDs já existe via `admin.auth.admin.getUserById()`.
   - Se houver conflito, abortar sem criar nada.

4. **Proteção contra execução parcial**
   - Registrar IDs criados nesta execução em array `criadosNestaExecucao`.
   - Se ocorrer erro após alguma criação, iterar `criadosNestaExecucao` e chamar `admin.auth.admin.deleteUser(id)` antes de abortar.
   - Garantir que apenas usuários criados por este processo sejam removidos.

5. **Manter validações existentes**
   - 12 usuários no CSV.
   - Coluna `email_confirmado_por_voce = sim` em todas as linhas.
   - Sem e-mails duplicados.
   - Sem e-mails inválidos.
   - URL do Lovable Cloud atual bloqueada.

6. **Manter criação sem senha**
   - `email_confirm: true`.
   - `user_metadata: { organizacao: u.organizacao }`.
   - Nenhuma senha definida.

7. **Saídas**
   - `05-usuarios-resultado.csv` com `user_id_novo` preenchido.
   - Como o CAMINHO A é garantido, não gerar `mapa-usuarios.sql`.
   - Mensagem final confirmando que os 12 UUIDs foram preservados.

## Arquivos alterados
- `/mnt/documents/migracao/06-criar-usuarios.ts`

## Não executar
Nenhuma execução no Lovable Cloud atual ou no Supabase novo. Apenas entregar o arquivo corrigido.