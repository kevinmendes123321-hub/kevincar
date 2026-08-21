# Bloco 11 — Página de vendas do Gestor Pro (implementação)

Decisões aprovadas incorporadas. Nada de banco: **nenhuma migration**, nenhum ajuste em RLS, Auth, planos, gates ou limites.

## Rota e acesso

- Nova rota pública `/inicio` com a página de vendas completa.
- `/` continua sendo o Dashboard para quem tem sessão; **visitante sem sessão em `/` vê a página de vendas** em vez da tela de login (com botão "Entrar" levando ao login).
- Dashboard permanece em `/`; PWA (`start_url`), links internos e pós-cadastro ficam intactos.
- Novas rotas públicas: `/inicio`, `/termos`, `/privacidade`.

## Conteúdo da página

Header (logo, Recursos, Planos, Como funciona, Dúvidas, Entrar, Testar grátis; menu compacto no mobile) → Hero ("Gestão simples. Negócio organizado.", CTAs "Testar grátis por 3 dias" → `/criar-conta` e "Ver planos") → Demonstração do produto → Benefícios → Recursos → Como funciona (3 passos) → Segmentos → Planos → Teste grátis → FAQ → CTA final → Footer.

Recursos anunciados (somente o que existe): dashboard com indicadores, clientes, veículos/itens, ordens de serviço, orçamento e aprovação pelo cliente, impressão/documento da OS, mensagens de WhatsApp, catálogo de serviços, financeiro com despesas/ticket médio/clientes devendo/metas, relatórios, equipe e responsável pela OS, estoque com baixa automática, fotos na OS, portal do cliente por link, leitura de placa por foto, histórico, app instalável e modo escuro.

Não aparece na página: Agenda, IA técnica, Emergência, recursos futuros, prova social inventada.

## Planos

| | Básico | Profissional | Premium |
|---|---|---|---|
| Preço | R$ 39,90/mês | R$ 69,90/mês | R$ 99,90/mês |
| Usuários | 2 | 5 | 10 |
| Destaque | — | selo "Recomendado" | — |

Conteúdo dos planos derivado da matriz real de `src/lib/planos.ts` (nada de matriz paralela de marketing). Teste grátis: 3 dias com Premium completo, sem cartão.

## Demonstração do produto

Seção construída com os componentes reais do design system (cards de indicadores, OS, financeiro, estoque) preenchidos com **dados fictícios**, em molduras desktop e celular. Nenhum dado de cliente real e nenhuma captura de ambiente de produção. Se depois você quiser capturas de tela reais, elas serão feitas em uma organização de demonstração dedicada.

## Termos e Privacidade

Páginas públicas `/termos` e `/privacidade` criadas antes de linkar no rodapé, com texto alinhado ao funcionamento real (dados por organização, teste de 3 dias, downgrade não apaga dados, contato de suporte).

## Suporte

WhatsApp da plataforma centralizado em `marca.ts` e reutilizado no rodapé, na tela de bloqueio e no upsell.

## SEO e performance

- `SITE_URL` passa a vir de `marca.ts`; referências ao domínio antigo Kevin Car removidas.
- `/inicio` (e `/` para visitante) com title, description, Open Graph, canonical e JSON-LD `SoftwareApplication`; rotas internas seguem sem virar páginas de marketing.
- `public/robots.txt` com Sitemap e `public/sitemap.xml` com as rotas públicas.
- Sem bibliotecas novas: animações só por CSS/Tailwind, imagens leves com `loading="lazy"`, nenhum vídeo.

## Responsividade e acessibilidade

Mobile-first, validado em 360px, 390px, tablet e desktop, sem overflow horizontal. Headings em ordem, H1 único, alt nas imagens, `aria-label` nos ícones, foco visível e CTAs com área de toque confortável.

## Arquivos

Criar: `src/routes/inicio.tsx`, `src/routes/termos.tsx`, `src/routes/privacidade.tsx`, `src/components/marketing/pagina-vendas.tsx`, `src/components/marketing/demonstracao.tsx`, `src/lib/vendas.ts`, `public/sitemap.xml`.

Alterar: `src/lib/marca.ts` (site, WhatsApp de suporte), `src/lib/seo.ts` (usar `MARCA.site`), `src/routes/__root.tsx` (rotas públicas + landing para visitante em `/`), `src/components/auth-gate.tsx` (exibir a landing quando não há sessão em `/`, link de suporte centralizado), `src/components/recurso-gate.tsx` (link de suporte sem menção antiga), `public/robots.txt`.

## Pendência conhecida

`src/lib/marca.ts` passa a ser o único lugar com `whatsappSuporte` e `siteUrl`, ambos com valores temporários seguros. Página de vendas, SEO, rodapé, botões de suporte e links usam esses valores; trocar o número oficial ou o domínio definitivo exige editar apenas esse arquivo. Nenhuma referência ao domínio antigo Kevin Car permanece no projeto.

