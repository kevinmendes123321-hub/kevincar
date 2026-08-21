# Dashboard mais limpo no celular

Objetivo: reduzir a poluição do topo do Dashboard no celular, sem mudar nada no desktop e sem alterar funcionalidades.

## Como vai ficar (celular)

```text
Dashboard
[⊕] [🔔]                                    [ ⋯ ]
```

- Apenas dois botões pequenos, só com ícone: **Nova ordem** (+) e **Avisar prontos** (sino).
- **Período** e **Editar layout** passam para um menu de três pontinhos (⋯) ao lado.
- A linha "Período: 01/08/2026 a 21/08/2026" some do topo; a data aparece só dentro do seletor de período (e o item do menu mostra o período ativo).
- Quando um filtro estiver ativo, "Limpar período" aparece dentro do mesmo menu (o "X" solto sai do topo).
- No modo de edição de layout, "Salvar layout" e "Padrão" continuam acessíveis pelo mesmo menu.

## Desktop

Sem mudanças: continua com Período (com as datas), Editar layout, Avisar prontos e Nova ordem com texto completo.

## Detalhes técnicos

- Alterar apenas `src/routes/index.tsx` (bloco `actions` do `PageHeader`).
- Envolver as ações num container responsivo: versão mobile (`sm:hidden`) com dois `Button size="icon"` + `DropdownMenu`; versão desktop (`hidden sm:flex`) mantendo o markup atual.
- Botões de ícone recebem `aria-label` ("Nova ordem", "Avisar prontos") para acessibilidade.
- O `Popover` do calendário passa a ser aberto pelo item do menu no mobile, reutilizando o mesmo estado (`calendarOpen`) e o mesmo conteúdo — sem duplicar lógica de datas.
- `subtitle` do `PageHeader` com o período fica oculto no mobile (mantido no desktop).
