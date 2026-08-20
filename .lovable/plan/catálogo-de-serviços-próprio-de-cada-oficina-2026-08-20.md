# Catálogo de serviços próprio de cada oficina

Hoje a lista de serviços da Ordem de Serviço é uma lista fixa escrita no código (Alternador, Scanner, Bateria...), igual para todo mundo, e cada OS aceita apenas **um** serviço. A proposta transforma isso em um catálogo que cada empresa monta do seu jeito, com vários serviços por OS.

## 1. Nova área "Serviços"

Página `/servicos` no menu (grupo Gestão), com catálogo por empresa:

- Campos: Nome, Categoria, Descrição (opcional), Valor padrão, Tempo estimado em minutos (opcional), Ativo/Inativo.
- Criar, editar, desativar e excluir.
- Busca por nome e filtro por categoria.
- Categorias são livres (digitadas/reaproveitadas), sem lista fixa.

## 2. Ordem de serviço com vários serviços

No modal de lançamento, a etapa 2 passa a ter:

- Botão **+ Adicionar serviço** → lista dos serviços da própria empresa, com campo de busca.
- Ao escolher, o valor padrão é preenchido e pode ser alterado **só naquela OS** (não muda o catálogo).
- Botão **+ Criar novo serviço** dentro do próprio modal — o serviço nasce já salvo no catálogo da empresa.
- Lista dos serviços adicionados, cada um com valor editável e botão remover.
- Resumo em tempo real:

```text
Serviços:  R$ 330,00
Peças:     R$   0,00   (aparece quando houver peças)
Desconto:  R$  30,00
Total:     R$ 300,00
```

O campo "Scanner (Sim/Não + valor)" continua funcionando como hoje, sem quebrar os cálculos e relatórios existentes. Quem preferir pode simplesmente cadastrar "Scanner" como serviço do catálogo.

## 3. Tipo de negócio da empresa

Em Configurações, novo campo **Tipo de negócio**: Mecânica de carros, Autoelétrica, Oficina de motos, Bicicletaria, Caminhões/Diesel, Funilaria e pintura, Centro automotivo, Ar-condicionado automotivo, Outro (com texto livre). Serve só para personalizar sugestões e textos — não bloqueia nenhuma funcionalidade.

## 4. Serviços sugeridos por segmento

Ao escolher o tipo de negócio, o sistema oferece uma lista pré-definida de serviços daquele segmento (ex.: autoelétrica → Alternador, Motor de partida, Bateria, Chicote, Farol...; bicicletaria → Revisão geral, Troca de câmara, Regulagem de marcha...). A empresa pode importar tudo, importar só alguns, ou ignorar e cadastrar manualmente. Depois de importados viram serviços normais do catálogo dela: editáveis, com preço próprio, desativáveis ou excluíveis. Nada fica travado.

**Sua conta (kevinmendes123321@gmail.com — Kevin Car):** a migração já cria no seu catálogo exatamente os 15 serviços que você usa hoje (Alternador, Motor de Partida, Scanner, Bateria, Farol, Farol de Milha, Injeção Eletrônica, Chicote, Módulo, Reboque, Boia, Bomba de Combustível, Ar Condicionado, Ventoinha, Outro), com o tipo de negócio já marcado como Autoelétrica. Na prática nada muda para você — a lista continua igual, só que agora editável.


## 5. Preservar o histórico

Nada é apagado. Todas as OS antigas continuam com o serviço em texto que já têm; a exibição na tabela usa os novos itens quando existirem e cai no campo antigo quando não existirem. Clientes, veículos, pagamentos, emergências, autenticação e relatórios ficam intactos.

## 6. Isolamento por empresa

As novas tabelas seguem exatamente o padrão multiempresa já usado no projeto: coluna `organization_id` com preenchimento automático, RLS ligada e política de acesso apenas para a própria oficina (o administrador geral continua enxergando tudo). Ao final, faço uma verificação de segurança para confirmar que nenhuma empresa alcança dados de outra.

---

## Detalhes técnicos

**Banco (migração aditiva, sem DROP):**
- `public.servicos_catalogo`: `id`, `organization_id` (default `COALESCE(current_org_id(), default_org_id())` + trigger `set_org_id`), `nome`, `categoria`, `descricao`, `valor_padrao numeric default 0`, `tempo_estimado_min int`, `ativo boolean default true`, timestamps + `set_updated_at`. GRANT para `authenticated`/`service_role`, RLS com policy `can_access_org(organization_id)`. Índice único `(organization_id, lower(nome))`.
- `public.lancamento_itens`: `id`, `lancamento_id` (FK → `lancamentos`, ON DELETE CASCADE), `servico_id` (FK → `servicos_catalogo`, ON DELETE SET NULL), `nome` (snapshot do nome), `valor numeric`, `quantidade int default 1`, `organization_id` + trigger/RLS iguais. Mesmos GRANTs.
- `public.organizations`: colunas `tipo_negocio text`, `tipo_negocio_outro text`.
- `public.lancamentos`: coluna `desconto numeric not null default 0` (o total já existente continua em `valor` + `valor_scanner`; `valor` passa a ser a soma dos itens quando houver itens).

**Frontend:**
- `src/lib/servicos-catalogo.ts` (queries React Query + mutations via client Supabase, mesmo padrão de `clientes.tsx`).
- `src/lib/sugestoes-servicos.ts`: mapa segmento → lista de sugestões (dados locais, só semente).
- `src/routes/servicos.tsx`: nova página com head() próprio, busca, filtro de categoria, tabela e modal de cadastro.
- `src/components/seletor-servicos.tsx`: popover de busca + criação rápida, usado dentro de `ordens.tsx`.
- `src/routes/ordens.tsx`: remove a constante `SERVICOS`, passa a gravar itens em `lancamento_itens`, calcula `valorServico` pela soma dos itens, mantém scanner e mantém `servico` (texto) preenchido com o resumo dos itens para compatibilidade das telas/relatórios atuais.
- `src/routes/configuracoes.tsx`: card "Empresa" com tipo de negócio (grava em `organizations`).
- `src/components/app-sidebar.tsx`: item "Serviços".

**Fora do escopo agora:** peças/produtos ainda são páginas "em breve" (Estoque). O cálculo já fica preparado com linha de Peças, mas o cadastro de peças entra em uma etapa seguinte.
