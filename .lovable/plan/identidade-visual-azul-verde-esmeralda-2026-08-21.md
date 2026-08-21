# Identidade visual: azul → verde esmeralda

A auditoria mostrou que praticamente todo o sistema já usa tokens de tema (`primary`, `ring`, `sidebar-primary`, `chart-*`, gradiente). Então a troca é quase toda centralizada em um arquivo, mais alguns pontos isolados.

## Nova paleta (marca)

| Uso | Antes | Depois |
| --- | --- | --- |
| Primário | `#2563EB` | `#16A34A` (verde esmeralda) |
| Primário hover | `#1D4ED8` | `#15803D` |
| Info / destaque secundário | `#38BDF8` | `#34D399` |
| Sucesso | `#16A34A` | `#22C55E` (ajustado para não se confundir com o primário) |
| Erro | `#DC2626` | inalterado |
| Alerta | `#D97706` | inalterado |
| Navy, cinzas, fundos, branco | — | inalterados |

No tema escuro o primário usa uma versão levemente mais clara para manter contraste sobre fundo escuro (padrão já adotado no `ring`).

## O que muda

1. **`src/styles.css`** — valores oklch de `--primary`, `--primary-dark`, `--ring`, `--info`, `--success`, `--gradient-primary`, `--chart-1/3/4`, `--sidebar-primary`, `--sidebar-ring`, nos blocos `:root` e `.dark`. Isso já cobre dashboard, sidebar, botões, CTAs, login/criar conta/recuperar senha, agenda, ordens, clientes/veículos, serviços, estoque, equipe, relatórios, configurações, assinantes, páginas públicas `/acompanhar` e `/confirmar`, foco, seleção e links.
2. **`src/lib/assinaturas.server.ts`** — badge de teste usa `sky-*` fora do token; passa a usar `info`.
3. **`public/manifest.webmanifest`** — `theme_color` de `#2563EB` para o verde.
4. **Logo e ícones** — usar a logo verde enviada: novos pointers de asset (completa, versão para fundo claro/escuro e símbolo) substituindo os `gestorpro-*.asset.json` atuais, e regeneração de `public/favicon.png`, `public/icon-192.png`, `public/icon-512.png` a partir do símbolo verde.
5. **Página de vendas** — nenhuma mudança de conteúdo, preços, planos ou layout; ela herda o verde pelos tokens. Só revisar contraste nas seções `bg-navy` e nos cards dos planos.

## Não muda

Textos, preços, planos, layout, responsividade, banco, permissões, segurança, regras de negócio e as correções de contraste já feitas nos formulários.

## Verificação

Playwright em 392px e desktop, temas claro e escuro: dashboard, login, `/inicio` (planos), ordens e um modal de formulário — conferindo contraste de texto, campos, botões e cards.
