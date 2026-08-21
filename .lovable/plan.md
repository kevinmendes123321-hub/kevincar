# Ajuste da Etapa 2A — serviços livres por oficina

Boa notícia: a maior parte do que você pediu já existe hoje na tela de Ordens de serviço. Ao criar uma OS, cada item já tem um seletor com os serviços da própria oficina (filtrados por `organization_id` via RLS), a opção "Outro (digitar)" com nome livre, valor por item, botão "+ Adicionar serviço" para vários serviços e o total somando tudo. A página de catálogo `/servicos` também já cria, edita e exclui serviços.

Falta apenas um ponto do seu pedido e alguns ajustes de experiência. É só isso que será feito.

## O que muda

1. **Caixinha "Salvar este serviço no meu catálogo"**
   Aparece em cada item somente quando o serviço foi digitado à mão (não veio do catálogo) e o nome ainda não existe no catálogo da oficina. Ao salvar a OS:
   - marcada → o serviço é gravado em `servicos_catalogo` da oficina atual, com o valor digitado como valor padrão, e passa a aparecer nas próximas OS;
   - desmarcada → o nome fica só naquela OS.
   Duplicidade exata (mesmo nome, ignorando maiúsculas/espaços) é evitada: se já existir, apenas reaproveita o serviço existente em vez de criar outro.

2. **Oficina sem catálogo**
   Quando a oficina ainda não cadastrou nenhum serviço, o seletor não fica vazio/confuso: o campo já inicia em modo "digitar", com uma linha curta explicando que é possível escrever qualquer serviço e salvá-lo no catálogo depois. Nada bloqueia a criação da OS.

3. **Rótulos mais claros no item**
   O seletor passa a mostrar "Selecionar serviço cadastrado" e a opção "+ Digitar outro serviço"; o campo de texto vira "Nome do serviço". Sem mudança de layout além disso, mantendo o formato empilhado que já funciona bem no celular.

4. **Sugestões por segmento continuam existindo, mas só como atalho opcional na página de Catálogo** (botão "Adicionar N serviços sugeridos"). Elas nunca são exigidas para criar uma OS — e hoje já não são.

## O que não muda

Cálculo de valores e total, scanner, desconto, clientes, itens/veículos, financeiro, permissões, assinaturas, RLS, catálogo existente e OS antigas (que continuam lidas pelos campos de texto atuais). Nada é apagado nem migrado. Etapa 2B não será iniciada.

## Banco de dados

Nenhuma alteração. `servicos_catalogo` e `lancamento_itens` já suportam tudo, com `organization_id` automático e RLS por oficina.

## Detalhes técnicos

- Arquivo alterado: `src/routes/ordens.tsx`.
  - `ItemForm` ganha o campo `salvarNoCatalogo: boolean`.
  - Novo `Checkbox` por item, renderizado só quando `servico_id === null` e o nome não bate com nenhum item do catálogo.
  - Em `salvar()`, antes de gravar `lancamento_itens`: para cada item marcado, procura no catálogo carregado por nome normalizado; se não achar, faz `insert` em `servicos_catalogo` (`nome`, `valor_padrao`) e usa o `id` retornado como `servico_id` do item; depois invalida a query `["servicos-catalogo"]`.
  - Modo "digitar" como padrão quando `catalogo.length === 0`.
- Nenhuma migration, nenhum arquivo novo, `src/routes/servicos.tsx` e `src/lib/servicos-catalogo.ts` intactos.

## Testes

Serão verificados no app: oficina sem catálogo criando OS com serviço digitado; seleção de serviço existente; serviço novo só na OS; serviço novo salvo no catálogo e reaparecendo na OS seguinte; isolamento entre oficinas; vários serviços na mesma OS com total correto; OS antigas exibidas normalmente.
