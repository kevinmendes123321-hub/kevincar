# Bloco 3 — OS profissional

Verificação rápida feita: `src/routes/ordens.tsx`, `status-badge.tsx`, `segmento-item.ts` e as tabelas continuam exatamente como na auditoria. Nenhum status operacional existe hoje (só `pago`), e não há nenhuma lib de PDF instalada.

## Já existe e será reaproveitado

- `/ordens` inteira: assistente em 2 passos, cadastro rápido de cliente, seleção de item/veículo, serviços livres, catálogo, desconto, scanner, numeração automática, busca, filtros de data.
- `lancamentos` e `lancamento_itens` (nome, valor, quantidade, servico_id).
- `status-badge.tsx` (recebe qualquer texto; só ganha as novas cores).
- `segmento-item.ts` + `tipo_negocio` + `useAcesso()` para rótulos e placa opcional.
- Padrão `wa.me` já usado em `/emergencias`.
- `clientes`, `veiculos`, histórico, RLS, permissões, multi-tenant: intocados.

## Alterações realmente necessárias

1. **Status operacional** separado do pagamento: novo campo em `lancamentos` com os valores orcamento, aguardando_aprovacao, aprovado, recusado, em_servico, aguardando_peca, finalizado, entregue, cancelado, mais `concluido` usado exclusivamente pelas OS históricas. `pago` continua independente e funcionando.
2. **Peça x mão de obra** em `lancamento_itens`: campo de tipo (servico/peca) e custo unitário. Quantidade e valor já existem.
3. **Cálculos** no formulário e na lista: mão de obra, peças, desconto, total e (interno) custo das peças. A fórmula atual do total não muda.
4. **Orçamento dentro da OS**: mesma OS muda de status, sem duplicar registro nem número. Botões Aprovar / Recusar com data e motivo.
5. **PDF/impressão**: sem instalar biblioteca — layout HTML com `@media print` e `window.print()`, gerando Orçamento, Ordem de Serviço e Recibo a partir do mesmo componente. Campos vazios são omitidos; textos neutros por segmento (placa só quando existir).
6. **WhatsApp**: menu por OS com mensagens prontas (enviar orçamento, orçamento aprovado, item pronto, cobrança), preenchidas com empresa, número da OS e total. Estrutura já preparada para depois acrescentar o link público.
7. **`/orcamentos`**: em vez de módulo novo, passa a redirecionar/filtrar `/ordens` pelos status de orçamento (alteração mínima na página placeholder).

## Banco (1 migration, em 3 passos na mesma execução)

1. `ALTER TABLE public.lancamentos ADD COLUMN status text` (sem NOT NULL e sem default), mais `aprovacao_status text`, `aprovacao_em timestamptz`, `aprovacao_motivo text` — apenas esses três campos de aprovação, sem duplicidade.
2. `UPDATE public.lancamentos SET status = 'concluido' WHERE status IS NULL` — backfill das OS históricas, sem inferir nenhum outro estado.
3. `ALTER TABLE public.lancamentos ALTER COLUMN status SET DEFAULT 'em_servico', ALTER COLUMN status SET NOT NULL` — novas OS nascem em `em_servico`; quando criadas explicitamente como orçamento, a aplicação grava `orcamento`.

E `ALTER TABLE public.lancamento_itens ADD COLUMN tipo text NOT NULL DEFAULT 'servico'`, `custo_unitario numeric NOT NULL DEFAULT 0`.

Nenhuma tabela nova, nenhuma alteração de RLS, grants ou triggers (as políticas por organização já cobrem as colunas novas).

## Arquivos

Alterados:
- `src/routes/ordens.tsx` — status, tipo de item, custo, totais, aprovação, botões de impressão e WhatsApp.
- `src/components/status-badge.tsx` — cores dos novos status.
- `src/routes/orcamentos.tsx` — atalho para `/ordens` filtrado.
- `src/styles.css` — apenas regras `@media print`.

Criados:
- `src/components/os-documento.tsx` — layout imprimível (orçamento / OS / recibo).
- `src/lib/os-status.ts` — lista de status, rótulos e ordem, incluindo `concluido` com o rótulo "Concluído (histórico)" para as OS antigas aparecerem corretamente.
- `src/lib/os-mensagens.ts` — geração dos textos de WhatsApp.

## Risco para os dados existentes

Todas as colunas entram com `DEFAULT` e sem reescrever dados. As 153 OS históricas recebem o status neutro `concluido` — nenhuma tentativa de inferir se foram orçamento, em serviço ou canceladas — e os itens atuais viram `tipo = 'servico'` com custo 0, exatamente o comportamento de hoje. Nada é apagado, renumerado ou migrado; `numero`, `pago`, `desconto`, scanner e vínculos permanecem iguais.

## Testes

- OS antigas continuam listando com número, valor, scanner e status de pagamento corretos.
- Criar OS como orçamento → aguardando aprovação → aprovar → em serviço → entregue, conferindo que o número e o registro não mudam.
- Recusar um orçamento com motivo e conferir data registrada.
- OS com serviço + peça: conferir mão de obra, peças, desconto, total e custo interno.
- Impressão dos três documentos, com e sem placa, em segmento de bicicleta e automotivo.
- Links de WhatsApp abrindo com texto correto e ocultos quando o cliente não tem telefone.
- Isolamento entre oficinas e verificação de tipos sem erros.
