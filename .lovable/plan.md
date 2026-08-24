# Sistema de Personalização de Mensagens WhatsApp

Adicionar uma nova aba "Mensagens" nas Configurações para que as empresas personalizem seus modelos de WhatsApp.

## User Review Required
> [!IMPORTANT]
> A implementação requer uma nova tabela no banco de dados (`message_templates`). Por favor, autorize a execução da migration abaixo.

## Proposed Changes

### Database
- Criar tabela `public.message_templates` para armazenar os modelos por `organization_id` e `tipo`.
- Aplicar RLS para garantir que cada empresa acesse apenas seus próprios modelos.

### Backend (Server Functions)
- Criar `src/lib/mensagens-personalizadas.functions.ts` com funções para:
  - `obterModelos`: Busca os templates personalizados da empresa.
  - `salvarModelo`: Insere ou atualiza um template.
  - `restaurarPadrao`: Remove a personalização para voltar ao padrão do sistema.

### Frontend
- **Configurações:** Adicionar a aba "Mensagens" em `src/routes/configuracoes.tsx`.
- **Componente:** Criar `src/components/mensagens-config-card.tsx` para a interface de edição:
  - Lista de todos os tipos de mensagens (Agendamento, OS, Cobrança).
  - Editor de texto com suporte a variáveis.
  - Prévia em tempo real simulando o WhatsApp.
- **Integração:** Atualizar `src/lib/os-mensagens.ts` e `src/lib/agenda-mensagens.ts` para consultarem os modelos personalizados antes de usar o texto padrão.

## Technical Details
- **Tabela:** `message_templates` (id, organization_id, tipo, template).
- **Variáveis suportadas:** `{cliente}`, `{empresa}`, `{veiculo}`, `{placa}`, `{servico}`, `{data}`, `{hora}`, `{valor}`, `{endereco}`.
- **Tipos de Mensagens:**
  - `agendamento_confirmacao`
  - `agendamento_lembrete`
  - `agendamento_reagendamento`
  - `agendamento_cancelamento`
  - `os_orcamento`
  - `os_aprovado`
  - `os_pronto`
  - `os_acompanhar`
  - `os_cobranca`
  - `os_agradecimento` (Novo)
