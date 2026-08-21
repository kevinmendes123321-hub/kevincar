# Bloco 11 — Auditoria da Página de Vendas do Gestor Pro

Somente auditoria. Nada foi implementado, nenhuma migration criada, nenhum plano/gate alterado.

## 1. Melhor rota/arquitetura

Recomendação: **manter o dashboard em `/` e criar a landing pública em `/inicio`** (menor risco), com um redirecionamento suave: quando um visitante **sem sessão** abrir `/`, mostrar a landing em vez da tela de login.

Motivo: hoje `src/routes/__root.tsx` decide o que é público por prefixo de caminho (`/emergencia`, `/acompanhar`, `/criar-conta`, `/recuperar-senha`, `/nova-senha`); todo o resto passa por `AuthGate`. Mover o dashboard para `/dashboard` quebraria: `start_url: "/"` e `scope` do PWA, os vários `Link to="/"` (cabeçalho, sidebar, 404, tela de erro, botão “Voltar” do cadastro), o redirect pós-cadastro (`router.navigate({ to: "/" })`) e os atalhos já instalados no celular dos usuários atuais.

## 2. Impacto de transformar `/` em página pública

- Se `/` virar landing pura: usuários logados perdem o destino padrão; PWA abriria em página de marketing; seria preciso reescrever ~10 links e o pós-login.
- Na opção recomendada, o impacto é mínimo: `/` continua sendo o app para quem tem sessão; a landing aparece só para quem não está autenticado (ou em `/inicio` diretamente).

## 3. Cadastro e teste grátis hoje

Fluxo real, já pronto para receber tráfego de landing page:
1. `/criar-conta` (público, 2 etapas) coleta nome, e-mail, senha, empresa, CPF/CNPJ, telefone e segmento.
2. O server function cria usuário, **cria a organização**, vincula como `owner`, cria `subscriptions` com `status = "teste"`, `plano = "basico"`, `valor_mensal = 0` e `teste_fim = hoje + 3 dias`, e registra histórico.
3. Redireciona para `/` já logado. Faixa fixa no topo mostra “Teste Premium — N dias restantes”.
4. **Nenhum passo manual do administrador.** Nenhum cartão é pedido — “sem cartão de crédito” pode ser anunciado com segurança.
5. Ao vencer, `AuthGate` mostra tela de bloqueio com botão de suporte no WhatsApp (dados preservados).

Observação: durante o teste o plano efetivo é Premium (função `plano_efetivo`), embora a linha diga `basico` — o teste realmente libera Premium.

## 4. CTA “Testar grátis”

Sim: pode apontar direto para `/criar-conta`, sem nada novo no backend.

## 5. Recursos reais anunciáveis

Dashboard com KPIs e período, Clientes (CPF/CNPJ), Veículos/Itens, Ordens de serviço com numeração, status operacional, itens de serviço e peças com custo, Orçamento e aprovação/recusa, Impressão/documento da OS, Mensagens prontas de WhatsApp, Catálogo de serviços, Financeiro (recebido/a receber, despesas, ticket médio, resultado estimado, clientes devendo, metas, comparativos), Relatórios, Equipe com responsável pela OS e acessos por convite, Estoque com produtos, saldo mínimo, baixa automática e histórico, Fotos/anexos da OS, Portal público do cliente por link, Leitura de placa por foto, Atendimento de emergência por link, Histórico por cliente/item, PWA instalável e modo escuro.

## 6. Matriz real dos planos (Bloco 9)

- **Básico**: dashboard, clientes, itens, OS, orçamento, impressão, WhatsApp, catálogo, financeiro básico. Até **2 usuários**.
- **Profissional**: tudo do Básico + equipe, portal do cliente, fotos na OS, estoque, financeiro avançado, leitura de placa. Até **5 usuários**.
- **Premium**: tudo + relatórios avançados. Até **10 usuários**.
- Teste: 3 dias com Premium.

## 7. Preços

**Não existem preços oficiais configurados.** Todas as assinaturas atuais têm `valor_mensal = 0` (7 em teste, 1 ativa). É preciso definir os valores dos três planos antes de implementar a seção de planos — não serão inventados.

## 8. O que NÃO pode ser anunciado

- **Agenda** (rota existe como placeholder, sem tabela/lógica) e **IA técnica** — ambos aparecem na matriz de recursos, mas não estão implementados; não anunciar.
- Prova social: **não há depoimentos, avaliações nem métricas públicas** (8 organizações, 153 OS — números pequenos, quase todos de teste interno). Nada de estrelas, contagens ou economia de tempo.
- Nada de checkout/pagamento online: hoje a ativação é por contato no WhatsApp.

## 9. Termos de Uso e Política de Privacidade

**Não existem** — nenhum arquivo ou rota. Pendência: precisam ser criados (`/termos` e `/privacidade`) antes de publicar a landing com esses links no rodapé.

## 10. Seções recomendadas

Header público → Hero (CTA duplo) → Demonstração do produto → Benefícios → Recursos reais → Como funciona (3 passos, confere com o fluxo atual) → Segmentos → Planos + teste grátis → FAQ → CTA final → Footer. Prova social fica fora por ora; o lugar dela é ocupado pela demonstração.

## 11. Screenshots sem dados de clientes

Criar uma organização de demonstração dedicada com dados fictícios, logar nela e capturar as telas via Playwright em 1280px e 390px (dashboard, OS, financeiro, estoque). Nada de recorte de tela de cliente real; conferir cada imagem antes de publicar. Salvar em `src/assets/` como WebP.

## 12. Arquivos a criar

`src/routes/inicio.tsx` (landing), `src/routes/termos.tsx`, `src/routes/privacidade.tsx`, `src/components/marketing/*` (header público, hero, seções, planos, FAQ, footer), `src/lib/vendas.ts` (conteúdo/planos/FAQ em um só lugar, lendo `planos.ts`), imagens em `src/assets/`.

## 13. Arquivos a alterar

`src/routes/__root.tsx` (marcar `/inicio`, `/termos`, `/privacidade` como públicos e, se aprovado, exibir a landing em `/` sem sessão), `src/lib/seo.ts` (og:image e domínio), `public/robots.txt` (opcional: `Disallow` das rotas internas), `src/components/auth-gate.tsx` (link “Criar conta”/“Conhecer o Gestor Pro”).

## 14. PWA, login e dashboard

Sem impacto na opção recomendada: `start_url` continua `/`, login e dashboard intactos. Se a landing for exibida em `/` para visitantes, o app instalado (já autenticado) continua abrindo o dashboard normalmente.

## 15. SEO

Reutilizar `metaPagina` e `linkCanonico` de `seo.ts`. Landing com H1 único, título e descrição próprios, Open Graph com imagem real do produto, canonical em `/inicio` (ou `/`), JSON-LD `SoftwareApplication`/`Organization`. Rotas internas autenticadas ficam `noindex`. Atenção: `SITE_URL` ainda aponta para o domínio antigo `kevincar.lovable.app` — revisar.

## 16. Segurança

A landing é 100% estática: nenhum dado de organização, cliente, e-mail, token ou ID interno. Cadastro segue pelo fluxo existente de `/criar-conta`. Screenshots só de ambiente de demonstração.

## 17. Riscos

Baixos: anunciar recurso inexistente (mitigado pela lista acima), publicar screenshot com dado real, links de Termos/Privacidade quebrados, e peso das imagens. Nenhum risco de RLS/multi-tenant.

## 18. Migration

**Nenhuma migration é necessária.**

## 19. Complexidade

Média — cerca de 1 bloco de trabalho: conteúdo e layout são a maior parte; screenshots e Termos/Privacidade são o caminho crítico.

## 20. Ordem recomendada

1. Decidir preços dos três planos (bloqueante).
2. Criar Termos de Uso e Política de Privacidade.
3. Estrutura da rota `/inicio` + header/footer públicos.
4. Hero, benefícios, recursos, como funciona, segmentos.
5. Gerar screenshots de demonstração e montar a seção de produto.
6. Seção de planos + teste grátis + FAQ + CTA final.
7. SEO, performance, responsividade (360/390/tablet/desktop) e acessibilidade.
8. Decidir se `/` mostra a landing para visitantes.

## Pendências que dependem de você

- Preços dos planos Básico / Profissional / Premium.
- Canal de contato/suporte a exibir no rodapé.
- Confirmar se `/` deve mostrar a landing para quem não está logado.
