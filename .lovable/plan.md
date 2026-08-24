# Plano: Simplificação do Fluxo de Pagamento via Pix (Remoção de Endereço)

Este plano visa remover a necessidade de preenchimento manual de endereço para o checkout via Pix no Gestor Pro, automatizando o uso dos dados cadastrais da organização e permitindo que o usuário visualize o QR Code imediatamente.

## Ações Técnicas

### 1. Backend: Flexibilização da Validação de Pagador
- Alterar `src/lib/assinatura-asaas.server.ts`:
    - Modificar a função `dadosDoPagador` para aceitar um parâmetro opcional que indique se o endereço é obrigatório.
    - No fluxo de Pix, ignorar a validação de endereço (`cep`, `endereco`, `bairro`, etc.), mas manter `nome`, `documento`, `email` e `telefone`.
    - Garantir que `garantirClienteAsaas` continue funcionando mesmo se os campos de endereço estiverem vazios (o Asaas sandbox/produção geralmente exige endereço para criar o *Customer*, mas o objetivo é reduzir o atrito no Pix se o Asaas permitir ou se já houver cadastro).
    - *Nota*: Se o Asaas exigir endereço para a criação do cliente, utilizaremos os dados que já existem na tabela `organizations` (mesmo que parciais) ou permitiremos que o Pix seja gerado sem eles se a API aceitar.

### 2. Frontend: Salto da Etapa de Endereço no Pix
- Alterar `src/routes/plano.tsx`:
    - Na função `escolherMetodo("pix")`, o sistema já chama `prepararPagamentoPix`.
    - Atualmente, se o usuário clica em Pix, o sistema gera a cobrança. Se a API retornar erro de "dados de cobrança incompletos", o frontend deve ser capaz de lidar com isso sem bloquear o usuário com um formulário gigante.
    - Ajustar o fluxo para que, ao clicar em "Pix", o sistema tente gerar o QR Code diretamente. Se falhar por falta de dados básicos (CPF/CNPJ), aí sim solicita apenas o essencial.

### 3. Integração e Segurança
- Preservar o fluxo de Cartão de Crédito, que continuará exigindo dados completos de cobrança via `DadosCobranca.tsx`.
- Reutilizar o `provedor_cliente_id` existente para evitar solicitações repetidas.

## User-facing changes
- Ao selecionar um plano e clicar em "Pix", o usuário verá o QR Code e o código "Copia e Cola" instantaneamente.
- Não haverá mais o formulário de endereço (CEP, Rua, Bairro, etc.) interrompendo o fluxo do Pix.
- A cobrança utilizará o CPF/CNPJ, Nome e E-mail já informados no cadastro da conta.
