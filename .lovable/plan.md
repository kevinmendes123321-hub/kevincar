# Auditoria — Cartão 100% dentro do Gestor Pro

Somente auditoria. Nada foi implementado ou alterado.

## Respostas diretas

**1. Cartão 100% interno é seguro com a API Asaas atual?**
Não. Hoje não é possível fazer isso com segurança sem colocar o Gestor Pro no caminho dos dados do cartão.

**2. Existe tokenização client-side oficial?**
Não. O Asaas tem tokenização, mas é uma chamada de servidor: `POST /v3/creditCard/tokenizeCreditCard`, autenticada com a chave de API da conta (mesmo header de todas as demais chamadas). Não existe SDK JavaScript de campos hospedados, iframe seguro, "elements" ou chave pública de tokenização no navegador. A lista oficial de SDKs é de bibliotecas de backend, e o único produto de front do Asaas é a página de checkout hospedada.

**3. Nossa conta de produção está habilitada para tokenizar?**
Não é possível confirmar sem falar com o Asaas. A documentação diz que a tokenização vem pré-liberada só em sandbox; em produção ela depende de liberação manual pelo gerente de conta, sujeita a análise de risco. Não existe endpoint público para consultar essa permissão — só tentando tokenizar (o erro de permissão é a resposta). E, mesmo liberada, ela não resolve o problema: continua sendo uma chamada de servidor.

**4. Os dados completos tocariam nosso backend?**
Sim. Qualquer formulário de cartão dentro do Gestor Pro precisaria enviar número, validade e CVV para o nosso servidor, que então repassaria ao Asaas — porque a chave de API não pode ir para o navegador. Isso viola exatamente as condições que você definiu (PAN e CVV fora do nosso backend).

**5. Escopo PCI-DSS aplicável**
- Hoje, com checkout hospedado: **SAQ A** (pagamento totalmente terceirizado, nenhum dado de cartão passa por nós).
- Com formulário interno enviando o cartão ao nosso backend: **SAQ D** — transmissão de dados de cartão pela nossa infraestrutura, com exigências de criptografia, controle de acesso, logging, varreduras de vulnerabilidade e auditoria.
- Só um cenário de campos hospedados/iframe do provedor renderizaria SAQ A-EP. O Asaas não oferece esse recurso hoje.

**6. Fluxo técnico recomendado**
Manter o cartão no checkout hospedado do Asaas (`POST /checkouts` com `chargeTypes: ["RECURRENT"]`), exatamente como está. O Pix nativo permanece intocado.

**7. Arquivos que seriam alterados (caso um dia haja tokenização client-side)**
- `src/routes/plano_.checkout.tsx` — formulário de cartão (número, nome, validade, CVV, bandeira detectada, resumo do plano e valor).
- `src/lib/assinatura-asaas.functions.ts` — nova server function recebendo apenas `creditCardToken`.
- `src/lib/assinatura-asaas.server.ts` — criação da assinatura `MONTHLY` com `customer`, token, `value: valorDoPlano(plano)` e `externalReference`.
- `src/routes/plano.tsx` — deixar de redirecionar para a URL hospedada.
Nada em webhook, preços, teste grátis, carência, RLS, banco, Super Admin ou secrets precisaria mudar: o webhook continua sendo a fonte de verdade da ativação.

**8. Recomendação final**
Manter o checkout hospedado para cartão. O ganho de experiência não compensa entrar em escopo PCI-DSS SAQ-D, com CVV e número de cartão trafegando pela nossa infraestrutura.

## Por que o caminho "disponível" não serve

O único jeito de montar o formulário interno hoje seria:

```text
navegador (PAN + CVV) -> backend Gestor Pro -> Asaas /creditCard/tokenizeCreditCard
```

O passo do meio é o problema: mesmo sem gravar nada em banco, log ou localStorage, nós *transmitimos* dados de cartão. Isso basta para sair do SAQ A e cair no SAQ D, e qualquer falha nossa (log acidental, erro capturado com body da requisição, breach de servidor) vira incidente de dados de cartão.

## Caminho para reavaliar no futuro

1. Falar com o gerente da conta Asaas e perguntar especificamente por: tokenização com chave pública no navegador, campos hospedados (hosted fields) ou iframe embutível do checkout.
2. Se o Asaas passar a oferecer campos hospedados/iframe: implementar como SAQ A-EP, com o cartão nunca tocando nosso backend.
3. Enquanto isso, melhorar a percepção de "interno" sem risco: deixar claro na tela `/plano/checkout` que o cartão abre a página segura do Asaas, com a marca Gestor Pro visível, e voltar automaticamente ao sistema após o pagamento (o `callback.successUrl` já faz isso).

## Preservado

Nada foi alterado. Pix interno, webhook, preços, teste grátis, carência, regras de plano, Super Admin, banco, RLS e secrets permanecem como estão.
