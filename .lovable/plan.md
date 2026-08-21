# Leitura de placa por foto no plano Básico

Move apenas esse recurso para o plano Básico. Preços, limites de usuários, layout e demais recursos ficam iguais.

## O que muda

1. **Página pública de planos**
   - Básico: passa a listar "Leitura de placa por foto".
   - Profissional: remove a linha individual (continua coberto por "Tudo do Básico").
   - Premium: sem alteração ("Tudo do Profissional").

2. **Regra real de acesso**
   - Hoje o acesso é controlado pela tabela `plan_features`: o recurso `leitura_placa` existe apenas para `profissional` e `premium`. A função de servidor de leitura de placa exige esse recurso, então hoje um usuário Básico é bloqueado de verdade.
   - Adicionar a linha `('basico','leitura_placa')` em `plan_features`, para que orgs no plano Básico realmente consigam usar a leitura de placa (botão liberado na tela de veículos/ordens e a chamada de IA aceita).

3. **Catálogo de recursos do app**
   - Em `src/lib/planos.ts`, o recurso `leitura_placa` passa de plano mínimo `profissional` para `basico` (usado nos cadeados/upsell da interface).

## Detalhes técnicos

- Migração: `INSERT INTO public.plan_features (plano, feature, descricao) VALUES ('basico','leitura_placa','Leitura de placa') ON CONFLICT DO NOTHING;`
- `src/lib/vendas.ts`: adicionar o item em `BASE_ITENS` (usado pelo card do Básico) e remover a string do array de itens do Profissional.
- `src/lib/planos.ts`: `RECURSOS.leitura_placa.plano = "basico"`.
- Nenhuma mudança em preços, `LIMITE_USUARIOS`, RLS de outras tabelas ou componentes de layout.

## Verificação

- Card do Básico na landing mostra o item; Profissional não repete a linha.
- Consulta em `plan_features` confirma as três linhas de `leitura_placa`.
- Usuário de org no plano Básico consegue executar a leitura de placa sem erro de recurso bloqueado.
