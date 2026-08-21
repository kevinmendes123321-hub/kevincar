# Dashboard mobile mais compacto

Somente ajuste visual/responsivo. Nenhum cálculo, filtro, rota, notificação, lançamento ou regra muda — os mesmos dados e as mesmas funções continuam sendo usados; só a apresentação em telas pequenas é diferente. Desktop e tablet ficam exatamente como estão hoje.

## 1. Topo do Dashboard (celular)

Linha única e limpa:

```text
Dashboard                                   🔔(2)
```

- O botão de menu (hambúrguer) e o sino de Emergências já existem na barra superior do sistema; no celular ela fica mais enxuta: o link extra "Dashboard" e a logo em texto ficam ocultos, sobrando hambúrguer + logo símbolo à esquerda e, à direita, o acesso a Emergências em formato compacto (só o ícone de sirene com o contador vermelho já existente), tema, instalar app e sair.
- Emergências mantém rota, contagem e comportamento; só passa a ocupar o espaço de um ícone no celular.
- No Dashboard, o subtítulo longo do cabeçalho ("Período: …") some no celular, já que a data aparece logo abaixo.

## 2. Linha de período + Filtros

Abaixo do título, uma linha compacta com dois botões da mesma altura:

```text
📅 01/08 a 21/08/2026            ⚙ Filtros
```

- O botão de data abre o mesmo calendário/atalhos de hoje (Hoje, Ontem, 7 dias, 30 dias, Mês atual, Mês passado, Aplicar, Todo o período).
- "Filtros" é um menu que agrupa as ações secundárias que hoje ocupam botões grandes: Editar layout, Restaurar padrão (quando em edição) e Limpar filtro/Todo o período.
- No desktop, os botões continuam como estão hoje.

## 3. Cards financeiros em lista compacta

No celular os cards viram linhas horizontais baixas, um abaixo do outro:

```text
☀  Faturado hoje                        21/08/2026
   R$ 0,00
💲 Faturamento total                 01/08 a 21/08
   R$ 0,00
```

- Ícone colorido redondo à esquerda (mesmas cores/tons atuais), rótulo e valor à esquerda, informação secundária alinhada à direita e menor.
- Mesma lista de indicadores, mesma ordem salva pelo usuário, mesmos valores; nada é escondido.
- O modo "Editar layout" continua funcionando nesse formato (alça de arrastar e setas para cima/baixo).
- Textos com quebra segura: nada corta, nada estoura a largura.

## 4. Ações principais

Abaixo dos indicadores, uma faixa única com os dois botões lado a lado, mesma altura:

```text
⚡ Avisar prontos        +  Nova ordem
```

- "Avisar prontos" segue laranja (variant warning) e com a mesma ação; "Nova ordem" segue azul e apontando para /ordens.
- Em telas muito estreitas eles quebram um acima do outro, mantendo altura e largura confortáveis para toque, sem texto reduzido.


## 5. Resto da página

Gráfico, "Últimos serviços" e demais blocos continuam como estão, só com espaçamentos verticais um pouco menores no celular para reduzir vazio.

## Detalhes técnicos

- `src/routes/index.tsx`: cabeçalho do Dashboard dividido em duas versões pela classe (`hidden sm:flex` / `sm:hidden`) — sem JS de detecção de dispositivo, para não afetar a hidratação. Reaproveita o `Popover`/`Calendar` já existentes e adiciona um `DropdownMenu` (componente já disponível em `components/ui`) para o botão "Filtros".
- Os KPIs continuam vindo do mesmo `kpisOrdenados`; só ganham um layout alternativo (linha compacta) exibido apenas abaixo de `sm`, com o grid atual mantido em `sm:` para cima.
- `src/components/emergencias-button.tsx` e o header em `src/routes/__root.tsx`: apenas classes responsivas (texto "Emergências" e link "Dashboard" ocultos abaixo de `sm`). Nenhuma alteração de lógica, query ou rota.
