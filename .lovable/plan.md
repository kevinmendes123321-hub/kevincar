# Plano de Implantação: Hospedagem e Integração Financeira (Vercel, Supabase e Asaas)

Este plano detalha as etapas para preparar o **Gestor Pro** para produção, integrando o banco de dados Supabase e o gateway de pagamento Asaas, além de configurar a infraestrutura para hospedagem na Vercel.

## Objetivos
- Configurar o ambiente para hospedagem na Vercel.
- Garantir a persistência dos dados e segurança via Supabase.
- Ativar o fluxo de pagamento real via Asaas.

## Etapas

### 1. Preparação para Vercel
- Identificar todas as variáveis de ambiente necessárias (Frontend e Backend).
- Configurar o roteamento do TanStack Start para compatibilidade com o runtime da Vercel.
- Verificar o arquivo `vite.config.ts` para garantir que o build de produção está otimizado para edge functions.

### 2. Integração com Supabase (Banco de Dados)
- Validar a conexão atual com o Lovable Cloud (que utiliza Supabase internamente).
- Garantir que as migrations de banco de dados (tabelas, RLS e Triggers) estejam prontas para um ambiente de produção.
- Configurar as chaves `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` para o ambiente final.

### 3. Integração com Asaas (Pagamentos)
- Mudar o ambiente de `sandbox` para produção no arquivo `src/lib/asaas.server.ts`.
- Configurar o `ASAAS_API_KEY` de produção através da ferramenta de segredos.
- Atualizar o webhook do Asaas para apontar para a URL de produção da Vercel (`https://seu-dominio.vercel.app/api/public/asaas-webhook`).
- Testar a criação de clientes e geração de cobranças (Pix/Boleto/Cartão) no novo ambiente.

## Detalhes Técnicos

### Variáveis de Ambiente Necessárias (Secrets)
- `ASAAS_API_KEY`: Chave da API de produção do Asaas.
- `ASAAS_WEBHOOK_TOKEN`: Token de segurança para validar as notificações do Asaas.
- `APP_URL`: URL base do site na Vercel (ex: `https://gestorpro.com.br`).
- `SUPABASE_SERVICE_ROLE_KEY`: Necessária para operações administrativas no servidor.

### Alterações de Código
- **src/lib/asaas.server.ts**: Alterar `ASAAS_ENV` de 'sandbox' para 'production'.
- **src/lib/vendas.ts**: Garantir que os preços dos planos reflitam os valores reais de mercado.

---

**Nota:** Como a Vercel e o Supabase são serviços externos, a vinculação final (clicar nos botões de deploy e configuração de DNS) deve ser feita pelo usuário nos respectivos painéis, mas o código será entregue 100% compatível.
