# Duas correções na página pública de vendas

Somente a landing page. Nenhum texto, preço, plano, link, banco de dados, login ou tela interna muda.

## 1. Tema escuro fixo na landing

Hoje a página usa os tokens de cor do sistema, e o tema escuro depende da classe `dark` que o app aplica no `body` conforme a preferência do aparelho. Por isso ela aparece escura no seu desktop (aparelho em modo escuro) e clara no celular.

Correção mínima: o container raiz da página de vendas (`src/components/marketing/pagina-vendas.tsx`) passa a carregar a classe `dark` fixa, com `color-scheme: dark` no próprio elemento. Assim, todas as variáveis de cor (fundo, cards, bordas, textos, azul do Gestor Pro) resolvem sempre para os valores escuros, em qualquer aparelho, independentemente de `prefers-color-scheme`, do navegador ou do tema escolhido dentro do sistema após o login.

Para que o escuro cubra a tela inteira (inclusive rolagem além do conteúdo), a página aplica também o fundo escuro à área de rolagem enquanto está montada, sem tocar no tema das páginas internas.

Como a landing fica sempre escura, o botão de alternar tema não é usado nela — nenhuma outra tela é afetada.

## 2. Painel de demonstração no desktop

Em `src/components/marketing/demonstracao.tsx` e no bloco do hero:

- Dar mais largura ao painel no desktop: a divisão do hero passa de duas colunas iguais para uma proporção que favorece a demonstração (texto à esquerda um pouco mais estreito), mantendo a proporção agradável.
- Os três indicadores do topo (Recebido no mês, A receber, Ticket médio) ganham mais espaço: ajuste de padding e gap, `min-w-0` nos containers de grid/flex e valores em uma linha com `clamp()` para reduzir a fonte suavemente antes de qualquer quebra.
- Rótulo do indicador com truncamento controlado, sem estourar o card.
- Cards de Ordens de serviço revisados: nome/cliente/item com `min-w-0` + truncate, status e valor com `shrink-0`, para nada sair da caixa.
- Nada de overflow horizontal: a moldura continua com `overflow-hidden` e a página com `overflow-x-hidden`.
- No celular e tablet o painel continua fluido, dentro da largura da tela.

## Arquivos alterados

- `src/components/marketing/pagina-vendas.tsx` (classe de tema fixo no container raiz; proporção da grid do hero)
- `src/components/marketing/demonstracao.tsx` (espaçamento, tipografia responsiva e proteção contra estouro)
