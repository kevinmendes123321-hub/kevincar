# Auditoria da Etapa 2 — clientes, veículos e itens atendidos

Relatório apenas. Nenhuma alteração foi feita no banco, no design ou no código.

## 1. Clientes

- Tabela: `clientes` — `id`, `nome`, `telefone`, `email`, `cidade`, `observacoes`, `created_at`, `updated_at`, `organization_id`.
- RLS: ativa, política única `can_access_org(organization_id)` para `authenticated`, com trigger `clientes_set_org` preenchendo a oficina no insert. Isolamento entre oficinas funcionando.
- Tela: `src/routes/clientes.tsx` — listagem, busca (nome, telefone, cidade, e-mail), criar, editar e excluir (exclusão definitiva, não há inativação).
- Não existe: vínculo real cliente ↔ veículo (em `veiculos` o cliente é um campo de texto livre, sem `cliente_id` nem chave estrangeira), vínculo cliente ↔ serviço (`lancamentos` não tem `cliente_id`), histórico do cliente, telefone normalizado e detecção de duplicidade.

## 2. Veículos

- Tabela: `veiculos` — `placa` (NOT NULL), `marca`, `modelo`, `ano`, `cor`, `combustivel`, `categoria`, `chassi`, `renavam`, `municipio`, `uf`, `cliente` (texto), `observacoes`, `organization_id`. Não existe quilometragem.
- RLS: igual à de clientes, com trigger de organização. Isolada corretamente.
- Índice `veiculos_placa_key`: **UNIQUE global na placa, sem `organization_id`**. Duas oficinas diferentes não conseguem cadastrar o mesmo veículo — isso já é um defeito real de multi-tenant hoje.
- Relacionamentos: `servicos_veiculo` aponta para `veiculos.id` (FK), mas a tela de veículos **não usa** essa tabela — o histórico do veículo é buscado em `lancamentos` filtrando por texto `placa`. `lancamentos` não tem `veiculo_id`.
- Tela: `src/routes/veiculos.tsx` — lista, busca (placa, marca, modelo, cliente), detalhes com histórico, editar, excluir, leitura de placa por foto.

## 3. Onde a placa é obrigatória hoje

- Banco: `veiculos.placa` é NOT NULL e UNIQUE global. É a única obrigatoriedade real de banco.
- `lancamentos.placa` é opcional (nullable) — o serviço em si já aceita ficar sem placa no banco.
- Frontend `src/routes/ordens.tsx`: a etapa 1 do lançamento se chama "Veículo" e exige placa **ou** nome do veículo para avançar; a busca de dados só dispara com 7 caracteres; o upsert de veículo só ocorre com placa de 7 caracteres, usando `onConflict: "placa"`.
- Frontend `src/routes/veiculos.tsx`: formulário de cadastro exige placa (é a chave do registro) e o histórico do veículo depende de `detalhe.placa`.
- Conclusão: o serviço já funciona sem placa no banco; o bloqueio é de interface e do cadastro de veículos. Serviço apenas com cliente + descrição é viável sem mudar `lancamentos`.

## 4. Histórico

- Existe: histórico por veículo (via placa, na tela de veículos) e a lista geral de serviços com filtro de período em `/ordens`, além de itens por OS em `lancamento_itens`.
- Não existe: histórico por cliente (nenhuma tela abre um cliente e mostra os serviços dele), nem histórico de um item sem placa. `servicos_veiculo` existe no banco mas está sem uso na interface.

## 5. Busca

- Clientes: nome, telefone, cidade, e-mail — filtro em memória.
- Veículos: placa, marca, modelo, cliente — filtro em memória.
- Serviços/OS: apenas filtro por período; não há campo de texto nem número de OS (não existe numeração de OS).
- Nenhuma busca é impossível sem placa, mas o veículo sem placa simplesmente não pode existir hoje.

## 6. Duplicidades

- Cliente: nenhuma proteção (dá para cadastrar o mesmo nome/telefone várias vezes).
- Veículo: unicidade global de placa — forte demais entre oficinas e inexistente para qualquer outro critério.
- Com placa opcional, o índice atual quebraria: em Postgres vários `NULL` são permitidos no índice único, mas placa vazia `''` repetida daria erro de duplicidade, e o `onConflict: "placa"` do lançamento deixa de funcionar. Este ponto precisa ser tratado antes de tornar a placa opcional.

## 7. Multi-tenant

- Confirmado: `clientes`, `veiculos`, `lancamentos`, `lancamento_itens`, `servicos_veiculo` e `servicos_catalogo` têm `organization_id`, trigger de preenchimento e política `can_access_org`. Não é preciso recriar nada disso.
- Única exceção a corrigir: a unicidade global de placa descrita acima.

## 8. Segmento no contexto da aplicação

- `organizations.tipo_negocio` já é gravado no cadastro e já chega ao frontend por `getContextoAcesso` → `useAcesso()`, usado hoje na sidebar e no catálogo de serviços (`SUGESTOES` por segmento em `src/lib/servicos-catalogo.ts`).
- Ou seja, adaptar rótulos e campos por segmento é praticamente só interface: os dados já estão disponíveis. Faltam apenas os segmentos "bicicletas", "centro automotivo" e "outros" na lista de tipos.

## 9. Telas reaproveitáveis

- Praticamente sem alteração: layout, sidebar, catálogo de serviços (`/servicos`), assinantes, cadastro/login, dashboard, emergência.
- Reaproveitáveis com ajustes de interface: `clientes.tsx`, `veiculos.tsx`, `ordens.tsx` (assistente de lançamento) e `leitura-placa-dialog.tsx` (viraria opcional, exibido só para segmentos com placa).

---

## Relatório final

### JÁ EXISTE E NÃO PRECISA MEXER
- Multi-tenant completo em clientes, veículos, lançamentos e itens (coluna, trigger, RLS, grants).
- CRUD de clientes com busca.
- CRUD de veículos com busca, detalhes e exclusão.
- Lançamento de serviço com múltiplos itens, scanner, desconto, período e totais.
- Catálogo de serviços por segmento e segmento já disponível no contexto do app.
- Leitura de placa por foto (continua útil como atalho opcional).

### JÁ EXISTE, MAS PRECISA SER ADAPTADO
- `veiculos.placa`: NOT NULL + UNIQUE global → precisa virar opcional e a unicidade precisa ser por oficina e só quando houver placa.
- Vínculo cliente ↔ veículo: hoje é texto livre → precisa de `cliente_id`.
- Vínculo serviço ↔ veículo/cliente: hoje é por texto de placa → precisa de `veiculo_id`/`cliente_id` (mantendo as colunas de texto para não quebrar os 143 registros históricos).
- Etapa 1 do lançamento: rotulada como "Veículo" e centrada em placa → precisa aceitar cliente + item, ou apenas descrição.
- Lista de segmentos: falta bicicleta, centro automotivo e afins.
- Tela de veículos: rótulos fixos ("Veículo", "Placa", ícone de carro) → precisam seguir o segmento.

### NÃO EXISTE E PRECISA SER CRIADO
- Tipo do item atendido (carro/moto/bicicleta/outro) e campos específicos (km, aro, tipo, número de série).
- Histórico consolidado por cliente.
- Cadastro rápido de cliente/item dentro do lançamento.
- Busca global (cliente, telefone, item, placa, serviço) e número de OS.
- Inativação de cliente (hoje só exclusão) e alerta de duplicidade de cliente.

### SOLUÇÃO RECOMENDADA — Opção A adaptada
Generalizar a tabela `veiculos` já existente em vez de criar tabelas por segmento. É a rota com menos migrations, sem perda de dados e sem quebra de telas:

1. Tornar `placa` opcional e trocar o índice único global por um índice parcial por oficina (`organization_id` + placa normalizada, apenas quando a placa existir).
2. Acrescentar poucas colunas na mesma tabela: `tipo_item` (carro | moto | bicicleta | outro, padrão carro), `nome_item`, `identificador` (chassi/série genérico), `km`, `cliente_id`.
3. Guardar o que é específico de cada segmento (aro, tipo de bike, motor, combustível extra) num único campo JSON `atributos`, evitando novas colunas a cada segmento futuro.
4. Ligar serviços por ID: adicionar `veiculo_id` e `cliente_id` em `lancamentos`, mantendo `placa`/`veiculo` em texto para o histórico já existente continuar aparecendo.
5. Interface dirigida pelo segmento já disponível em `useAcesso()`: um mapa de rótulos e campos por segmento decide se mostra "Veículo/Placa", "Moto", "Bicicleta/Aro" ou "Item/Equipamento". Uma tela só, sem sistemas separados.
6. Placa deixa de ser exigida em qualquer formulário; a leitura por foto vira um botão opcional.

Custo estimado: 1 migration de colunas + 1 troca de índice, mais ajustes de interface em três telas já existentes.

Nada disso será executado até você aprovar o escopo da Etapa 2.
