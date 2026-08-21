# Tema escuro "Verde Confiança"

Ajustar apenas as cores do tema escuro para o visual da referência: fundo quase preto com leve tom verde, cards verde-escuros com borda verde discreta, ícones em círculo verde translúcido e verde principal mais vivo. Nada de layout, textos, dados ou regras.

## O que muda

Somente o bloco `.dark` em `src/styles.css`:

| Token | Hoje | Novo (referência) |
| --- | --- | --- |
| `--background` | cinza-azulado escuro | quase preto esverdeado `#050B08` |
| `--card` | cinza-azulado | verde-escuro `#0C1A12` |
| `--popover` | igual ao card | igual ao card |
| `--border` / `--input` | branco 22% (cinza) | verde translúcido |
| `--muted` / `--secondary` / `--accent` | tons azulados | tons verdes escuros |
| `--muted-foreground` | cinza azulado | cinza levemente esverdeado |
| `--primary` | verde atual | verde mais vivo `#22C55E` (botão “+” e destaques) |
| `--sidebar` | cinza-azulado | mesmo verde-escuro dos cards |
| `--warning` | laranja | mantido (card “Pendente” continua âmbar) |
| `--destructive` | vermelho | mantido |

Tema claro permanece exatamente como está.

## Como fica

- Fundo do app praticamente preto, com os cards se destacando em verde-escuro.
- Chips de ícone (`bg-primary/15`) ficam com o brilho verde da referência automaticamente, sem tocar nos componentes.
- Card de pendência segue em âmbar, criando o mesmo contraste da imagem.

## Verificação

Playwright em 392px e desktop, tema escuro e claro: dashboard, um modal de formulário e a página de vendas — conferindo contraste de texto, campos e botões.
