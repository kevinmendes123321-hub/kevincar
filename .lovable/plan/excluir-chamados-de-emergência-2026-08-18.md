# Excluir chamados de emergência

Adicionar a opção de apagar um chamado para ele sumir da lista de Emergências.

## O que muda

- Cada card no painel **Emergências** ganha um botão discreto de lixeira ("Excluir").
- Ao tocar, aparece uma confirmação ("Excluir este chamado? Essa ação não pode ser desfeita.").
- Confirmando, o chamado é removido de vez do banco e some da lista; a contagem do botão 🚨 Emergências é atualizada na hora.
- Se o chamado estava disparando o alarme, o alarme para junto.

## Detalhes técnicos

- Nova server function `excluirChamado` em `src/lib/emergencia.functions.ts`, protegida por `.middleware([requireSupabaseAuth])`, recebendo `{ id }` e fazendo `delete` em `chamados_emergencia` (as fotos/comprovantes no storage do chamado também são removidos).
- Em `src/routes/emergencias.tsx`: botão com ícone `Trash2` no cabeçalho de cada card, usando o `AlertDialog` do shadcn para confirmar, seguido de `invalidateQueries(["chamados-emergencia"])` e toast de sucesso/erro.
- Nada muda na área pública nem nas demais telas.
