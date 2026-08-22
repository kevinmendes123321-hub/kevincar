# Auditoria — erro do checkout Asaas em produção

Nada foi alterado: sem código, banco, RLS, migration, preço, webhook ou secrets.

## 1. De onde vêm os dados hoje

Tudo sai de `dadosDoPagador()` em `src/lib/assinatura-asaas.server.ts`, alimentado por `organizacaoDoDono()` em `src/lib/assinatura-asaas.functions.ts`, que lê apenas estas colunas de `organizations`:

`id, nome, responsavel, email, telefone, cnpj_digitos, cpf_digitos`

- `name` = `responsavel` (ou `nome` da empresa, se responsável estiver vazio)
- `cpfCnpj` = `cnpj_digitos` ou `cpf_digitos`
- `email`, `phone` = colunas da organização
- `address`, `addressNumber`, `postalCode`, `province` = **não existem em lugar nenhum** e nunca são enviados

Esse mesmo objeto é usado nos dois pontos: criação do customer (`POST /customers`) e no `customerData` do `POST /checkouts`.

## 2. O que existe no cadastro atual

A tabela `organizations` tem: `nome, responsavel, email, telefone, cnpj/cnpj_digitos, cpf/cpf_digitos, tipo_negocio, meta_faturamento_mensal`. **Não há nenhum campo de endereço** (busca por endereço/CEP/logradouro no projeto só encontra o formulário de emergência, que é outra coisa).

## 3. Por que a produção reclama

Duas causas independentes, ambas confirmadas:

**a) Campos de endereço nunca enviados.** No Sandbox o Asaas é tolerante; em produção o checkout com cartão exige do pagador `postalCode`, `address`, `addressNumber` e `province` (bairro). Como o Gestor Pro não guarda nem pergunta esses dados, o payload sai sem eles → 4 dos 5 erros.

**b) "O campo name é inválido".** O Asaas exige nome completo (nome + sobrenome) quando o documento é CPF. Nos dados reais das organizações, `responsavel` é frequentemente um nome único: "joao", "Juan", "Ricardo", "Bike". Alguns também têm CPF/CNPJ obviamente inválido (`00000000000000`), que passa na nossa validação porque só conferimos o tamanho (11/14 dígitos), sem dígito verificador.

Ou seja: não é bug de ambiente nem de chave — é dado de cobrança faltando/insuficiente no cadastro.

## 4. Correção mínima e segura (recomendada)

Coletar os dados de cobrança **na hora de assinar**, na própria tela `/plano`, antes de gerar o checkout:

1. Novo formulário "Dados de cobrança" em `/plano`, exibido quando faltar algum campo: nome completo do responsável, CPF/CNPJ, CEP, logradouro, número, bairro (complemento opcional), e-mail e telefone.
2. Persistir esses campos em `organizations` (migration nova: `endereco`, `endereco_numero`, `endereco_complemento`, `bairro`, `cep`, `cidade`, `uf`) — assim o cliente preenche uma vez só e a mesma informação serve para o customer do Asaas e para documentos/impressões futuras.
3. Validação no servidor antes de chamar o Asaas: nome com pelo menos dois termos, CPF/CNPJ com dígito verificador, CEP com 8 dígitos, número e bairro não vazios. Erros voltam como mensagem clara em português, sem chamar o Asaas.
4. Enviar `postalCode`, `address`, `addressNumber`, `addressComplement`, `province` tanto no `POST /customers` quanto no `customerData` do `POST /checkouts`, e atualizar o customer já existente (`POST /customers/{id}`) quando o endereço mudar.
5. Traduzir erros de validação devolvidos pelo Asaas para mensagens legíveis na tela, em vez do texto cru atual.

Opcional (barato e útil): preencher logradouro/bairro/cidade/UF automaticamente pelo CEP via ViaCEP, com edição manual liberada.

## 5. Precisa de campos novos no cadastro?

Sim. Os dados de endereço **não existem no banco** — é obrigatório adicionar as colunas em `organizations` (ou uma tabela `dados_cobranca`). Recomendo colunas em `organizations`, nullable, sem impacto em quem não assina, e exigidas apenas no momento de assinar.

## Escopo do que NÃO muda

Preços, webhook, `ASAAS_ENV`, secrets, fluxo de teste grátis, RLS existente e regras de plano permanecem exatamente como estão.

Aguardando sua aprovação para implementar.
