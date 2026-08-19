# Emergência sem som + envio pelo WhatsApp

## 1. Remover todo o áudio/vibração

Hoje o painel `Emergências` cria um `AudioContext` e chama vibração a cada novo chamado — é essa parte que trava em alguns aparelhos.

Será removido:
- o hook de alarme sonoro (AudioContext, bipes repetidos)
- a vibração forçada
- o botão "Alarme ligado / desligado"

Continua funcionando igual, só que em silêncio:
- chamados salvos e listados normalmente
- contador de chamados pendentes no topo (🚨 Emergências)
- destaque visual do chamado novo na lista
- atualização automática da lista

Nada de clientes, veículos, ordens ou faturamento é tocado.

## 2. Tela de confirmação com botão de WhatsApp

Depois de enviar o formulário em `/emergencia`, o cliente cai na tela do chamado com um bloco no topo:

- Título: ✅ Solicitação preenchida com sucesso
- Texto: "Para solicitar seu atendimento, envie agora os dados do chamado para o WhatsApp da Kevin Car."
- Aviso: "Seu atendimento ainda não está confirmado. Envie esta mensagem pelo WhatsApp e aguarde a confirmação da Kevin Car."
- Botão grande verde: 🟢 ENVIAR CHAMADO PELO WHATSAPP

O botão abre `wa.me/<numero>?text=<mensagem codificada>` (sem API), com o texto exatamente no formato pedido: número do chamado, cliente, WhatsApp, veículo, ano, problema, endereço, link do Google Maps (quando houver GPS), taxa, status de pagamento e as 5 respostas de diagnóstico.

O número usado é o já existente em **Configurações → WhatsApp da oficina**; nada fica fixo no código. Se o número não estiver preenchido, o botão explica que falta configurar.

O chamado é sempre salvo no banco antes de abrir o WhatsApp, com ID único (já é assim hoje).

## 3. Status

- Novo chamado passa a nascer como **Aguardando contato pelo WhatsApp**
- Ao aceitar no painel, vira **Aceito** (fluxo atual mantido)
- Todos os outros status existentes continuam

## Detalhes técnicos

- `src/routes/emergencias.tsx`: remover `useAlarme`, `navigator.vibrate`, estado `alarmeLigado` e o botão de alarme; manter polling, badge e destaque.
- `src/components/emergencias-button.tsx`: manter só a contagem (sem som).
- `public/sw.js` / notificações push: remover qualquer `silent:false`/som; sem alteração de cache além disso.
- `src/lib/emergencia.server.ts`: novo status `aguardando_whatsapp` no parser de status e rótulos.
- `src/lib/emergencia.functions.ts`: `criarChamado` insere `status: "aguardando_whatsapp"`; `consultarChamado` já devolve `whatsapp_oficina`.
- `src/routes/emergencia.$token.tsx`: novo bloco de confirmação + montagem da mensagem via `encodeURIComponent`, link Maps `https://www.google.com/maps?q=lat,lng`.

## Verificação

Testes no navegador: `/emergencia` envia, tela de confirmação aparece com o link `wa.me` correto, painel `Emergências` abre sem áudio, Dashboard e demais páginas carregam sem erro.
