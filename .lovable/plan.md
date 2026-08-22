# Plano de Mitigação — Risco de Perda de Dados de Clientes

## Riscos identificados no estado atual

1. **Exclusão física permitida no frontend**
   - `src/routes/clientes.tsx` permite `delete().eq("id", ...)` quando o cliente não tem itens/OS.
   - A ação é irreversível; não há lixeira nem log de quem excluiu.

2. **Cascata ao excluir organização**
   - `public.clientes.organization_id` tem `REFERENCES public.organizations(id) ON DELETE CASCADE`.
   - Se alguém com acesso administrativo excluir uma organização (ex.: painel de assinantes), todos os clientes, veículos, OS e histórico financeiro daquela oficina somem junto.

3. **Perda de vínculo histórico**
   - `public.veiculos.cliente_id` e `public.lancamentos.cliente_id` usam `ON DELETE SET NULL`.
   - Excluir um cliente preserva OS/veículos, mas desconecta o nome do cliente do histórico.

4. **Ausência de backup documentado**
   - Não há rotina de exportação/backup no código nem instruções de PITR acessíveis ao time.

## O que será feito

1. **Remover exclusão física de clientes da interface**
   - Substituir o botão "Excluir" por "Inativar" em `src/routes/clientes.tsx`.
   - Manter o histórico vinculado; cliente inativo não aparece nas listas padrão.

2. **Proteger contra exclusão em cascata de organização**
   - Alterar `public.clientes.organization_id` (e demais tabelas críticas) para `ON DELETE RESTRICT` ou `ON DELETE NO ACTION`.
   - Impedir que uma organização seja excluída enquanto tiver clientes, veículos, OS ou movimentações.

3. **Auditoria de exclusões**
   - Criar tabela `public.auditoria_exclusoes` com: tabela, registro_id, usuario_id, organization_id, motivo, created_at.
   - Registrar toda exclusão física obrigatória (ex.: LGPD) via trigger ou server function.

4. **Exportação / backup manual**
   - Adicionar botão "Exportar clientes" em `src/routes/clientes.tsx` gerando CSV com nome, telefone, email, cidade e status.
   - Documentar no plano que o Lovable Cloud mantém backups automáticos, mas o exporte manual dá controle imediato ao usuário.

5. **Revisão de permissões**
   - Confirmar que apenas `authenticated` com acesso à organização pode alterar clientes (RLS já restringe por `can_access_org`).
   - Garantir que a função de exclusão de organização só possa ser executada por super_admin com confirmação explícita.

## Resultado esperado

- Nenhum cliente pode ser apagado acidentalmente por um clique na lista.
- Organizações não podem ser removidas enquanto tiverem dados dependentes.
- Histórico de cliente permanece vinculado e rastreável.
- O usuário tem uma cópia local dos dados importantes a qualquer momento.
