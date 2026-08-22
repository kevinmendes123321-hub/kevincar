# Corrigir a mensagem de erro ao salvar dados de cobrança

## O que a auditoria mostrou

- O salvamento usa a função de servidor `salvarDadosCobranca`, que grava em `organizations` com o cliente administrativo (ignora RLS). **A política de RLS não é a causa** — a política `oficina atualiza propria org` existe e permite o dono atualizar, e nem chega a ser usada.
- Hoje o código faz `if (error) throw new Error("Não foi possível salvar os dados de cobrança.")` — o erro real do banco é descartado sem registro. É exatamente por isso que a tela não diz qual campo está errado.
- Nenhuma empresa no banco tem CEP ou UF preenchidos, ou seja, nenhum salvamento jamais concluiu — o erro é sistemático, não um caso isolado.
- Regras do banco que podem derrubar o `update` (as únicas existentes na tabela):
  - `organizations_cnpj_digitos_key` / `organizations_cpf_digitos_key` — CPF/CNPJ único entre empresas. Como várias empresas já têm documento gravado, repetir um documento devolve erro `23505`. **Este é o suspeito principal.**
  - `organizations_cep_formato` (8 dígitos), `organizations_uf_formato` (2 letras maiúsculas), `organizations_documento_tipo_check` — erros `23514`.

Sem ver o código do erro registrado não dá para afirmar qual dos dois aconteceu no seu caso; por isso o primeiro passo é justamente parar de engolir o erro.

## O que será feito

1. **Servidor (`src/lib/assinatura-asaas.functions.ts`)**
   - Registrar no log do backend o código técnico completo (`code`, `message`, `details`, `hint`, e o id da empresa) antes de qualquer tratamento.
   - Traduzir o erro para uma mensagem legível:
     - `23505` em `cpf_digitos` → “Este CPF já está cadastrado em outra empresa.”
     - `23505` em `cnpj_digitos` → “Este CNPJ já está cadastrado em outra empresa.”
     - `23514` em `..._cep_formato` → “Informe um CEP válido com 8 dígitos.”
     - `23514` em `..._uf_formato` → “Informe uma UF válida.”
     - qualquer outro → “Não foi possível salvar (código X). Tente novamente.” com o código visível para suporte.
   - Na validação de entrada (`parseCobranca`), devolver **erros por campo** em vez de um texto único concatenado, usando as mensagens pedidas: nome completo, CPF válido, CNPJ válido, e-mail, telefone com DDD, CEP com 8 dígitos, endereço, número, bairro, cidade, UF.

2. **Formulário (`src/components/dados-cobranca.tsx`)**
   - Ao receber erro do servidor, marcar os campos correspondentes em vermelho com a mensagem específica, além do aviso geral.
   - Ajustar os textos de validação local para exatamente as frases pedidas (CPF e CNPJ com mensagens separadas conforme o tamanho digitado).

3. **Validações compartilhadas (`src/lib/cobranca.ts`)**
   - Somente ajuste dos textos das mensagens e separação CPF/CNPJ. Nenhuma mudança de regra.

## O que NÃO será alterado

Preços, checkout, webhook, `ASAAS_ENV`, secrets, planos, teste grátis. **Nenhuma migration, nenhuma mudança de RLS** — a auditoria não encontrou política bloqueando o dono.

## Entrega

Depois da correção, ao tentar salvar novamente o sistema mostrará a causa exata na tela e o código técnico ficará no log do servidor; informo então qual era o erro real e qual regra estava bloqueando.
