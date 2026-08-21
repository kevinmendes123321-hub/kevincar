# Constraints de integridade — status, aprovação, itens

Respondendo à pergunta: **não, essas travas ainda não existem no banco.** A migration do Bloco 3 já foi aplicada (colunas criadas, 153 OS com `concluido`, `aprovacao_status` NULL em todas), mas hoje não há nenhuma constraint CHECK nas tabelas `lancamentos` e `lancamento_itens`. Os valores válidos só estão garantidos no código (`src/lib/os-status.ts`), não no banco.

## O que será feito

Uma migration nova, apenas com as quatro validações pedidas — sem mudar colunas, dados ou telas.

1. `lancamentos.status` só aceita: `orcamento`, `aguardando_aprovacao`, `aprovado`, `recusado`, `em_servico`, `aguardando_peca`, `finalizado`, `entregue`, `cancelado`, `concluido`.
2. `lancamentos.aprovacao_status` só aceita `aprovado`, `recusado` ou vazio (NULL).
3. `lancamento_itens.tipo` só aceita `servico` ou `peca`.
4. `lancamento_itens.custo_unitario` precisa ser maior ou igual a 0.

## Segurança dos dados existentes

Os dados atuais já respeitam todas as regras (todas as 153 OS estão em `concluido`, aprovação vazia, e a tabela de itens não tem registro fora do padrão), então as constraints entram sem risco de falha nem de alteração de registro.

## Detalhes técnicos

Migration única com quatro `ALTER TABLE ... ADD CONSTRAINT ... CHECK (...)`, nomes `lancamentos_status_check`, `lancamentos_aprovacao_status_check`, `lancamento_itens_tipo_check`, `lancamento_itens_custo_unitario_check`. Sem `NOT VALID` (a base já está limpa). Nenhum arquivo de aplicação é alterado.
