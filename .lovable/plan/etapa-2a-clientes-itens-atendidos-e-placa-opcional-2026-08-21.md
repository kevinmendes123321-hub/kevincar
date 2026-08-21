# Etapa 2A — Clientes, itens atendidos e placa opcional

Escopo fechado na Etapa 2A. Nada da Etapa 2B (histórico consolidado, busca global, numeração de OS, inativação, detecção de duplicidade de cliente) será feito.

## 1. Banco (uma migration só)

Sobre a tabela `veiculos`, que continua sendo a tabela única de itens atendidos:

- **Verificação prévia obrigatória**: a migration começa checando placas repetidas dentro da mesma oficina. Se houver qualquer conflito, ela é abortada e lista os registros conflitantes — nada é apagado, alterado ou unido automaticamente. (Consulta já executada agora: nenhum conflito encontrado.)
- `placa` passa a aceitar NULL; placas vazias existentes viram NULL.
- Novas colunas opcionais: `tipo_item` (texto, padrão `carro`), `cliente_id` (FK → `clientes.id`, `ON DELETE SET NULL`), `nome_item`, `identificador`, `km` (numérico), `atributos` (JSONB, padrão `{}`).
- Validações: `tipo_item` só aceita `carro`, `moto`, `bicicleta` ou `outro`; `km`, quando preenchido, não pode ser negativo.
- Registros antigos ficam com `tipo_item = 'carro'` — só para compatibilidade.
- Remoção do índice `veiculos_placa_key` (UNIQUE global) e criação de um índice único parcial por oficina: `(organization_id, upper(regexp_replace(placa,'[^A-Za-z0-9]','','g')))` apenas quando a placa não é nula/vazia. Assim duas oficinas podem ter a mesma placa e a mesma oficina não duplica.

Sobre `lancamentos`:

- Novas colunas opcionais `cliente_id` e `veiculo_id` (FKs com `ON DELETE SET NULL`).
- Colunas de texto atuais (`placa`, `veiculo`, `servico`, `descricao`) permanecem intactas — os ~143 registros históricos continuam sendo lidos por elas.
- Nenhum UPDATE de dados históricos, nenhuma tentativa de casar registros antigos por nome. Ficam exatamente como estão.

Isolamento e coerência: as FKs não bastam, então entram duas triggers `BEFORE INSERT OR UPDATE`. Elas rejeitam `cliente_id`/`veiculo_id` de outra organização e, quando o item já tem `cliente_id` definido, exigem que o cliente do lançamento seja exatamente esse — não é possível lançar o item de um cliente em nome de outro. RLS, `organization_id`, triggers `set_org_id` e políticas atuais não são tocados.


## 2. Segmentos e rótulos

`organizations.tipo_negocio` já existe e já chega pelo `useAcesso()` — será reaproveitado, sem nova estrutura.

- Em `src/lib/servicos-catalogo.ts`: acrescentar `bicicleta`, `centro_automotivo` e manter `outro` na lista existente, com sugestões mínimas de serviço para os novos segmentos. Nenhuma opção atual é removida nem alterada em oficinas existentes.
- Novo arquivo pequeno `src/lib/segmento-item.ts`: mapa que devolve, por segmento, o rótulo ("Veículo", "Moto", "Bicicleta", "Item/Equipamento"), o ícone, se mostra placa/leitura por foto e quais campos extras aparecem (km, combustível, cilindrada, aro, tipo de bike, identificador).

## 3. Telas (adaptação, sem recriar)

`src/routes/veiculos.tsx` (reaproveitada):
- título, busca, textos e ícone vindos do mapa de segmento;
- placa deixa de ser exigida; card mostra `placa` ou, na falta dela, `nome_item`/marca+modelo;
- seletor de tipo do item e seletor de cliente (`cliente_id`) no formulário;
- botão "Ler placa" só aparece em segmentos automotivos.

`src/components/leitura-placa-dialog.tsx` (mantido, não recriado):
- passa a salvar sem placa, gravando NULL quando vazio;
- ganha os campos novos conforme o tipo de item;
- a leitura por foto continua funcionando igual, como atalho opcional.

`src/routes/ordens.tsx` (só o necessário):
- etapa 1 muda de rótulo conforme o segmento;
- o botão "Continuar" deixa de exigir placa/veículo;
- seleção de cliente e de item já cadastrado (grava `cliente_id`/`veiculo_id`);
- o `upsert` com `onConflict: "placa"` sai: se um item foi selecionado, usa o `id` dele; se o usuário digitou uma placa nova, procura na própria oficina e só cria um item quando houver placa ou nome; sem dados nenhum item é criado — o serviço fica só com cliente + descrição.

`src/routes/clientes.tsx`: sem alteração de CRUD nesta etapa.

## 4. Testes

Os 10 testes pedidos serão executados no navegador contra o app rodando (carro com e sem placa, moto, bicicleta aro 29, equipamento genérico, mesma placa em oficinas diferentes, placa duplicada na mesma oficina, registros históricos visíveis, tentativa de vínculo cruzado entre oficinas e troca de rótulos por segmento), além de conferência no banco e no console, em desktop e mobile.

## Detalhes técnicos

- 1 migration: `ALTER TABLE veiculos` (nullable + 6 colunas), `DROP` do índice único global, `CREATE UNIQUE INDEX` parcial por organização, `ALTER TABLE lancamentos` (2 FKs), 2 funções trigger de validação de tenant. Sem GRANT/RLS novos, pois as tabelas já existem e já estão liberadas.
- `src/integrations/supabase/types.ts` é regenerado automaticamente após a migration.
- Arquivos previstos: 1 migration, `servicos-catalogo.ts`, novo `segmento-item.ts`, `veiculos.tsx`, `leitura-placa-dialog.tsx`, `ordens.tsx`. Nada além disso.
