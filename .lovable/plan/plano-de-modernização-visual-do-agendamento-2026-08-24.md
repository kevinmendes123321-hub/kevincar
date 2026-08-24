# Plano de Modernização Visual do Agendamento

Ajustar a interface do formulário de agendamento (criação e edição) para seguir o padrão visual premium do modal "Novo lançamento", garantindo consistência estética, usabilidade mobile e fidelidade aos temas claro/escuro do Gestor Pro.

## Alterações Planejadas

### Interface do Modal (Agenda)
- **Estrutura Central**: Converter o `DialogContent` da Agenda para usar a mesma estrutura de classes do "Novo lançamento" (bordas `rounded-[2.4rem]`, fundo `bg-white/95` ou `dark:bg-[#06130D]/95`, backdrop-blur, etc.).
- **Cabeçalho**: 
  - Implementar o padrão visual com ícone de destaque (CalendarDays).
  - Título dinâmico: "Novo agendamento" ou "Editar agendamento".
  - Subtítulo em verde (#16A34A).
- **Corpo do Formulário**:
  - Organizar os campos (Data, Hora, Duração, Cliente, Veículo, Serviço, Responsável, Título, Situação, Observações) com o mesmo espaçamento e estilo de inputs/selects do modal de lançamento.
  - Otimizar a exibição dos "Horários livres" para que fiquem organizados e responsivos dentro do novo layout.
- **Rodapé**:
  - Implementar o `DialogFooter` fixo com botão "Salvar" em verde e botão "Cancelar" ou "Voltar" no padrão visual solicitado.

### Detalhes Técnicos
- **Responsividade**: Garantir que o modal utilize `max-h-[90vh]` com rolagem interna (`overflow-y-auto`) e margens seguras em dispositivos móveis.
- **Tokens de Cor**: Utilizar as variáveis semânticas e tokens de design já estabelecidos no sistema (ex: `bg-primary/10`, `text-primary`, `border-primary/10`).
- **Integridade Funcional**: Nenhuma regra de negócio, validação ou lógica de banco de dados será alterada. A mudança é estritamente na camada de apresentação (JSX/CSS).

## Verificação
- Testar a abertura do modal de "Novo agendamento".
- Testar a abertura do modal de "Editar agendamento".
- Verificar a exibição em dispositivos móveis (simulação de viewport).
- Validar o contraste e aparência nos temas claro e escuro.