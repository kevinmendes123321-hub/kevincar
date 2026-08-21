# Checklist final de lançamento — plano de execução

Nada de código novo. Este plano é só a bateria de testes que vou rodar e o relatório final. Preciso da sua aprovação porque a bateria cria dados temporários de teste (conta nova, funcionário limitado, mudanças de status de assinatura em oficina de teste) — tudo revertido no fim.

## O que será criado temporariamente

- 1 organização de teste nova (conta própria, e-mail de teste), usada para os blocos 1, 2, 3, 4 e 10.
- 1 usuário funcionário limitado (papel `mecanico`) nessa organização.
- Alterações de status de assinatura apenas na organização de teste (teste válido → expirado → ativa → vencida → suspensa → cancelada → reativada).
- Nenhum dado da Kevin Car ou de clientes reais é tocado. Tudo removido/revertido ao final.

## Como cada bloco é testado

| Bloco | Método |
|---|---|
| 1. Cliente novo | Fluxo real de `/criar-conta` no navegador (Playwright), conferindo organização, segmento e assinatura `teste` com 3 dias no banco |
| 2. Primeiro uso | Navegador: cliente, item, serviço, OS, itens, status, anexo, relatório, link `/acompanhar`, texto do WhatsApp |
| 3. Agenda | Navegador + chamadas de API: expediente, duração, fora do expediente, conflito, bloqueio, reagendar, `/confirmar` sem login, cancelar, gerar OS, segunda OS impedida, Dia/Semana/Mês, no-show |
| 4. Estoque | Entrada, uso em OS, baixa única, tentativa de saldo negativo, histórico de movimentações |
| 5. Funcionário limitado | Sessão real do mecânico: leitura por API de `lancamentos`/`lancamento_itens` vs. views `os_operacional`/`os_itens_operacional`, e conferência da interface (faturamento, custo, lucro, margem, relatórios). Inclui a checagem específica do card "Valor em estoque (custo)" |
| 6. Planos | Alternar plano da org de teste e checar interface, rota digitada na URL e chamada direta de API; downgrade/upgrade conferindo preservação de dados |
| 7. Assinatura | Cada status aplicado na org de teste, com leitura e escrita testadas por API; contagem de linhas antes/depois para provar que nada é apagado |
| 8. Super Admin | `/assinantes` como super admin e como usuário normal; ativar, renovar, suspender, cancelar e conferir `subscription_history` |
| 9. Mobile | Playwright em 392px nas telas listadas, medindo overflow horizontal e recorte de botões, com prints |
| 10. Segurança | Sessão da org de teste tentando ler e escrever dados da outra organização (clientes, OS, agenda, estoque, financeiro, arquivos do Storage) |

## Entrega

Relatório único no formato pedido: PASSOU, FALHOU (com arquivo/tabela/função), OBSERVAÇÕES e VEREDITO (PRONTO PARA OS PRIMEIROS CLIENTES ou AINDA NÃO LIBERAR). Nenhuma correção será aplicada — só o diagnóstico.

## Pontos que dependem de você

- "Verificação de e-mail" hoje está desligada para o acesso ser imediato após o cadastro. Vou reportar como está, sem alterar.
- "Testar envio pelo WhatsApp" será validado até o link/texto gerado; não envio mensagem real.
