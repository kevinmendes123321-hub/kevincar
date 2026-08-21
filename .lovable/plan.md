# ETAPA 2B — Relatório de auditoria (nada implementado)

## 1. JÁ EXISTE E NÃO PRECISA MEXER

- **Base para histórico por cliente**: `lancamentos` já tem `cliente_id` e `veiculo_id`, `lancamento_itens` já guarda os serviços de cada OS, e o wizard da OS já resolve o `cliente_id` automaticamente pelo item/veículo escolhido. Os dados para montar o histórico já estão lá.
- **Tela de histórico reaproveitável**: em `src/routes/veiculos.tsx` já existe o painel "Detalhes" que lista os atendimentos do item (consulta `lancamentos` por `veiculo_id`/`placa`) e soma total e pendente. Essa mesma consulta e layout servem para o histórico do cliente, trocando o filtro para `cliente_id`.
- **Formulário de cliente**: o diálogo de novo/editar cliente em `src/routes/clientes.tsx` é completo (nome, telefone, cidade, e‑mail, observações) e já grava com RLS por oficina.
- **Buscas existentes**: Clientes (nome, telefone, cidade, e‑mail), Veículos/Itens (placa, marca, modelo, cliente, nome do item, identificador) e Ordens (descrição e data). Todas são filtros locais em memória sobre dados já carregados da própria oficina.
- **Segurança multi-tenant**: todas as tabelas envolvidas (`clientes`, `veiculos`, `lancamentos`, `lancamento_itens`, `servicos_catalogo`) têm `organization_id` com default automático, trigger de preenchimento, RLS `can_access_org` e triggers que impedem vincular cliente/item de outra oficina. Nada disso precisa ser refeito na 2B — as novas telas herdam a proteção.

## 2. JÁ EXISTE, MAS PRECISA SER ADAPTADO

- **Cadastro rápido de cliente na OS**: hoje o formulário de cliente vive dentro do arquivo da página Clientes e o wizard da OS só herda o cliente indiretamente (pelo item). Adaptação de menor custo: extrair o diálogo atual para um componente reutilizável (`ClienteDialog`) sem mudar campos nem layout, e abrir esse mesmo componente por um botão "+ Novo cliente" no passo 1 da OS. Não é preciso criar outro CRUD.
- **Seleção de cliente na OS**: o seletor de clientes já existe dentro do diálogo de item (`leitura-placa-dialog.tsx`). Basta expor esse vínculo também quando a OS é feita sem item/placa.
- **Busca das Ordens**: hoje só procura em descrição e data. Adaptação: incluir no mesmo filtro já existente os campos `placa`, `veiculo`, `servico`, nome do cliente e o futuro número da OS. É alteração de uma função, sem tela nova.
- **Detalhe do cliente**: hoje a linha do cliente só tem Editar e Excluir. Adaptação: adicionar a ação "Ver histórico", abrindo um painel igual ao de Veículos.

## 3. NÃO EXISTE E PRECISA SER CRIADO

- **Número sequencial da OS**: `lancamentos` não tem nenhum campo de numeração amigável; hoje só existe o `id` interno. Forma mais segura, por oficina e sem risco de número repetido:
  - coluna `numero integer` em `lancamentos` + índice único `(organization_id, numero)`;
  - trigger `BEFORE INSERT` que calcula `MAX(numero)+1` daquela oficina dentro da própria transação (com trava por organização), garantindo que cada oficina tenha sua própria sequência 1, 2, 3… independente das outras;
  - exibição formatada `OS #0001` só na interface.
- **Alerta de cliente duplicado**: hoje é possível cadastrar o mesmo cliente várias vezes; não existe nenhuma checagem. Solução sem bloquear homônimos: ao salvar, comparar apenas os dígitos do telefone com os clientes da própria oficina e, havendo coincidência, mostrar um aviso com o cliente existente e as opções "Usar o existente" ou "Cadastrar mesmo assim". Nome igual nunca bloqueia.
- **Inativar cliente**: não existe campo aproveitável em `clientes` (não há `ativo`, `status` nem `deleted_at`). Precisa de uma coluna booleana `ativo` com default `true`; cliente inativo some das listas e dos seletores por padrão, mas continua no histórico e nas OS antigas. A exclusão atual continua existindo, mas passa a ser a exceção.
- **Busca global (opcional)**: não existe. Recomendo NÃO criar agora — as buscas por tela já cobrem o que você descreveu com custo zero. Se quiser depois, a forma barata é uma barra única no topo que reaproveita as mesmas consultas.

## 4. MELHOR SOLUÇÃO COM MENOR NÚMERO DE ALTERAÇÕES (com os seus ajustes)

Ordem sugerida, tudo reaproveitando o que já existe:

1. Uma única migration com: `lancamentos.numero`, numeração retroativa das OS existentes (separada por oficina, na ordem de criação e usando o identificador interno como desempate, sem alterar nenhum outro dado), índice único `(organization_id, numero)` e trigger de numeração com trava transacional por oficina (`pg_advisory_xact_lock`), impedindo número repetido em cadastros simultâneos. Na mesma migration, `clientes.ativo` com padrão "ativo".
2. Extrair o diálogo de cliente para um componente compartilhado e usá-lo tanto em Clientes quanto no passo 1 da OS.
3. Reaproveitar o painel de histórico dos Veículos para o histórico do cliente.
4. Ampliar o filtro já existente das Ordens em vez de criar busca global.
5. Exclusão definitiva de cliente passa a ser bloqueada quando houver itens/veículos, OS ou históricos vinculados — nesse caso o sistema orienta a usar "Inativar cliente". Clientes sem nenhum vínculo continuam podendo ser excluídos.

Isso resolve os 8 pontos com 1 migration e 4 arquivos tocados.

## Tabelas e arquivos que seriam alterados na Etapa 2B

Banco (1 migration):
- `public.lancamentos` — nova coluna `numero`, numeração retroativa por oficina, índice único `(organization_id, numero)`, trigger com trava por oficina
- `public.clientes` — nova coluna `ativo`


Arquivos:
- `src/routes/clientes.tsx` — botão de histórico, alerta de duplicado, inativar/reativar, filtro de inativos
- `src/routes/ordens.tsx` — exibir "OS #0001", cadastro rápido de cliente, busca ampliada
- `src/components/leitura-placa-dialog.tsx` — usar o novo diálogo de cliente no seletor
- Novos: `src/components/cliente-dialog.tsx` (formulário extraído) e `src/components/historico-cliente.tsx` (painel reaproveitado)

## Mobile

O histórico entra como painel deslizante (mesmo padrão do detalhe de Veículos, que já funciona bem no celular). O cadastro rápido de cliente é um botão discreto ao lado do seletor, abrindo o diálogo por cima do wizard — nenhum passo novo é adicionado à criação da OS. O número da OS aparece apenas como etiqueta no topo do card, sem ocupar coluna extra na tabela.

Aguardando sua autorização para implementar.
