# Bloco 4 — Portal do cliente, fotos da OS e acompanhamento por link

Verificação feita nos arquivos e tabelas diretamente ligados: `src/routes/emergencia.$token.tsx`, `src/lib/emergencia.functions.ts`, `src/lib/emergencia.server.ts`, `src/routes/ordens.tsx`, `src/lib/os-mensagens.ts`, `src/lib/os-status.ts`, tabelas `lancamentos`/`lancamento_itens` e o bucket privado `emergencia`.

## Já existe e será reaproveitado

- Padrão público seguro completo: rota sem login por token UUID, server functions com `supabaseAdmin`, validação Zod do token, retorno só de campos autorizados e upload/URL assinada de arquivos (bucket privado + `createSignedUrl`).
- Status operacional e aprovação do Bloco 3 (`status`, `aprovacao_status`, `aprovacao_em`, `aprovacao_motivo`, `src/lib/os-status.ts`) — nada será alterado neles.
- Mensagens de WhatsApp (`src/lib/os-mensagens.ts`) e o menu de ações já existente em `/ordens`.
- Estrutura multi-tenant, RLS e autenticação: intocadas.

## Alterações necessárias

1. Token público por OS, gerado automaticamente na criação (as OS antigas recebem token no backfill), sem usar o número da OS.
2. Link revogável: um campo simples de link ativo/inativo, mais a opção de gerar novo token. Sem estrutura extra.
3. Nova página pública `/acompanhar/$token`, mobile-first, sem sidebar nem menus internos.
4. Fotos da OS: tabela de anexos + upload dentro da OS, com marcação "visível para o cliente" (padrão: **não visível**).
5. Ação de WhatsApp "Enviar acompanhamento" com o link, e o link incluído na mensagem de orçamento. Sem telefone, o botão fica desabilitado como já acontece hoje.

## Banco (uma migration)

- `lancamentos`: `token_publico uuid default gen_random_uuid()` (único, backfill das OS existentes) e `link_ativo boolean default true`.
- Nova tabela genérica `os_anexos`: OS, organização, `tipo_midia` (imagem/vídeo/documento), `mime_type`, caminho do arquivo, etapa (entrada, diagnóstico, durante, depois, evidência), legenda, tamanho e `visivel_cliente boolean default false`. Mesma política por oficina usada nas outras tabelas, mais GRANTs. Nenhuma URL é gravada no banco, só o caminho.
- Storage: **reaproveitar o bucket privado existente** com uma pasta separada para OS. Ele já é privado e já usa URL assinada; criar bucket novo não traria ganho de segurança.
- Vídeos: **não** nesta etapa (só imagens). Ficam preparados para depois porque `os_anexos` já é genérica — bastará liberar o tipo e o limite de tamanho, sem migration de renomeação.

## Arquivos

Criados:
- `src/lib/portal.server.ts` — schemas e lista de campos públicos.
- `src/lib/portal.functions.ts` — `consultarOS`, `decidirOrcamento` (aprovar/recusar por token).
- `src/routes/acompanhar.$token.tsx` — portal público.
- `src/lib/os-anexos.functions.ts` — upload, listagem, remoção e alternância de visibilidade (autenticado).
- `src/components/os-anexos.tsx` — bloco de fotos dentro da OS.

Alterados:
- `src/routes/ordens.tsx` — bloco de fotos no detalhe da OS, ação "Enviar acompanhamento", copiar link, revogar/regenerar link.
- `src/lib/os-mensagens.ts` — link opcional nas mensagens.

## Segurança

- Token UUID v4 aleatório, nunca derivado do número da OS; consulta pública somente por token, jamais por id ou número.
- A server function pública localiza a OS exclusivamente pelo token e ignora qualquer id vindo do frontend.
- O retorno público usa lista fixa de campos: sem `custo_unitario`, sem lucro, sem `organization_id`, sem ids internos, sem observações internas.
- Aprovar/recusar só é aceito quando a OS está em orçamento/aguardando aprovação e `aprovacao_status` está vazio; a segunda tentativa é recusada pelo servidor e a tela mostra a decisão já registrada com data e hora.
- Fotos: bucket privado. Nenhuma URL assinada é persistida no banco; o servidor gera URLs assinadas sob demanda, com validade curta (5 minutos), apenas para as fotos marcadas como visíveis. Fotos privadas nunca recebem URL, então não há como adivinhá-las.
- Link revogado (`link_ativo = false`) responde como token inválido.

## Testes

Abrir link sem login; token inválido/revogado; cliente vê só a própria OS; custo interno ausente na resposta pública; aprovar; recusar com motivo; bloquear segunda decisão; foto pública aparece; foto privada não aparece nem por URL; WhatsApp abre com o link correto; layout no celular; isolamento entre oficinas.

## Custo de alteração

Média.
