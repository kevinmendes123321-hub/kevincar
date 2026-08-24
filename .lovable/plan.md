# Plano de Padronização Visual dos Formulários

Padronizar os formulários de Agendamento, Cliente, Serviço, Produto e Técnico seguindo o estilo visual premium já estabelecido nos modais de "Novo lançamento" e "Novo veículo".

## Mudanças

### 1. Novo Agendamento / Editar Agendamento (`src/routes/agenda.tsx`)
- Refinar o `DialogContent` para garantir o uso de `rounded-[18px]`, `shadow-2xl` e `bg-card`.
- Adicionar o ícone `CalendarDays` estilizado no cabeçalho.
- Ajustar os campos para usar `rounded-xl`, `bg-muted/30` e bordas suaves.
- Garantir que o rodapé fixo utilize o botão "Salvar" em verde (`bg-success`).

### 2. Novo Cliente / Editar Cliente (`src/components/cliente-dialog.tsx`)
- Aplicar o ícone `User` estilizado no cabeçalho.
- Padronizar o subtítulo em verde e a descrição com ícone `Info`.
- Ajustar os inputs para `rounded-xl` e `bg-muted/30`.
- Padronizar o rodapé com botões arredondados e botão principal verde.

### 3. Novo Serviço / Editar Serviço (`src/routes/servicos.tsx`)
- Modernizar o modal que atualmente usa o padrão básico.
- Adicionar ícone `Wrench` ou `Ferramenta` no cabeçalho.
- Implementar a estrutura de `DialogHeader` com ícone, título e subtítulo verde.
- Organizar os campos com labels em caixa alta e inputs `rounded-xl`.
- Refatorar o rodapé para o estilo premium fixo.

### 4. Novo Produto / Editar Produto (`src/components/produto-form.tsx`)
- Modernizar o modal de produtos.
- Adicionar ícone `Box` ou `Caixa` no cabeçalho.
- Ajustar o layout para suportar o volume de campos (SKU, Estoque, Preços) com rolagem interna suave.
- Aplicar o estilo de inputs e botões padronizados.

### 5. Novo Técnico / Editar Técnico (`src/components/funcionario-form.tsx`)
- Modernizar o modal de funcionários/técnicos.
- Adicionar ícone `UserCog` ou similar no cabeçalho.
- Aplicar a mesma identidade visual nos campos de seleção e switches.
- Padronizar botões de ação.

## Detalhes Técnicos
- Utilizar tokens semânticos de cores (ex: `text-success`, `bg-success`, `bg-muted/30`).
- Manter a responsividade mobile com `max-h-[90vh]` e rolagem interna no conteúdo (`overflow-y-auto`).
- Garantir consistência nas bordas (`rounded-[18px]` para o modal, `rounded-xl` para inputs).
- Ícones da biblioteca `lucide-react`.

## Verificação
- Validar se todos os modais abrem corretamente em desktop e mobile.
- Checar se os botões de fechar (X) e salvar/cancelar estão acessíveis e funcionais.
- Verificar o contraste dos textos e a adaptação aos temas claro/escuro.
