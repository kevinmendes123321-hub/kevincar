# Bloco 10 — Rebranding Gestor Pro + acabamento final (auditoria)

Auditoria feita sobre o código atual. Nada foi alterado.

## 1. Onde ainda aparece a marca antiga

Textos "Kevin Car" visíveis ao usuário:
- `src/routes/__root.tsx` — title, description, author, og:title e rodapé ("Kevin Car" na linha do footer).
- `src/components/auth-gate.tsx` — logo, `alt="Kevin Car"`, título do login, tela de assinatura bloqueada e link de WhatsApp "assinatura Kevin Car".
- Titles/meta de rotas: `index.tsx`, `clientes.tsx`, `veiculos.tsx`, `servicos.tsx`, `estoque.tsx`, `relatorios.tsx`, `configuracoes.tsx`, `assinantes.tsx`, `criar-conta.tsx`, `recuperar-senha.tsx`, `nova-senha.tsx`, `emergencia.$token.tsx`.
- `public/manifest.webmanifest` — name, short_name, description (PWA).
- `src/styles.css` — comentário "vermelho Kevin Car".

Identificadores técnicos com "kevincar" (funcionais, trocar com cuidado):
- `public/sw.js` e `src/lib/pwa-recovery.ts` e `src/lib/error-page.ts` — prefixo de cache `kevincar-`.
- `src/components/auth-gate.tsx` — chave `kevincar:email` no localStorage.
- `src/routes/index.tsx` — chave `kevincar:dashboard-kpi-order`.
- `src/assets/kevincar.png.asset.json` — logo atual.

Termos "oficina" como marca da plataforma (não são dados do cliente):
- `src/lib/portal.functions.ts` (fallback `"Oficina"`), `assinantes.tsx` ("Oficinas que utilizam o sistema"), `relatorios.tsx`, `servicos.tsx`, mensagens de erro em `convites.functions.ts`, `financeiro.functions.ts`, `equipe.functions.ts`, `despesas.functions.ts`.

Preservado sem alteração: nome, logo, telefone, endereço e dados comerciais cadastrados por cada organização (sidebar já mostra `contexto.organizacao_nome`; documentos e portal usam `org.nome`).

## 2. Logo — versões necessárias

A logo Gestor Pro é horizontal (símbolo + wordmark), então será preciso:
- versão completa (login, e-mails, documentos/impressão, portal público);
- versão só símbolo (sidebar recolhida, favicon, ícones PWA 192/512, tela de carregamento, badge mobile);
- variação para fundo escuro (sidebar grafite e header do documento) — o wordmark "Gestor" é preto e some no escuro.

Pontos de troca: `auth-gate.tsx`, `app-sidebar.tsx`, `os-documento.tsx`, `acompanhar.$token.tsx`, `emergencia.*`, `public/favicon.png`, `public/icon-192.png`, `public/icon-512.png`, `manifest.webmanifest`, `error-page.ts` (HTML de fallback).

## 3. Termos automotivos fixos

Já dinâmico por segmento:
- `src/lib/segmento-item.ts` (`configSegmento`, `rotuloItem`, campos por tipo, `usaPlaca`) — usado em `veiculos.tsx`, `ordens.tsx`, `leitura-placa-dialog.tsx`.
- `src/lib/equipe.ts` (`rotuloEquipe`, `funcoesSugeridas`) — usado na sidebar e em `mecanicos.tsx`.
- `src/lib/servicos-catalogo.ts` e `src/lib/estoque.ts` — categorias por segmento.

Ainda fixo:
- Sidebar: "Veículos" e "Ordens de serviço" fixos (Equipe já é dinâmica).
- `index.tsx` (dashboard): cards e textos com "veículos na oficina", "placa".
- Titles/subtítulos: "Veículos e itens", "Estoque de peças", "Financeiro ... da oficina".
- `os-documento.tsx` e `acompanhar.$token.tsx`: rótulos "Veículo"/"Placa".
- `leitura-placa-dialog.tsx`: "Ler placa"/"Scanner" (recurso é automotivo; manter, apenas ocultar quando `usaPlaca` for falso).
- `estoque.tsx`/`produto-form.tsx`: "Peça".
- Rota `/mecanicos` e `/veiculos` mantêm a URL; só os rótulos mudam.

## 4. Mobile — problemas reais

- Tabelas em `clientes`, `ordens`, `estoque`, `servicos`, `assinantes` usam `<Table>` sem wrapper de scroll consistente: em 360px há corte/scroll horizontal da página inteira.
- Ações por linha usam vários botões `size="icon"` (36px) enfileirados — abaixo de 44px e apertados no celular.
- Diálogos: a maioria já tem `max-h-[90vh] overflow-y-auto`, mas `servicos.tsx`, `estoque-movimento-dialog.tsx`, `recurso-gate.tsx` e `assinantes.tsx:677` não têm limite de altura — cortam em telas baixas.
- `ordens.tsx` é a tela mais densa; filtros e resumo financeiro quebram mal em telas estreitas.
- Inputs numéricos sem `inputMode`/`type` adequados em vários formulários (teclado errado no celular).

## 5. Inconsistências visuais/UX

- Cores fora do token: `assinaturas.server.ts` (emerald), `estoque.tsx` (emerald), `produto-form.tsx` (amber), `emergencia.$token.tsx` (`bg-[#25D366]`, `text-white`).
- Badges de status existem em 3 lugares diferentes (`status-badge.tsx`, badges de assinatura, badges de estoque) com estilos próprios.
- Empty states, loading e skeleton feitos ad-hoc por página.
- Confirmações de exclusão: parte usa `confirm()` nativo, parte usa diálogo.
- Mensagens de sucesso/erro variam entre toast e texto inline.
- Cabeçalhos: `PageHeader` existe, mas nem toda tela usa.

## 6. Acessibilidade

- Botões só com ícone sem `aria-label` em `estoque`, `clientes`, `servicos`, `emergencias`, `ordens`, `index`.
- Alvos de toque abaixo de 44px nos mesmos botões.
- `text-white` sobre `#25D366` e `text-muted-foreground/60` na sidebar travada: contraste no limite.
- Alguns inputs de busca só têm placeholder, sem label associada.

## 7. Como centralizar marca e cores

- Criar `src/lib/marca.ts` com nome, slogan, domínio, WhatsApp de suporte e prefixo de storage/cache; usar em todos os `head()`, footer, login e mensagens.
- Criar `src/lib/seo.ts` com helper `metaPagina(titulo, descricao)` para eliminar "| Kevin Car" repetido em 12 rotas.
- Criar `src/assets/gestorpro-*.asset.json` (completa, símbolo, clara/escura) e um componente `<Logo variant>`.
- Cores: trocar apenas os valores em `src/styles.css` (`:root`/`.dark`). Como o `@theme inline` já mapeia tudo, nenhum componente precisa mudar — exceto as poucas cores fora do token listadas no item 5, que passam a usar `success`/`warning`/`destructive`.
- Adicionar tokens `--info` e `--brand-*` para gráficos e planos, e centralizar as classes dos gráficos em `--chart-1..5`.

## 8. Paleta oficial Gestor Pro (HEX)

| Uso | HEX |
| --- | --- |
| Primário | `#2563EB` |
| Primário hover | `#1D4ED8` |
| Navy | `#0F172A` |
| Sidebar / grafite | `#1E293B` |
| Fundo app | `#F8FAFC` |
| Card | `#FFFFFF` |
| Texto principal | `#0F172A` |
| Texto secundário | `#64748B` |
| Bordas | `#E2E8F0` |
| Sucesso / pago | `#16A34A` |
| Atenção / pendente | `#D97706` |
| Erro / excluir / cancelar | `#DC2626` |
| Gráficos | `#2563EB`, `#0F172A`, `#38BDF8`, `#16A34A`, `#94A3B8` |

Convertida para `oklch` no `styles.css`, como já é o padrão do projeto. Tudo centralizado nos tokens do tema; as poucas cores hardcoded listadas no item 5 passam a usar `success` / `warning` / `destructive` / `primary`.


## 9. Componentes a padronizar

`PageHeader`, `StatusBadge` (unificar os 3), `EmptyState`, `TableSkeleton`, `ConfirmDialog`, wrapper `ResponsiveTable`, `IconButton` com label obrigatório, tamanho único de `DialogContent` e padrão de toast.

## 10. Riscos

- Trocar o prefixo de cache `kevincar-` sem cuidado deixa cache antigo órfão no PWA — a limpeza precisa aceitar os dois prefixos por um período.
- Trocar `kevincar:email` e a chave de ordem dos KPIs faz o usuário perder a preferência salva; migrar lendo a chave antiga uma vez.
- Alterar tokens de cor afeta impressão (`.area-impressao`) — validar o documento da OS.
- Alterar rótulos não pode tocar em valores gravados no banco (`tipo_negocio`, status, tipos de item).

## 11. Migration

Nenhuma migration necessária. Tudo é frontend/asset/texto. Nenhuma mudança em RLS, planos, gates, estoque, numeração de OS ou convites.

## 12. Ordem recomendada de implementação

1. `marca.ts` + `seo.ts` + troca de todos os textos/titles/manifest/footer.
2. Assets da logo (completa, símbolo, clara/escura) + favicon + ícones PWA + componente `<Logo>`.
3. Nova paleta em `styles.css` e remoção das cores fora do token.
4. Rótulos por segmento nos pontos ainda fixos (sidebar, dashboard, documento, portal, estoque).
5. Responsividade: wrapper de tabela, diálogos, filtros, teclado mobile.
6. Padronização de componentes (badge, empty, skeleton, confirmação, toast).
7. Acessibilidade: `aria-label`, alvos de 44px, contraste.
8. Revisão visual das telas de plano/teste/cadeado/convite (sem mudar regras).

## 13. Complexidade

- Etapas 1–3: baixa (mecânico, alto impacto visual).
- Etapa 4: média.
- Etapas 5–6: média-alta (`ordens.tsx` é grande).
- Etapas 7–8: baixa.

Total estimado: 3 a 4 rodadas de implementação.
